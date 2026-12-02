#!/usr/bin/env bash
# Secret scan: tracked tree, full git history (all refs), built output, production pages and JS chunks.
#
#   scripts/secret-scan.sh                  # full scan, one command, safe to rerun
#   scripts/secret-scan.sh --self-test      # only prove the scanner catches a planted fake key
#   scripts/secret-scan.sh --no-prod        # skip the production fetch (offline)
#   BASE_URL=https://example.vercel.app scripts/secret-scan.sh
#
# Exit codes: 0 = scan complete, nothing found. 1 = at least one hit. 2 = the scan could not run or
# is incomplete (missing .env, production unreachable, self-test failed). Exit 2 is never a pass.
#
# Output rule: matched text is never printed, echoed or written. Reports show scope, pattern name,
# file (or production path), short commit hashes and counts. Values from .env are loaded with
# `set -a; source .env; set +a` and compared in memory only. Helius RPC URLs carry the key in a query
# string, so no URL from .env is ever printed; only our own public production paths are.
set -uo pipefail

REPO="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
ENV_FILE=""
BASE="${BASE_URL:-https://solana-wrapped-rosy.vercel.app}"
DO_PROD=1
DO_BUILD=1
DO_SELF=1
ONLY_SELF=0
QUIET=0

while [ $# -gt 0 ]; do
  case "$1" in
    --repo) REPO="$(cd "$2" && pwd)"; shift 2 ;;
    --env-file) ENV_FILE="$2"; shift 2 ;;
    --no-prod) DO_PROD=0; shift ;;
    --no-build) DO_BUILD=0; shift ;;
    --no-self-test) DO_SELF=0; shift ;;
    --self-test) ONLY_SELF=1; shift ;;
    --quiet) QUIET=1; shift ;;
    *) echo "unknown argument: $1" >&2; exit 2 ;;
  esac
done
[ -n "$ENV_FILE" ] || ENV_FILE="$REPO/.env"
BASE="${BASE%/}"
SELF="${BASH_SOURCE[0]}"

# ---------------------------------------------------------------------------------------------
# The scanner itself (Python, standard library only). Reads values from the environment that the
# shell loaded from .env, never from argv, and prints counts only.
# ---------------------------------------------------------------------------------------------
read -r -d '' PY <<'PYEOF'
import os, re, subprocess, sys, urllib.request, urllib.parse, urllib.error

repo = os.environ["SCAN_REPO"]
base = os.environ.get("SCAN_BASE", "")
do_prod = os.environ.get("SCAN_PROD") == "1"
do_build = os.environ.get("SCAN_BUILD") == "1"
names = [n for n in os.environ.get("SCAN_ENV_NAMES", "").split(",") if n]

# ---- patterns: (label, compiled regex). Matches are counted, never printed. ----
PATTERNS = [
    ("coingecko-CG-key", re.compile(r"\bCG-[A-Za-z0-9]{20,}")),
    ("helius-api-key-query", re.compile(r"[?&;\s\"'`]api[-_]?key=[A-Za-z0-9_-]{8,}", re.I)),
    ("helius-rpc-url-with-key", re.compile(r"helius[a-z0-9.-]*\.(?:com|xyz|dev)/[^\s\"'`]*api[-_]?key=[A-Za-z0-9_-]{8,}", re.I)),
    ("upstash-token-assignment", re.compile(r"(?:UPSTASH|KV)_REST_API_(?:READ_ONLY_)?TOKEN[\"']?\s*[=:]\s*[\"']?[A-Za-z0-9_=-]{20,}")),
    ("redis-url-with-password", re.compile(r"rediss?://[^\s:@/]*:[^\s@/]{10,}@")),
    ("vercel-token", re.compile(r"\b(?:vercel_blob_rw_[A-Za-z0-9_]{10,}|vcp_[A-Za-z0-9]{20,}|VERCEL_(?:OIDC_)?TOKEN[\"']?\s*[=:]\s*[\"']?[A-Za-z0-9._-]{20,})")),
    ("jwt", re.compile(r"\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}")),
    ("private-key-block", re.compile(r"-----BEGIN [A-Z ]*PRIVATE KEY-----")),
    ("aws-access-key", re.compile(r"\b(?:AKIA|ASIA)[0-9A-Z]{16}\b")),
    ("github-token", re.compile(r"\bgh[pousr]_[A-Za-z0-9]{30,}")),
    ("openai-style-key", re.compile(r"\bsk-[A-Za-z0-9_-]{32,}")),
    ("solana-secret-key-array", re.compile(r"\[\s*(?:\d{1,3}\s*,\s*){63}\d{1,3}\s*\]")),
    # bare "token" is left out on purpose: in this repo it names Solana token mints, which are public addresses
    ("generic-secret-assignment", re.compile(r"(?:api[_-]?key|secret|(?:api|auth|access|bearer|rest|secret)[_-]?token|passw(?:or)?d)[\"']?\s*[:=]\s*[\"'][A-Za-z0-9_\-/+=]{24,}[\"']", re.I)),
    ("uuid-as-key-value", re.compile(r"(?:api[-_]?key|apikey|\bkey)[\"']?\s*[:=]\s*[\"']?[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}", re.I)),
]

