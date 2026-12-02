# Security review before the public deploy (2026-12-01)

Read-only review of `main` (working tree as of 2026-12-01 evening, other lanes editing concurrently). No network,
no keys, `.env` never opened. Method: read the files named in the brief, plus `lib/report/demo.ts`,
`lib/report/diagnostics.ts`, `lib/report/stages/pipeline.ts`, `lib/report/stages/helius-fetch.ts`, `lib/slides/report-client.ts`
and a git-history grep. Anything stated about Vercel platform behaviour comes from general knowledge of the platform,
not from a test, and is marked UNVERIFIED.

Hard rule from `CLAUDE.md`: a leaked key or fabricated results disqualifies the entry. The key-exposure result is clean
(section 1). The real risks are cost and availability, plus one config trap around demo wallets.

## Findings, ranked

### HIGH-1: demo-wallet exemption turns into an unmetered live job if the fixture file is missing on Vercel

Evidence:
- `app/api/report/start/route.ts:27` serves a demo wallet only when `loadDemoReport` returns a report. Otherwise `:30`
  skips the per-IP limiter because `isDemoWallet` is true, and `lib/report/job.ts:139` skips the breaker for the same reason.
  `job.ts:206` also skips `recordCoingeckoCalls`. Result: a full live pipeline with no per-IP limit, no breaker check and
  no breaker accounting.
- `loadDemoReport` reads `fixtures/report/<address>.json` with `existsSync`/`readFileSync` on a path built at runtime
  (`lib/report/demo.ts:57-65`, directory also overridable by `DEMO_REPORT_DIR`). `next.config.ts:6-9` traces only fonts and
  brand files for the two card routes. Nothing includes `fixtures/report/**` for `/api/report/*`. UNVERIFIED: the Vercel
  file tracer (nft) cannot follow a runtime-computed path, so the fixtures are probably absent from the deployed function.
  `.next` does not exist locally, so I could not read an `.nft.json` to confirm.
- The demo wallet addresses are public (DEMO_HREF in `lib/slides/demo.ts`, `fixtures/report/` file names, `.env.example`
  comment, docs).

Impact: anyone can hammer `POST /api/report/start` with a demo address and run unlimited real CoinGecko plus Helius jobs
(about 1,300 Helius credits and about 200 CoinGecko calls each, see MEDIUM-1) that nothing counts or limits.

Fix:
1. `next.config.ts`: add `"/api/report/start"`, `"/api/report/[id]"`, `"/api/share"` to `outputFileTracingIncludes` with
   `["./fixtures/report/**/*"]` (same shape as the existing card entries). The `[id]` route calls `findDemoByJobId` too.
2. `lib/report/demo.ts` `loadDemoReport`/`app/api/report/start/route.ts`: a demo wallet with no loadable fixture must
   not get the exemption. In `start/route.ts` change line 30 to
   `if (!isDemoWallet(address, limits) || loadDemoReport(address, limits) === null)`, and in `lib/report/job.ts:139`
   and `:206` exempt only when the report fixture loaded (pass a `hasFixture` flag, or drop the exemption in `startJob`
   entirely: a demo wallet with a fixture never reaches `startJob`).
3. Before opening the URL: `curl https://<prod>/api/report/<demo-wallet>` must answer `status: done, cached: true`. Do this
   against the Vercel deployment, not locally.

### HIGH-2: per-IP limiter is bypassed with IPv6 and there is no IP-independent cap on Helius

Evidence:
- `lib/api/rate-limit.ts:21-27` keys on the whole first `x-forwarded-for` hop. One client with an IPv6 /64 (the default for
  home connections and most VPS plans) has 2^64 distinct source addresses, so every request gets a fresh bucket. The limit
  then does nothing.
