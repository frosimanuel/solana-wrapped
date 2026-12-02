#!/usr/bin/env bash
# Production honesty check (lane 2). Anonymous HTTP only, no keys. Costs no provider calls:
# it touches only baked demo wallets (report GET, start POST that returns the baked demo job) and static pages.
#   BASE_URL=https://solana-wrapped-rosy.vercel.app scripts/check-prod-honesty.sh
# Exit 0 when every check passes, 1 otherwise.
set -uo pipefail

BASE="${BASE_URL:-https://solana-wrapped-rosy.vercel.app}"
BASE="${BASE%/}"
WALLETS=(FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND 28K7hJPL1KQx1ioTa2tUwA5Kzie9C5dCkFTDTuMYRV8K 5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ)
SHARE_404="smoke-unknown-0000"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
FAILS=0

pass() { echo "PASS $1 | $2"; }
fail() { echo "FAIL $1 | $2"; FAILS=$((FAILS + 1)); }
fetch() { curl -sS --max-time 30 -o "$2" -w '%{http_code}' "$1"; }
text() { sed -e 's/<[^>]*>/ /g' -e 's/\\"/"/g' "$1"; }

# Mirror of demoJobId in lib/report/demo.ts (same seed as scripts/smoke-prod.ts).
demo_job_id() {
  local hex
  hex="$(printf 'demo-report:%s' "$1" | shasum -a 256 | cut -d' ' -f1)"
  echo "${hex:0:8}-${hex:8:4}-4${hex:13:3}-8${hex:17:3}-${hex:20:12}"
}

# Pages
code="$(fetch "$BASE/" "$TMP/landing.html")"
[ "$code" = 200 ] || fail "pages" "landing status $code"
code="$(fetch "$BASE/w/${WALLETS[0]}" "$TMP/report.html")"
[ "$code" = 200 ] || fail "pages" "report page status $code"
code="$(fetch "$BASE/s/$SHARE_404" "$TMP/share404.html")"
[ "$code" = 200 ] || [ "$code" = 404 ] || fail "pages" "share 404 page status $code"
share_status="$code"

# Check 1: no visible placeholder percentile in the report JSON.
for a in "${WALLETS[@]}"; do
  code="$(fetch "$BASE/api/report/$a" "$TMP/rep-$a.json")"
  if [ "$code" != 200 ]; then fail "1 percentile ${a:0:4}" "status $code"; continue; fi
  if jq -e '[.report.sections[]|select(.kind=="percentile" and .placeholder==true and .hidden!=true)]|length==0' "$TMP/rep-$a.json" >/dev/null; then
    n="$(jq '[.report.sections[]|select(.kind=="percentile")]|length' "$TMP/rep-$a.json")"
    h="$(jq '[.report.sections[]|select(.kind=="percentile" and .hidden==true)]|length' "$TMP/rep-$a.json")"
    pass "1 percentile ${a:0:4}" "no visible placeholder (percentile sections $n, hidden $h)"
  else
    fail "1 percentile ${a:0:4}" "$(jq -c '[.report.sections[]|select(.kind=="percentile")]' "$TMP/rep-$a.json" | head -c 300)"
  fi
  # D-036: a rank from a sample under 100 wallets must not be shown (MIN_SAMPLE_SIZE in lib/report/percentile).
  if jq -e '[.report.sections[]|select(.kind=="percentile" and .hidden!=true and .sampleSize<100)]|length==0' "$TMP/rep-$a.json" >/dev/null; then
    pass "1b small-sample rank ${a:0:4}" "no visible rank from a sample under 100"
  else
    fail "1b small-sample rank ${a:0:4}" "$(jq -c '[.report.sections[]|select(.kind=="percentile" and .hidden!=true and .sampleSize<100)|{sampleSize,percentile}]' "$TMP/rep-$a.json" | head -c 300)"
  fi
done

# Check 2: landing has no DemoWaLLet, example link is a baked wallet, and it comes back baked (no job).
if grep -q 'DemoWaLLet' "$TMP/landing.html"; then fail "2 landing placeholder" "DemoWaLLet present"; else pass "2 landing placeholder" "no DemoWaLLet"; fi
link="$(grep -o 'href="/w/[^"?]*' "$TMP/landing.html" | head -1 | sed 's#href="/w/##')"
is_baked=0
for a in "${WALLETS[@]}"; do [ "$link" = "$a" ] && is_baked=1; done
if [ -n "$link" ] && [ "$is_baked" = 1 ]; then
  pass "2 landing link" "/w/$link is a DEMO_WALLETS wallet"
  want="$(demo_job_id "$link")"
  got="$(curl -sS --max-time 30 -X POST -H 'content-type: application/json' -d "{\"address\":\"$link\"}" "$BASE/api/report/start" | jq -r '.jobId // empty')"
  if [ "$got" = "$want" ]; then pass "2 baked path" "start returned deterministic demo jobId (no job started)"; else fail "2 baked path" "jobId '$got', want '$want'"; fi
else
  fail "2 landing link" "first /w/ link is '${link:-none}', not in DEMO_WALLETS"
fi

# Check 3: no "nothing is stored" copy; retention copy matches D-014 (report 7 days, share 90 days).
for p in landing report share404; do
  if text "$TMP/$p.html" | grep -qiE 'nothing (is|was) stored'; then fail "3 stored copy $p" "found"; else pass "3 stored copy $p" "absent"; fi
done
# report needs both windows; the share gone page describes only the share window.
check_retention() { # name file required-pattern...
  local name="$1" file="$2" pat
  shift 2
  for pat in "$@"; do
    if ! text "$file" | grep -qiE "$pat"; then fail "3 retention $name" "missing '$pat'"; return; fi
  done
  local pre='[^.]{0,30}' post='[^.]{0,40}' ev
  ev="$(text "$file" | grep -oiE "$pre$1$post" | head -1 | tr -s ' ')"
  pass "3 retention $name" "$ev"
}
if [ -z "${HONESTY_SOURCE_ONLY:-}" ]; then
  check_retention report "$TMP/report.html" '7 days' '90 days'
  check_retention share404 "$TMP/share404.html" '90 days'
fi
if [ "$share_status" = 404 ]; then pass "3 share gone status" "HTTP 404"; else fail "3 share gone status" "unknown share id returned HTTP $share_status, expected 404"; fi

# Check 4: ?demo=1 never shows the synthetic fixture.
for u in "/w/${WALLETS[0]}?demo=1" "/w/11111111111111111111111111111111?demo=1"; do
  code="$(fetch "$BASE$u" "$TMP/demo.html")"
  if [ "$code" != 200 ]; then fail "4 demo=1 ${u:0:12}" "status $code"; continue; fi
  if grep -qE 'DemoMint|DemoWaLLet' "$TMP/demo.html"; then fail "4 demo=1 ${u:0:12}" "synthetic fixture marker present"; else pass "4 demo=1 ${u:0:12}" "no DemoMint or DemoWaLLet"; fi
done

echo "failed checks: $FAILS"
[ "$FAILS" = 0 ]