# ---- real values from .env (already loaded into os.environ by the shell). In memory only. ----
SECRET_NAME = re.compile(r"KEY|TOKEN|SECRET|PASSWORD|URL|DSN", re.I)
env_values = []  # (name, value)
for n in names:
    if n.startswith("NEXT_PUBLIC_"):
        continue
    if not SECRET_NAME.search(n):
        continue
    v = os.environ.get(n, "")
    if len(v) < 12:
        continue
    variants = {v, urllib.parse.quote(v, safe="")}
    if "://" in v:
        q = urllib.parse.urlparse(v)
        for _, vals in urllib.parse.parse_qs(q.query).items():
            for x in vals:
                if len(x) >= 12:
                    variants.add(x)
        if q.password and len(q.password) >= 12:
            variants.add(q.password)
    for x in variants:
        env_values.append((n, x))

hits = {}  # (scope, label, where) -> [count, set(commits)]
scanned = {"tree": 0, "history": 0, "build": 0, "prod": 0}

def record(scope, label, where, n, commit=None):
    k = (scope, label, where)
    e = hits.setdefault(k, [0, []])
    e[0] += n
    if commit and commit not in e[1]:
        e[1].append(commit)

def scan_line(scope, where, line, commit=None):
    for label, rx in PATTERNS:
        n = len(rx.findall(line))
        if n:
            record(scope, label, where, n, commit)
    for name, v in env_values:
        n = line.count(v)
        if n:
            record(scope, "env-value:" + name, where, n, commit)

def scan_text(scope, where, text, commit=None):
    for line in text.split("\n"):
        scan_line(scope, where, line, commit)

# ---- 1. tracked tree (working copy contents of tracked files) ----
out = subprocess.run(["git", "-C", repo, "ls-files", "-z"], capture_output=True, check=True).stdout
for rel in out.decode("utf-8", "replace").split("\0"):
    if not rel:
        continue
    p = os.path.join(repo, rel)
    if not os.path.isfile(p) or os.path.islink(p):
        continue
    try:
        data = open(p, "rb").read()
    except OSError:
        continue
    scanned["tree"] += 1
    scan_text("tree", rel, data.decode("latin-1"))

# ---- 2. full history, all refs, every diff line (added and removed) ----
proc = subprocess.Popen(
    ["git", "-C", repo, "log", "--all", "-p", "--text", "--no-color", "--format=commit %H"],
    stdout=subprocess.PIPE, stderr=subprocess.DEVNULL)
commit = None
cur = "(commit message)"
ncommits = 0
for raw in proc.stdout:
    line = raw.decode("latin-1").rstrip("\n")
    if line.startswith("commit ") and re.fullmatch(r"commit [0-9a-f]{40}", line):
        commit = line[7:15]
        cur = "(commit message)"
        ncommits += 1
        continue
    if line.startswith("diff --git "):
        m = re.match(r"diff --git a/(.*) b/(.*)$", line)
        cur = m.group(2) if m else "(unknown path)"
        continue
    scan_line("history", cur, line, commit)
proc.wait()
scanned["history"] = ncommits
history_ok = proc.returncode == 0