- The only IP-independent control is the breaker, and it counts CoinGecko calls only (`lib/report/job.ts:205-208`,
  `lib/api/breaker.ts:21-23`). Helius spend has a per-step client cap of 200 calls (`lib/clients/helius.ts:190`) and a
  history cap of 5,000 transactions (`lib/report/stages/helius-fetch.ts:17`), which is roughly 500 credits for full
  transactions plus about 84 parsed-events calls at 10 credits, around 1,300 credits per job (arithmetic from the constants
  and the cost notes in `helius.ts:152,181`; the plan's credit quota is not known). An attacker looping over distinct
  active wallets can drain the monthly Helius quota in a few hundred jobs, and then every honest user and every judge gets
  "This step failed".

Impact: the Helius key can be exhausted by one person in hours, with no alarm.

Fix:
1. `lib/api/rate-limit.ts` `clientIp`: normalise IPv6 to its /64 (take the first four hextets after expanding `::`) before
   hashing. Prefer `x-real-ip` or `x-vercel-forwarded-for` over `x-forwarded-for` (UNVERIFIED: Vercel overwrites
   `x-forwarded-for` with the client IP, so the first hop is not spoofable there; it would be if a proxy such as Cloudflare
   sat in front, and then the first hop is attacker-controlled).
2. `lib/api/breaker.ts` + `lib/report/job.ts` `runStage`: add a Helius counter next to the CoinGecko one
   (`breaker:helius:<day>`, `INCRBY` with `output.credits?.helius`), a `DAILY_HELIUS_CREDIT_BUDGET` env in
   `lib/report/constants.ts` (`readLimits`, `ENV_NAMES`, `.env.example`), and check it in `startJob` next to
   `getBreakerState`. Set the number from the Helius dashboard, below the remaining monthly quota divided by remaining days.
3. Set spend alerts or a hard cap on both provider dashboards before going public (not code, but it is the only backstop if
   the limiter is bypassed).

### MEDIUM-1: the daily breaker is checked only when a job starts, and nothing dedupes jobs per wallet

Evidence:
- `getBreakerState` is called once, in `startJob` (`lib/report/job.ts:139-141`). `stepJob` never rechecks, and calls are
  recorded only after each step finishes (`job.ts:205-208`). An attacker who starts many jobs before the first step lands
  gets all of them past the check. Each job is bounded (60 priced mints, 3 candle pages each, see `pipeline.ts:38-39` and
  `coingecko.ts` `DEFAULT_MAX_HISTORY_PAGES = 3`), so the overshoot is bounded per job, but the number of jobs is bounded
  only by the per-IP limit, which HIGH-2 shows is weak.
- No in-flight dedupe: the report cache is written only when the last stage finishes (`job.ts:187`), and `startJob` always
  mints a new job (`job.ts:126`). Ten starts for the same uncached wallet run ten pipelines. CoinGecko calls are cached per
  token and day (`coingecko.ts` `cached`), Helius fetches are not.
- The per-client call cap (`maxCalls` 500 CoinGecko, 200 Helius) lives in a client created fresh on every step
  (`lib/report/stages/pipeline.ts:45-46,117,150,296,458`). It limits one step, not a job.
- What one IP can spend, by the numbers in the code: 10 starts per hour, each up to roughly 200 CoinGecko calls, so
  about 2,000 calls per hour per IP (arithmetic, not measured; the real cost per job is the open item in `docs/STATUS.md`).
  The default breaker trips at 5,000 minus 1,000 reserve, so 4,000 calls: two IPs exhaust the day in about an hour. That is
  also a denial of service on new wallets for everyone else (`BUDGET_EXHAUSTED`), by design but cheap to trigger.

Impact: the breaker can be overshot, and a handful of IPs can switch off new reports for the day, including for judges.

Fix:
1. `lib/report/job.ts` `stepJob`: before `runStage`, if the job's wallet is not exempt and `getBreakerState(...).tripped`,
   return an error state with `BUDGET_EXHAUSTED`. One extra Redis GET per step.
2. `lib/report/job.ts` `startJob`: before creating a job, `setIfAbsent("inflight:<address>", jobId, LOCK_TTL_SECONDS * 4)`;
   if it already exists, return that job id. Delete the key when the job finishes or errors.
3. Reserve the budget for judging more strictly: the 1,000-call reserve holds only until Dec 15 00:00 UTC
   (`lib/report/constants.ts` `JUDGING_WEEK_START_MS`). Consider a lower per-IP start limit (3 per hour) until then, via
   `START_LIMIT_PER_HOUR` in the Vercel env, no code change.

### MEDIUM-2: `POST /api/share` has no rate limit and can fill the Redis store

Evidence: `app/api/share/route.ts:10-33`. Any valid job id mints a new 72-bit share id and writes a payload with a 90-day TTL
(`SHARE_TTL_SECONDS`, `lib/report/constants.ts`). The job id is not a secret for finished reports: `cachedJobId` and
`demoJobId` are `sha256(address)` (`lib/report/demo.ts:24-30,43-45`), so anyone can compute the job id of any wallet that has a
cached report (and the wallet address itself is what `GET /api/report/<address>` takes). The same address can be shared
unlimited times, each call is one Redis SET that lives 90 days.

Impact: an unauthenticated loop can exhaust the Upstash storage or command quota; once it is full, rate limiting, the
breaker and job state all fail with 503, which takes the whole app down.

Fix: in `app/api/share/route.ts`, after `shareBody` parsing, call `checkRateLimit({ kind: "share", limit: 20, ... })`
(extend `RateKind` in `lib/api/rate-limit.ts`), and make the share id deterministic per job (`share:byjob:<jobId>` via
`setIfAbsent`, return the existing id) so repeats do not write. Also lower `SHARE_TTL_SECONDS` to 30 days if the plan allows.

### MEDIUM-3: unauthenticated GET routes and the card routes do work per request with no limiter

Evidence:
- `GET /api/report/[id]` (`app/api/report/[id]/route.ts:61-101`), `GET /api/share/[shareId]`, and the share page
  (`app/s/[shareId]/page.tsx`, which reads the cache in both `generateMetadata` and the page body unless React dedupes) each
  cost Redis commands per request with no limiter. For an address that has a cached report, the report GET also triggers
  `ensureDoneJob` writes once per day (`lib/report/demo.ts:36-42`).
- Card routes: `app/s/[shareId]/opengraph-image.tsx` and `twitter-image.tsx` always render an `ImageResponse`
  (`lib/card/respond.tsx:46-58`). An id that passes the regex but does not exist costs one Redis GET plus a full Satori and
  PNG render, and is cached for only 60 seconds (`FALLBACK_CACHE_CONTROL`, `respond.tsx:11`). Every distinct random id is a
  distinct URL, so the CDN does not absorb it. Valid ids get a long cache (`KNOWN_CACHE_CONTROL`), which is fine.
  Ids that fail `shareIdSchema` skip Redis (`lib/card/load.ts`) but still render.
- No provider call is reachable from any GET (the OG routes, the share page and `?demo=1` only read the cache or bundled JSON).
  `?demo=1` in `app/w/[address]/page.tsx` renders the imported demo JSON and makes no network call. Good.

Impact: cheap function-time and Redis-command burn; not a key or provider-cost issue.

Fix:
1. `lib/card/respond.tsx` `respondWithCard`: when `payload === null`, do not render. Return `Response.redirect` to a static
   `/brand/generic-card.png` (pre-rendered once, put it in `public/`) with `Cache-Control: public, max-age=86400`. Same result
   for the generic preview, zero render work.
2. Apply `checkRateLimit({ kind: "read", limit: 600 })` to `GET /api/report/[id]` and `GET /api/share/[shareId]`, or put a
   Vercel Firewall rate-limit rule on `/api/*` (dashboard setting, no code; preferred for tonight).
3. `lib/card/load.ts`: wrap `createPayloadLoader` in `React.cache` (or `unstable_cache`) so `generateMetadata` and the page share
   one read.

### MEDIUM-4: no security headers at all

Evidence: `next.config.ts` has no `headers()`, and there is no `middleware.ts`/`proxy.ts` (checked with `ls`). No
`Content-Security-Policy`, `X-Frame-Options`/`frame-ancestors`, `X-Content-Type-Options`, `Referrer-Policy` or
`Permissions-Policy`. The app has a wallet connect button (`components/wallet/*`); I found no signing call
(`grep signTransaction|signMessage|solana:sign` is empty), so clickjacking cannot trigger a signature today, but the cNFT
mint would add one.

Impact: the page can be framed by any site; no defense in depth against a future XSS (token symbols come from chain data, they
are rendered through React text nodes and `sanitizeLabel`, and I found no `dangerouslySetInnerHTML`).

Fix: in `next.config.ts` add
```ts
async headers() {
  return [{ source: "/:path*", headers: [
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    { key: "X-Frame-Options", value: "DENY" },
    { key: "Content-Security-Policy", value: "frame-ancestors 'none'; base-uri 'self'; object-src 'none'; form-action 'self'" },
    { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  ]}];
}
```
Do not add a `script-src` tonight: Next injects inline scripts and a nonce setup is a bigger change. The five headers above are
safe with the current pages. Check the OG image and fonts still load after the change (they are same-origin).

### LOW-1: Upstash counters can be left without a TTL

`lib/cache/redis.ts:78-84` does `INCR` then, if the value equals the amount, a second `EXPIRE` command. If the function dies
between the two, the key lives forever. For rate-limit keys the window index is in the key name so the effect is a small
memory leak, not a lock-out. Fix: `SET key 0 EX <ttl> NX` first, then `INCRBY`, or send one pipelined `/pipeline` request.

### LOW-2: fixed-window limiter allows a 2x burst at the window edge

`lib/api/rate-limit.ts:40-44`. 20 starts in two minutes straddling the hour. Accept for the hackathon, or use the per-address
dedupe from MEDIUM-1 which removes most of the value of bursting.

### LOW-3: request bodies are parsed with no size check and no content-type check

`app/api/report/start/route.ts:13`, `app/api/share/route.ts:12` call `request.json()` unconditionally. Vercel caps bodies at
4.5 MB (UNVERIFIED, from the platform docs) and zod rejects everything wrong after parsing. A cross-origin `text/plain` form
POST from any site would be accepted and counts against the victim's IP bucket. Fix: reject when `Content-Length` is above
2 KB and when `Content-Type` is not `application/json` (400 `INVALID_INPUT`). CORS: no `Access-Control-*` headers are set
anywhere, so browsers block cross-origin reads. Keep it that way; do not add `*`.

### LOW-4: `/w/[address]` does not validate the address on the server and the client does not encode it

`app/w/[address]/page.tsx:19-39` passes the raw segment to `ReportRunner`, which calls `/api/report/${address}`
(`lib/slides/report-client.ts:153`) unencoded. The API validates with `isAddress`, so nothing reaches a provider. Fix: in the
page call `parseWalletAddress` and render the invalid-address state (or `notFound()`) before mounting the runner, and use
`encodeURIComponent` in `report-client.ts:141,153,179`.

### LOW-5: share payload and report endpoints are public by address

`GET /api/report/<address>` returns the full cached report to anyone who knows the address, and share pages show the full
address, PnL and top token (`lib/api/share-card.ts:20-34`). Wallet data is public on chain and the product is paste-any-address,
so this is by design; make sure the share button copy says the link shows the full address. Share ids are 72 random bits
(`app/api/share/route.ts:31`), job ids are v4 UUIDs (`job.ts:126`); neither is enumerable.

### LOW-6: `lib/cache/*`, `lib/api/*` and `lib/report/demo.ts` are not marked `server-only`

Only the two provider clients, `job.ts`, `pipeline.ts`, `classify.ts` and `demo-bake.ts` import `server-only`. I traced every
`"use client"` file and none imports `lib/cache`, `lib/clients`, `lib/api` or `lib/report/{job,demo,stages}`, so nothing leaks
today. The Redis token sits in `lib/cache/redis.ts` and `lib/cache/index.ts`. Fix: add `import "server-only";` as line 1 of
`lib/cache/index.ts`, `redis.ts`, `file.ts`, `lib/api/breaker.ts`, `lib/api/rate-limit.ts` and `lib/report/demo.ts` (the vitest
alias already stubs it, `CLAUDE.md` Commands).

### LOW-7: `GET /api/report/[id]` returns provider usage diagnostics

`toPublicState` strips stage outputs but keeps `diagnostics` (call counts, credits, per-stage ms, cache hits). Not a secret, but
it tells an attacker exactly how much each job costs. Fix: in `lib/report/job.ts` `toPublicState` drop `diagnostics` from the
public shape unless a `DEBUG_DIAGNOSTICS` env is set; check `lib/slides/report-client.ts` does not read it first.

### INFO

- Git history email: all 37 commits carry `frosimanuel@gmail.com` and the repo is public (D-017). If that address should not
  be public, rewrite history before more people clone, or accept it. Not a key. History rewrite needs cube's call.
- Docs name local scratchpad paths: `docs/research/coingecko-brand-kit.md:42-60`, `coingecko-probe-2-2026-12-01.md:88`,
  `helius-probe-2026-12-01.md:107` contain `/private/tmp/claude-501/-Users-cube-casa-solana-wrapped/...`, and
  `docs/STATUS.md:59,64` contain `/Users/cube/casa/solana-wrapped`. They reveal the macOS user name and project path, nothing
  exploitable. Replace with `<scratchpad>` if you want them gone (`sed` on four files).
- `CLAUDE.md`, `docs/` and `fixtures/` mention `~/casa/gary` (another project) and the AWS dev server in passing; no hostnames,
  IPs, instance ids or account numbers found by grep (`i-0`, `ec2`, `amazonaws`, IPv4 patterns were not exhaustively searched,
  only the strings `cube`, `casa/`, `/Users/`, `scratchpad`, `orca/`).
- Fixtures contain real public wallet addresses of third parties (`fixtures/README.md` lists them truncated, the JSON files
  hold full ones, and `fixtures/report/FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND.json` is the demo wallet). If any of them is
  cube's own wallet, it links cube's identity to the repo; cube to confirm (`docs/STATUS.md:38` says the demo wallets are still
  placeholders).
- `fixtures/**` and `docs/**` contain the literal strings `api-key=` and `x-cg-pro-api-key` only as parameter names or `SECRET`
  test placeholders, no values.
- Redis outage behaviour is fail-closed: the limiter and `startJob` throw `CacheUnavailableError`, mapped to 503
  (`lib/api/errors.ts:280-284`). Good.
- Helius JSON-RPC errors arrive as HTTP 200; `HeliusError` carries the provider's message (`lib/clients/helius.ts:17-26`) but
  `describeFailure` (`lib/report/job.ts:153-160`) never stores it, and `toErrorResponse` never returns raw error text. Good.
- Supply chain, see section 6.

## Threat model walk-through (what I checked, including what is fine)

### 1. Key exposure: clean
- `COINGECKO_API_KEY` and `HELIUS_API_KEY` are read only inside `lib/clients/coingecko.ts:157` and `helius.ts:200`, both
  `server-only`. The CoinGecko key goes in a header (`coingecko.ts` `getJson`). The Helius key goes in the URL query
  (`helius.ts:207`), the one place where a key sits in a URL.
- `createBudgetedFetch` never logs, stores or throws the URL or init (`lib/clients/fetch-with-budget.ts:1-2`, the
  `BudgetExceededError` message names the provider only). `ProviderHttpError`, `ProviderShapeError`, `MissingApiKeyError` carry
  provider name, status, shape detail, env variable name, never URLs (`lib/clients/errors.ts`). Nothing in `lib`, `app` or
  `components` logs a `Request` or `Response` object. The only `console` call is `logJobFinished` (`lib/report/diagnostics.ts:108`):
  job id, shortened address, counts.
- Job records and cached reports hold stage outputs and `describeFailure` text only (generic strings). Share payloads are built
  from the report (`lib/api/share-card.ts`). Fixtures: `git grep` for CoinGecko-key and UUID-style key shapes over the tree
  and `git log --all -p` over all history found no key value; the only hits are the test placeholder `SECRET`.
- `NEXT_PUBLIC_*`: only `NEXT_PUBLIC_SITE_URL` (public URL) and `NEXT_PUBLIC_SOLANA_CLUSTER` (no match in code besides
  `.env.example`). No key has that prefix. `.env*` is gitignored with `!.env*.example`; `git ls-files` shows only `.env.example`.
- `.mcp.json` holds no secret; `scripts/mcp-coingecko.sh` sources `.env` at launch and exports the key only to the child
  process. It does not echo it. It needs `.env` present, so it is harmless on CI.
- Residual risk: the Helius key in a query string will show up in Helius's own logs and in any HTTP client that logs the URL
  (not ours). Helius also accepts an `Authorization`-style header on some endpoints (UNVERIFIED for these two); if so, switch
  `helius.ts:207` to a header.
- Operational: set both keys in Vercel as server-only env (no "expose to browser" toggle), Production scope only, and rotate
  both after the hackathon because the repo is public and the probes pasted them into shell sessions.

### 2. Abuse of `/api/report/start` and `/step`
See HIGH-1, HIGH-2, MEDIUM-1. Additional facts:
- Order in start: validate, demo shortcut, limiter (non-demo), then `startJob`, which checks cache for a finished report, then the
  breaker. A cache hit still burns one of the 10 starts but costs no provider call.
- Step: `getJob` first (unknown uuid is a cheap 404, one Redis GET, unlimited), then limiter 120 per hour per IP
  (`app/api/report/[id]/step/route.ts:122-135`). The lease (`LOCK_TTL_SECONDS` 65, `job.ts:244`) stops two steps running the same
  stage. A job needs fewer steps than 120, so one IP can finish about 10 jobs per hour.
- Job id: `randomUUID()` v4, 122 random bits; not guessable. The job id works as a capability for stepping that job.
  `GET /api/report/<jobId>` is public by id.
- Share id: `randomBytes(9)` base64url, 72 bits, validated by `^[A-Za-z0-9_-]{8,32}$`.
- Demo wallets: exemption list from `DEMO_WALLETS`; safe only when the fixture exists (HIGH-1).
- Spend per attacker per hour at default limits (arithmetic): 10 jobs x (about 200 CoinGecko calls, about 1,300 Helius credits)
  per IP; unbounded across IPs or IPv6 (HIGH-2). Real per-job cost has not been measured on the dashboard.

### 3. Input handling
- Address: `startReportBody` -> `parseWalletAddress` -> `isAddress` from `@solana/kit` (base58, 32 bytes), trimmed
  (`lib/solana/address.ts`, `lib/api/schemas.ts`). Used in cache keys as `report:<address>:2026`, `job:<uuid>`,
  `lock:job:<uuid>`, `share:<id>`, `rl:<kind>:<sha256 prefix>:<window>`, `breaker:cg:<date>`, `job:<uuid>:<blob>`. The charsets
  (base58, uuid, base64url) cannot contain `:` so keys do not collide across record types. One note:
  `GET /api/report/[id]` treats the segment as an address first and a job id second; a base58 string cannot be a uuid (hyphens),
  so the two spaces do not overlap.
- Provider URLs: mints from chain data are interpolated unencoded in `coingecko.ts` `ohlcvEndpoint`; `coinId` is encoded. Mints
  come from Helius transaction data (valid base58 pubkeys). Low risk; encode anyway with `encodeURIComponent(mint)`.
- File cache keys (`lib/cache/file.ts` `fileNameForKey`): local dev only; Vercel uses Redis or memory (`selectCacheKind`). Not
  reachable in production.
- `loadDemoReport` guards the file name with `SAFE_ADDRESS` (`lib/report/demo.ts:61`) and the address must be in
  `DEMO_WALLETS`; no traversal. `DEMO_REPORT_DIR` is env-controlled, not request-controlled.
- OG route: no query string is read; only the path param, validated by `shareIdSchema` before the cache read.

### 4. Cost amplification
See MEDIUM-3. No GET triggers a provider call. `?demo=1` is a static import. POST `/api/share` writes (MEDIUM-2).

### 5. Headers and platform
- Headers: MEDIUM-4. CORS: none set, good. Error bodies: fixed table (`lib/api/errors.ts:230-253`), no stack, no provider text,
  `Retry-After` on 429. Unknown errors become `INTERNAL_ERROR`. Next may print an unhandled stack to Vercel logs only.
- `maxDuration = 60` is set only on the step route (`app/api/report/[id]/step/route.ts:109`). The start route and the card
  routes use the platform default, which is fine for a Redis write and a PNG render. Step budget 40 s, lease 65 s: consistent.
  Check the Vercel plan allows 60 s functions (Hobby does as of the hosting notes, `docs/research/hosting-limits-2026-12-01.md`).
- Memory cache on Vercel without Redis: jobs are refused (`job.ts:120`, `JOBS_UNAVAILABLE`) and sharing is off
  (`share/route.ts:18`), but the limiter and breaker would be per-instance. Condition for launch: Upstash env vars set on
  Production and `ensureCacheReady` passing.

### 6. Supply chain
- `pnpm-lock.yaml` (lockfileVersion 9.0): 682 `resolution` entries, 682 `integrity` hashes, no `tarball:` or git or GitHub URLs.
- `package.json` has no `preinstall`, `install`, `postinstall` or `prepare` script. `pnpm-workspace.yaml` sets
  `allowBuilds: esbuild: false, sharp: false, unrs-resolver: false`, so dependency build scripts do not run (pnpm 11 default).
  Consequence to check, not a security risk: `sharp` off means `next/image` optimisation falls back to the WASM or JS path; the
  card uses `next/og` (Satori + resvg WASM), which does not need `sharp`.
- Dependencies are few and mainstream (`next`, `react`, `@solana/kit`, `zod`, `radix-ui`, `lucide-react`, wallet-standard).
  `@tailwindcss/turbopack` is a devDependency used by the turbopack rule; confirm it is a published package at that version
  (`pnpm view @tailwindcss/turbopack@4.3.3`), I did not (no network). Run `pnpm audit --prod` on a networked machine before
  the deploy.
- `.claude/settings.json` and `.claude/agents|rules` are tracked (intended, `.gitignore` allowlist). Do not put a token in
  `settings.json`; I did not open it for secrets beyond confirming it is tracked.

### 7. Repo hygiene
See INFO. No `.env`, key, token or credential file is tracked. Docs hold local paths and the maintainer's git email.

## Safe to go public tonight?

**Yes, conditionally.** Key exposure is clean, there is no path from a GET to a provider call, error responses are generic, the
lockfile is sound, and the browser never sees a key. The remaining risk is a cost and availability risk against the two provider
keys, not a leak. Conditions, in order:

1. Fix HIGH-1 (tracing plus the exemption guard), redeploy, then `curl https://<prod>/api/report/<demo-wallet>` returns
   `done` from the Vercel deployment. Without this, anyone can run unmetered jobs on the demo wallet address.
2. Fix HIGH-2 step 1 (IPv6 /64 bucket) and set a hard spend alert or cap on both provider dashboards. If the Helius counter
   (step 2) does not make it in tonight, lower `START_LIMIT_PER_HOUR` to 3 and say so in `docs/STATUS.md`, and watch the Helius
   dashboard after launch.
3. Upstash env vars set on Production (`KV_REST_API_URL`/`KV_REST_API_TOKEN` or the `UPSTASH_*` pair); `POST /api/report/start`
   for a real wallet must not answer `JOBS_UNAVAILABLE`. Keys set as server-only Production env, `NEXT_PUBLIC_SITE_URL` set to
   the production URL.
4. Add the Vercel Firewall rate-limit rule on `/api/*` (dashboard, no code) as the stand-in for MEDIUM-2 and MEDIUM-3, and
   add the MEDIUM-4 headers (five lines in `next.config.ts`).
5. Rotate both keys after the hackathon; the repo is public.

MEDIUM-1 (breaker recheck and per-wallet dedupe), MEDIUM-2 (share limiter), MEDIUM-3 (static fallback card) and all LOW items
can follow within the week; none exposes a key. Launch should not wait for them if conditions 1 to 4 hold.