# ---- 3. built output, only if it already exists (never builds) ----
if do_build:
    for root_rel in (".next", "out", "dist"):
        root = os.path.join(repo, root_rel)
        if not os.path.isdir(root):
            continue
        for dp, dns, fns in os.walk(root):
            dns[:] = [d for d in dns if d != "cache"]
            for fn in fns:
                p = os.path.join(dp, fn)
                if os.path.islink(p):
                    continue
                try:
                    if os.path.getsize(p) > 64 * 1024 * 1024:
                        continue
                    data = open(p, "rb").read()
                except OSError:
                    continue
                if b"\0" in data[:4096] and not fn.endswith((".map", ".js", ".json")):
                    continue
                scanned["build"] += 1
                scan_text("build", os.path.relpath(p, repo), data.decode("latin-1"))

# ---- 4. production pages and JS chunks ----
prod_error = None
def get(path):
    url = base + path
    req = urllib.request.Request(url, headers={"User-Agent": "secret-scan/1"})
    with urllib.request.urlopen(req, timeout=30) as r:
        return r.read().decode("latin-1")

if do_prod:
    ASSET = re.compile(r"(?:/_next/)?static/[A-Za-z0-9/_.~%+-]+\.(?:js|css|map)")
    HREF = re.compile(r"""(?:href|src)=["'](/[^"'#?]*)""")
    seen, queue, pages = set(), ["/"], 0
    for extra in ("/robots.txt", "/sitemap.xml", "/manifest.webmanifest"):
        queue.append(extra)
    try:
        while queue and len(seen) < 400:
            path = queue.pop(0)
            if path in seen:
                continue
            seen.add(path)
            try:
                text = get(path)
            except urllib.error.HTTPError as e:
                if path in ("/robots.txt", "/sitemap.xml", "/manifest.webmanifest") or e.code == 404:
                    continue
                raise
            scanned["prod"] += 1
            scan_text("prod", path, text)
            for a in ASSET.findall(text):
                ap = a if a.startswith("/_next/") else "/_next/" + a
                if ap not in seen:
                    queue.append(ap)
            if path.endswith(".js"):
                m = re.search(r"sourceMappingURL=([^\s*]+)", text)
                if m and m.group(1).endswith(".map") and "://" not in m.group(1):
                    queue.append(os.path.dirname(path) + "/" + m.group(1))
            if not path.startswith("/_next/") and pages < 12:
                for h in HREF.findall(text):
                    if h.startswith("/_next/") or "." in h.rsplit("/", 1)[-1]:
                        continue
                    if h not in seen and h not in queue:
                        queue.append(h)
                        pages += 1
    except Exception as e:  # network trouble means the production half is incomplete
        prod_error = type(e).__name__

# ---- report: scope, pattern, file, commits, count. Never the matched text. ----
print("scanned: tree files=%d, history commits=%d (all refs), build files=%d, prod resources=%d, env values compared=%d"
      % (scanned["tree"], scanned["history"], scanned["build"], scanned["prod"], len({n for n, _ in env_values})))
total = 0
for (scope, label, where), (n, commits) in sorted(hits.items()):
    total += n
    extra = ""
    if commits:
        extra = " commits=" + ",".join(commits[:5]) + ("+%d" % (len(commits) - 5) if len(commits) > 5 else "")
    print("HIT %-8s %-34s %s count=%d%s" % (scope, label, where, n, extra))
print("total matches: %d in %d (scope,pattern,file) groups" % (total, len(hits)))
incomplete = []
if not history_ok:
    incomplete.append("git history scan failed")
if do_prod and (prod_error or scanned["prod"] == 0):
    incomplete.append("production fetch incomplete (%s)" % (prod_error or "no resource fetched"))
if do_build and scanned["build"] == 0:
    print("note: no built output present (.next, out, dist); build scope skipped, not a pass for that scope")
for msg in incomplete:
    print("INCOMPLETE: " + msg)
if incomplete:
    sys.exit(2)
sys.exit(1 if total else 0)
PYEOF

run_scan() { # run_scan REPO ENV_FILE PROD BUILD
  local names
  if [ ! -f "$2" ]; then
    echo "INCOMPLETE: env file missing; the real-value comparison cannot run" >&2
    return 2
  fi
  names="$(sed -n 's/^[[:space:]]*\(export[[:space:]]\{1,\}\)\{0,1\}\([A-Za-z_][A-Za-z0-9_]*\)=.*/\2/p' "$2" | paste -sd, -)"
  (
    set -a
    # shellcheck disable=SC1090
    source "$2"
    set +a
    SCAN_REPO="$1" SCAN_BASE="$BASE" SCAN_PROD="$3" SCAN_BUILD="$4" SCAN_ENV_NAMES="$names" \
      python3 -I -c "$PY"
  )
}

# ---------------------------------------------------------------------------------------------
# Self-test: plant fake keys in a temp repo outside the checkout, in history only and in the tree,
# and require the scanner to find every one. A scanner that cannot fail proves nothing.
# ---------------------------------------------------------------------------------------------
self_test() {
  local tmp fake_cg fake_he fake_env rc out
  tmp="$(mktemp -d "${TMPDIR:-/tmp}/secret-scan-selftest.XXXXXX")" || return 2
  fake_cg="CG-$(LC_ALL=C tr -dc 'A-Za-z0-9' </dev/urandom | head -c 24)"
  fake_he="$(LC_ALL=C tr -dc 'a-f0-9' </dev/urandom | head -c 32)"
  fake_env="$(LC_ALL=C tr -dc 'A-Za-z0-9' </dev/urandom | head -c 30)"
  (
    cd "$tmp" || exit 2
    git init -q . && git config user.email t@example.invalid && git config user.name t
    echo "clean" >README.md
    git add README.md && git commit -q -m clean
    # clean repo, no hits expected
    printf 'FAKE_API_KEY=%s\n' "$fake_env" >"$tmp/fake.env"
    # history-only plant: committed, then removed from the tree
    printf 'const k = "%s";\n' "$fake_cg" >leak1.ts
    git add leak1.ts && git commit -q -m plant1
    git rm -q leak1.ts && git commit -q -m remove1
    # tree plants: Helius query key and a real-value-from-env plant
    printf 'https://mainnet.helius-rpc.com/?api-key=%s\n' "$fake_he" >leak2.txt
    printf 'x %s y\n' "$fake_env" >leak3.txt
    git add leak2.txt leak3.txt && git commit -q -m plant2
  ) >/dev/null 2>&1 || { rm -rf "$tmp"; return 2; }
  out="$(run_scan "$tmp" "$tmp/fake.env" 0 0 2>&1)"
  rc=$?
  rm -rf "$tmp"
  local ok=1
  [ "$rc" = 1 ] || ok=0
  echo "$out" | grep -q 'HIT history  coingecko-CG-key .*leak1.ts' || ok=0
  echo "$out" | grep -q 'HIT tree     helius-api-key-query .*leak2.txt' || ok=0
  echo "$out" | grep -q 'HIT tree     env-value:FAKE_API_KEY .*leak3.txt' || ok=0
  echo "$out" | grep -q 'HIT history  env-value:FAKE_API_KEY' || ok=0
  # the planted values must never appear in the report
  for v in "$fake_cg" "$fake_he" "$fake_env"; do
    if echo "$out" | grep -qF "$v"; then ok=0; fi
  done
  if [ "$ok" = 1 ]; then
    echo "self-test PASS: planted CoinGecko key (history only), Helius query key (tree) and env value (tree and history) all caught, none printed (scanner exit $rc)"
    return 0
  fi
  echo "self-test FAIL (scanner exit $rc); the scanner cannot be trusted"
  echo "$out" | sed 's/[A-Za-z0-9_-]\{20,\}/<redacted>/g' | head -20
  return 2
}

if [ "$QUIET" = 0 ] && [ "$DO_SELF" = 1 ] || [ "$ONLY_SELF" = 1 ]; then
  self_test
  rc=$?
  [ "$rc" = 0 ] || exit 2
  [ "$ONLY_SELF" = 1 ] && exit 0
fi

echo "repo: $REPO"
echo "branch: $(git -C "$REPO" rev-parse --abbrev-ref HEAD 2>/dev/null) commit: $(git -C "$REPO" rev-parse --short HEAD 2>/dev/null) dirty files: $(git -C "$REPO" status --porcelain 2>/dev/null | wc -l | tr -d ' ')"
[ "$DO_PROD" = 1 ] && echo "production base: $BASE"
run_scan "$REPO" "$ENV_FILE" "$DO_PROD" "$DO_BUILD"
rc=$?
case "$rc" in
  0) echo "RESULT: clean (exit 0)" ;;
  1) echo "RESULT: hits found (exit 1); do not fix or rewrite history from this script, report file, commit and count only" ;;
  *) echo "RESULT: scan incomplete (exit $rc); this is not a pass" ;;
esac
exit "$rc"
