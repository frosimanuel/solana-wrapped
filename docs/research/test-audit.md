# Test suite audit

Read-only audit of the vitest suite. Facts here come from `/Users/cube/casa/solana-wrapped` on branch `main`, HEAD `3d5adb7`
at commit time (the run started at `b3a7fdc`; other agents were editing the tree, so uncommitted edits to
`lib/report/pricing/price-series.ts`, `lib/report/stages/pipeline.ts`, `scripts/smoke.ts` and
`tests/lib/report/pricing/price-series.test.ts` were part of the run). The brief said about 70 files and 605 tests at
`87f126b`; the tree has grown since.

## 1. Run

Command (after the first attempt, see note): `lockf -k /tmp/orca-heavy.lock pnpm test --reporter=json --outputFile=<scratch>/vitest.json`, `set -o pipefail`.

- Exit code: **0**. Test files: **73 passed**. Tests: **640 passed, 0 failed, 0 skipped, 0 todo** (JSON reporter: `numTotalTests 640`, `numPassedTests 640`, `numPendingTests 0`, `numTodoTests 0`).
- Typecheck was **not** run (out of scope); `vitest` does not typecheck, so this says nothing about types.
- Note on the first attempt: the literal command with `pnpm test -- --reporter=json` passes the flags to vitest as positional filters (the script is `vitest run`), so it printed the default reporter and wrote no JSON. Use `pnpm test --reporter=json --outputFile=...` (no `--`). The default-reporter run also gave 73 files, 640 tests, exit 0.
- No `.skip`, `.todo`, `.only`, `toMatchSnapshot` or `toMatchInlineSnapshot` anywhere under `tests/`, `lib/`, `components/`. No test file has zero `expect(`.

## 2. Per-file test counts (JSON reporter)

| File | Tests |
|---|---:|
| `components/Attribution.test.tsx` | 1 |
| `lib/api/not-implemented.test.ts` | 1 |
| `lib/api/schemas.test.ts` | 3 |
| `lib/cache/cache.test.ts` | 14 |
| `lib/cache/index.test.ts` | 8 |
| `lib/clients/clients.test.ts` | 7 |
| `lib/clients/fetch-with-budget.test.ts` | 10 |
| `lib/report/types.test.ts` | 3 |
| `lib/solana/address.test.ts` | 5 |
| `tests/app/api/demo-reports.test.ts` | 6 |
| `tests/app/api/route-contract.test.ts` | 3 |
| `tests/app/api/routes.test.ts` | 23 |
| `tests/app/api/share-card.test.ts` | 3 |
| `tests/app/pages/pages.test.tsx` | 6 |
| `tests/app/s/opengraph-image.test.ts` | 6 |
| `tests/components/slides/deck.test.tsx` | 3 |
| `tests/components/slides/hero-number.test.tsx` | 4 |
| `tests/components/slides/landing-form.test.tsx` | 4 |
| `tests/components/slides/report-runner.test.tsx` | 17 |
| `tests/components/slides/share-actions.test.tsx` | 6 |
| `tests/components/slides/states.test.tsx` | 22 |
| `tests/components/slides/story-shell.test.tsx` | 7 |
| `tests/components/slides/token-chip.test.tsx` | 5 |
| `tests/components/wallet/ConnectButton.test.tsx` | 6 |
| `tests/components/wallet/ConnectButton.wired.test.tsx` | 2 |
| `tests/components/wallet/connect-chip.test.tsx` | 4 |
| `tests/lib/api/errors.test.ts` | 2 |
| `tests/lib/api/limits.test.ts` | 11 |
| `tests/lib/cache/atomic.test.ts` | 12 |
| `tests/lib/cache/redis.test.ts` | 11 |
| `tests/lib/cache/select.test.ts` | 11 |
| `tests/lib/card/fonts.test.ts` | 2 |
| `tests/lib/card/model.test.ts` | 18 |
| `tests/lib/card/render.test.tsx` | 7 |
| `tests/lib/card/respond.test.ts` | 4 |
| `tests/lib/clients/coingecko.test.ts` | 14 |
| `tests/lib/clients/helius.test.ts` | 8 |
| `tests/lib/content/expr.test.ts` | 8 |
| `tests/lib/content/format.test.ts` | 9 |
| `tests/lib/content/parse-punchlines.test.ts` | 6 |
| `tests/lib/content/select.test.ts` | 19 |
| `tests/lib/report/constants.test.ts` | 2 |
| `tests/lib/report/demo-bake.test.ts` | 6 |
| `tests/lib/report/diagnostics.test.ts` | 9 |
| `tests/lib/report/e2e/fkey-job.test.ts` | 5 |
| `tests/lib/report/e2e/price-errors.test.ts` | 5 |
| `tests/lib/report/graveyard/graveyard.test.ts` | 15 |
| `tests/lib/report/job.test.ts` | 21 |
| `tests/lib/report/metrics-keys.test.ts` | 3 |
| `tests/lib/report/percentile/bots.test.ts` | 8 |
| `tests/lib/report/percentile/percentile.test.ts` | 12 |
| `tests/lib/report/percentile/sampler.test.ts` | 14 |
| `tests/lib/report/pricing/counterfactual.test.ts` | 20 |
| `tests/lib/report/pricing/index.test.ts` | 4 |
| `tests/lib/report/pricing/ledger.test.ts` | 34 |
| `tests/lib/report/pricing/lookup.test.ts` | 12 |
| `tests/lib/report/pricing/price-series.test.ts` | 15 |
| `tests/lib/report/report-extras.test.ts` | 5 |
| `tests/lib/report/sanitize.test.ts` | 9 |
| `tests/lib/report/stages/assemble.test.ts` | 5 |
| `tests/lib/report/stages/classify.test.ts` | 8 |
| `tests/lib/report/stages/helius-fetch.test.ts` | 11 |
| `tests/lib/report/stages/normalize.test.ts` | 8 |
| `tests/lib/report/stages/pnl-adapter.test.ts` | 4 |
| `tests/lib/report/stages/signed-labels.test.ts` | 3 |
| `tests/lib/report/stages/swap-references.test.ts` | 2 |
| `tests/lib/report/totals/totals.test.ts` | 13 |
| `tests/lib/site-url.test.ts` | 3 |
| `tests/lib/slides/copy-doc.test.ts` | 13 |
| `tests/lib/slides/demo-fixture.test.ts` | 3 |
| `tests/lib/slides/report-client.test.ts` | 24 |
| `tests/lib/slides/view-model.test.ts` | 20 |
| `tests/scripts/sample-wallets.test.ts` | 3 |

Two layouts coexist: co-located (`lib/api`, `lib/cache`, `lib/clients`, `lib/solana`, `lib/report/types.test.ts`, `components/Attribution.test.tsx`) and `tests/**`. `lib/clients/*.test.ts` and `tests/lib/clients/*.test.ts` test the same two clients; `lib/cache/*.test.ts` and `tests/lib/cache/*.test.ts` likewise. Harmless, but a worker looking for "the cache tests" finds two places.

## 3. Findings, ranked by risk

Overall: this is a strong suite. Provider clients are tested at the `fetch` level (a real `createCoinGeckoClient` or `createHeliusClient` over a fake `FetchImpl`), not by mocking the client, so a renamed path, param or header is visible. D-016 has real regression tests. The risks below are the places where that discipline stops.

### R1 (high). The live sampler API has no test and its cursor parameter is unverified

`lib/report/percentile/sampler/api-live.ts:13-56` (`createLiveApi`) is the only code that builds the percentile sample from CoinGecko, and nothing under `tests/` or `lib/` references it (only `scripts/sample-wallets.ts:69` calls it). `tests/scripts/sample-wallets.test.ts:17,40,49` passes `throwingFetch` and runs the fixture API, so the live URL builders are never executed. The file's own comment (line 11) says "listing endpoints and the cursor parameter name are unverified". This is exactly the D-016 failure mode: the parts that talk to the provider are the parts nobody exercises, and the percentile is a headline claim ("real percentile, we can show the sample and the method").

Fixtures that exist for this and are used by no test: `fixtures/coingecko/wallet-trades-empty.json`, `wallet-trades-error-400-window.json`, `wallet-pnl.json`, `wallet-balances.json` (grep over `tests/ lib/ scripts/ app/ components/`: zero references). The 400 and empty-window behaviours are documented in `CLAUDE.md` ("Data layer facts") and `fixtures/README.md` but pinned by nothing.

Add `tests/lib/report/percentile/api-live.test.ts` (a fake `FetchImpl`, `requestsPerSecond` large, no key printed):
- `walletTrades requests /wallets/{w}/trades with from, to, per_page=300 and the x-cg-pro-api-key header`: assert pathname, the three query params, header value, and that `cursor` is added URL-encoded only when non-null.
- `walletTrades returns rows and meta.next_cursor from wallet-trades-bot-page1-trimmed.json`, and `an empty window (wallet-trades-empty.json, HTTP 200) returns zero rows and a null cursor`.
- `a 400 window error (wallet-trades-error-400-window.json) rejects with a message naming the path but not the key or query`.
- `tokenOhlcvDay asks for limit=365 and include_inactive_source=true and returns ohlcv_list from ohlcv-day-dead-HOMELESS.json`.
- `poolTradeAddresses reads tx_from_address from pool-trades-page.json and the next cursor`.
The cursor param name stays unverified until the calibration slice; the test should say so in a comment so a rename shows up as one RED.

### R2 (high). The end-to-end pricing fake returns a world with no failures and no dead tokens

`tests/lib/report/e2e/fkey-job.test.ts:49-69` (`fakeCoinGecko`):
- `/ohlcv/day` returns the same 330-candle smooth uptrend (volume 5000 every day) for every mint, ignores `before_timestamp` and `include_inactive_source`, and never 404s. So the e2e never exercises a dead token, the 404 "no OHLCV" path, a SOL-denominated series, or history paging.
- `/token_price/` returns `"0.0042"` for every mint: never `null` (the probe says a dead token returns `null`), never a silently dropped invalid address.
- `/info` returns `{name, symbol}` only: no `launchpad_details`, no `coingecko_coin_id`, so the graveyard's graduation logic is untested end to end.
- `FKEY` fixtures are real, the prices are not. `expect(totals.tradeCount).toBeGreaterThanOrEqual(1)` (line 109-111) cannot go RED on a lost trade.

Two good pieces already exist and should be reused: `tests/lib/report/e2e/price-errors.test.ts` (429 and 404 per mint, D-016) and the dead-token OHLCV fixtures used by `price-series.test.ts` and `graveyard.test.ts`. Missing is the join: one job run over the real fixtures where one mint is priced, one is dead (HOMELESS-shaped candles, `token_price` null), one has OHLCV 404.

### R3 (high). Provider failure modes on the Helius side and on SOL/USD are untested at stage level

- `tests/lib/report/stages/helius-fetch.test.ts` has one outage test (`survives a Parsed Events outage`, line 176). There is no test for the `getTransactionsForAddress` call itself failing mid-month (429 after retries, 5xx, JSON-RPC error inside an HTTP 200 such as `fixtures/helius/rpc-error-limit-1001.json`, malformed JSON). What should happen is unspecified in tests: the job should end in `error` with `STAGE_FAILED`, and a partially fetched month must not be cached as finished.
- The SOL/USD `market_chart/range` call (`lib/clients/coingecko.ts:187-205`) is tested for 400 and shape drift in `lib/clients/clients.test.ts:70-81`, but no test runs the price stage with SOL/USD returning 429 or 5xx. The D-016 e2e covers per-mint OHLCV only.
- No provider timeout exists in the code (`grep AbortSignal|timeout` over `lib/clients` finds nothing) and therefore none is tested. A hung `fetch` runs until the route's `maxDuration` 60 s; the 65 s lease then expires and the next poll re-runs the stage. That is acceptable only if documented; at minimum pin it.
- Malformed JSON (`res.json()` rejecting) is not tested on any CoinGecko path; `ProviderShapeError` is tested for a wrong shape, not for a body that is not JSON.

### R4 (medium). Lock and lease: the happy and double-claim cases are pinned, expiry is not

Covered: `tests/lib/report/job.test.ts:88` (two concurrent steps, one run), `:113` (lock released on failure), `:147` (does not delete another holder's lock), `tests/lib/report/constants.test.ts` (`LOCK_TTL_SECONDS` above stage budget and `maxDuration`), `tests/lib/cache/atomic.test.ts:23-41` (`setIfAbsent` claims once, atomic under concurrency, for memory, file and redis stand-ins), `tests/app/api/route-contract.test.ts:65` (`retryAfterMs` when the lease is held).

Not covered:
- A crashed holder: the lock is set and never released, time passes the TTL, the next `stepJob` claims and runs the stage (the comment at `lib/report/job.ts:235-237` promises "retryable when the lease expires"). The memory cache accepts `now`, so this is deterministic.
- The takeover test (`job.test.ts:147`) writes the other holder's token by hand and uses a mutable `currentJobId` set after `startJob`; it proves the compare-and-delete, but not that a second real `stepJob` running during the expired lease does not double-spend (the "run twice" half of D-016).
- A job in `status: "error"` polled again: the first read returns it unchanged (`job.ts:243`), tested only for `done` (`job.test.ts:78`).
- Redis `setIfAbsent` is tested at the command level (`tests/lib/cache/redis.test.ts:61`), not for concurrency against a shared state; acceptable, but note the Redis lease is never tested against a real server.

### R5 (medium). Exports and routes with no direct test

From a name-reference scan of every exported function/const/class in `lib/` and `app/` against all test files (a name never appearing in a test is listed; some are covered indirectly, marked "indirect"):

- `lib/report/percentile/sampler/api-live.ts`: `createLiveApi` (see R1).
- `lib/api/errors.ts`: `toErrorResponse` (indirect through route tests; `tests/lib/api/errors.test.ts` has 2 tests, untracked file, not in HEAD).
- `lib/cache/index.ts`: `getCache`, `isVercelEnv` (indirect via `setCacheForTesting`; `select.test.ts` covers the selection by env).
- `lib/clients/coingecko.ts`: `getCoinGeckoClient`; `lib/clients/helius.ts`: `getHeliusClient`, `creditsForPage` (indirect: credits asserted as 10 per call).
- `lib/report/demo.ts`: `loadDemoReport`, `findDemoByJobId`, `ensureDoneJob`, `demoJobState`, `cachedJobId` (indirect via `tests/app/api/demo-reports.test.ts`, 6 tests: good).
- `lib/report/demo-bake.ts`: `runLivePipeline` (the live bake path; only the fixture path is run).
- `lib/report/percentile/sampler/metrics.ts`: `walletMetrics`, `topTokensByUsd`, `walletDeadTokenPct` (indirect through `sampler.test.ts:205-240`); `wrappers.ts`: `withCap`, `SamplerCapReached` (indirect via `sampler-resume.test.ts:82`).
- `lib/report/pricing/coverage.ts`: `createCoverageCollector`; `pricing/lookup.ts`: `candleUsd`; `pricing/swap-price.ts`: `isStable`, `isCashMint`; `percentile/rows.ts`: `dedupeRows` (indirect through ledger and sampler tests).
- `lib/report/stages/normalize.ts`: `normalizeEvents` (the name does not appear; `normalize.test.ts` runs `normalizeTransactions`, so confirm `normalizeEvents` is a thin wrapper or add a test).
- `lib/solana/address.ts`: `describeAddressError`; `lib/card/respond.tsx`: `renderCardResponse` (indirect through `tests/lib/card/respond.test.ts`, 4 tests).
- `app/providers.tsx` (`Providers`), `lib/slides/fonts.ts`, `lib/utils.ts` (`cn`): UI plumbing, low risk.
- Route handlers: all five (`app/api/report/start`, `[id]`, `[id]/step`, `app/api/share`, `[shareId]`) are exercised in `tests/app/api/routes.test.ts` (23 tests) and `route-contract.test.ts` (3), but **always with the pipeline mocked** (`routes.test.ts:5-14`, `route-contract.test.ts:9`). No test goes route to real `createStages` to fixture-backed providers. The e2e goes `startJob`/`stepJob` to real stages and skips the routes. The seam between them (`defaultDeps()` wiring in `app/api/report/start/route.ts:41` and `step/route.ts:5`) is untested.
- Pages and OG image: `tests/app/pages/pages.test.tsx` (6), `tests/app/s/opengraph-image.test.ts` (6): present. `app/w/[address]/page.tsx` only through `pages.test.tsx` and `demo-extras.json`.

### R6 (medium). Flakiness and hygiene

- Clock: `tests/app/api/routes.test.ts:97` builds the breaker key from `new Date()`, while the route computes the day from `Date.now()` (`app/api/report/start/route.ts:36`). A run that straddles 00:00 UTC fails. Fix: `vi.useFakeTimers({ toFake: ["Date"] })` with `vi.setSystemTime`, or take the day from the response.
- `tests/scripts/smoke-prod.test.ts:39` passes `now: Date.now` (harmless if only used for durations; check).
- No test uses real timers or `setTimeout`; every client test injects `sleep`, `now`, `requestsPerSecond` (good). The e2e and job tests inject `now`.
- Env mutation: `tests/app/api/routes.test.ts:69-90,164,178,253` set `process.env.*` directly and clean up only at the start of the next `beforeEach` (lines 36-39), never in an `afterEach`; the last test's values leak to the end of the file only (vitest isolates files, 73 workers), so no cross-file leak today. `tests/lib/cache/select.test.ts` stubs env and `fetch` with `vi.stubEnv`/`vi.stubGlobal` and does clean up (`unstubAllEnvs` at lines 32 and 58, `unstubAllGlobals` at 59): this is the pattern `routes.test.ts` should copy.
- Filesystem: every writing test uses `mkdtemp(os.tmpdir())` (`atomic.test.ts:63`, `cache.test.ts:64,78`, `demo-bake.test.ts:19`, `sampler-resume.test.ts:17`, `sample-wallets.test.ts:14,38`, `demo-reports.test.ts:24`). Nothing writes into the repo or `data/cache/`. Cleanup: `rmSync` appears in `demo-reports.test.ts` and `demo-bake.test.ts`; `sample-wallets.test.ts` and `sampler-resume.test.ts` import `mkdtempSync` and show no `rmSync` (temp litter only, in `/tmp`).
- Module state: `setCacheForTesting`/`resetCacheForTesting` is a shared singleton; `route-contract.test.ts:62` resets in `afterEach`, `routes.test.ts` sets in `beforeEach` and never resets. Fine inside one file, but a new file that forgets to reset inherits the previous file's cache only if the workers are shared (`isolate` is on today; vitest printed "~5.4 s faster with isolate: false", so do not turn that on without adding the resets).
- Order dependence: none found; `job.test.ts:44-46` re-creates the cache per test. The `currentJobId` mutable at `job.test.ts:43,147` is the only cross-test-shaped variable and is assigned inside its test.

### R7 (medium). Tests that can stay green for the wrong reason

- `tests/lib/report/e2e/fkey-job.test.ts:109-111,113`: `toBeGreaterThanOrEqual(1)` on trade count, `toBeGreaterThan(0)` on helius and coingecko calls. Pin the exact numbers (the fixture has 2 successful swaps and 1 failed tx; `coverage.transactions` is already pinned to 3 at line 112).
- `tests/lib/report/e2e/fkey-job.test.ts:117-119`: `lines.length > 0` and "every line has text" prove the selector emits something, not that the right punchline fires for these trades.
- `tests/lib/report/constants.test.ts:6-14`: asserts two inequalities between constants. Useful (it is the D-016 pin) but it cannot fail if the step route stops honouring the budget; it tests numbers, not behaviour. The lease test that would fail is the R4 expiry test.
- `lib/api/not-implemented.test.ts` (1 test) pins a stub that nothing in `app/` imports any more; delete both or keep as a canary.
- `tests/lib/report/metrics-keys.test.ts` parses `docs/content/punchlines.md` and compares to `SLIDE_METRIC_KEYS`: this is a good doc-to-code test, but its floor `toBeGreaterThanOrEqual(39)` goes stale silently.
- `tests/components/slides/states.test.tsx` (22) and `deck.test.tsx` (3) render with `renderToStaticMarkup`-style assertions on text; they pin copy, which is the intent (`copy-doc.test.ts` ties `SLIDE_COPY` to `docs/content/slides-copy.md`, 13 tests). Not tautologies, but they will break on every copy edit by design.
- `tests/lib/report/graveyard/graveyard.test.ts` has 15 tests against 15+ spec rows; spec T-G15 (below) is the one missing.

### R8 (medium). Spec linkage

Good: `ledger.test.ts` names R1, R3, R4, R5 and `spec 8.1/8.2` in test titles; D-013, D-014, D-016, D-018 appear in titles. Gaps:
- Only 5 matches in the whole suite for the spec ID patterns `T-G##`, `T-T##`, `T-P##`, `S-##`, `R#`. The two specs (`docs/specs/pricing-and-pnl.md` section 9, `docs/specs/graveyard-totals-percentile.md` section 7) list 100+ named tests; you cannot grep which are implemented. Add the ID to each `it()` title (`it("T-G04 exactly 30 days silent is dead, 29 is alive")`) and a one-line script test that every ID in the spec appears in some test title. That one test would turn this table into a gate.
- Spec items with no test found by name search:
  - T-G15 "candle close matches token_price within 5%" (WIF `ohlcv-day-WIF-page1.json` vs `token-price-multi.json`), the spec's own contract check. No `5%` / `0.05` assertion in `tests/lib/report/graveyard` or `tests/lib/clients`.
  - S-19 "throttle never exceeds 3 req/s (fake timers)" and S-20 "429 backs off with jitter, 3 tries, records the typed error" (the budgeted fetch tests at `lib/clients/fetch-with-budget.test.ts:61,93,102` cover 429 retry and refill, but not the sampler's typed-error recording or jitter).
  - Spec 6, "Zero 2026 activity: pipeline stops after stage 2": `content/select.test.ts:169` and `view-model.test.ts:110` cover the slides side; no pipeline test asserts the job stops after `fetch-events` for a wallet with no swaps and produces no totals, no percentile, no share card.
  - Spec 6, "Sample file missing, unparseable or version unsupported: loadSample() returns available:false": `percentile.test.ts` probably covers it (T-P05, T-P06); confirm by title when IDs are added.
  - CLAUDE.md hard rule "Attribute data wherever it is shown": `Attribution.test.tsx` pins the component; no test iterates every slide and card and asserts the attribution is present. `deck.test.tsx` has 3 tests for a deck of many slides.
  - CLAUDE.md "numbers shown to users carry provenance": `tests/lib/report/types.test.ts` (3) and `provenance-schema.ts` (`provenanceSchema` unreferenced by name). A test that every numeric slide field in `fixtures/report/demo-report.json` has a provenance entry would pin the rule.

## 4. The e2e fixture realism

Fact check on the brief: the end-to-end job test (`tests/lib/report/e2e/fkey-job.test.ts`) runs on **3 Helius transactions** (`fixtures/helius/fkey-pumpfun-full.json`: `3YwqVRnE` buy, `5imGWXqu` sell, `KQFPxy6B` failed) with **2** Parsed Events entries, not 16. The "16" is `fixtures/coingecko/wallet-trades-Hq48-30d.json`: 16 CoinGecko wallet-trade rows, all on 2026-11-30 (`docs/specs/pricing-and-pnl.md` section 8.1), used by ledger, totals, bots and sampler tests, not by the job e2e. A third set, `fixtures/events/fkey-art-ubercat-swaps.json` (5 normalized swaps, untracked), feeds `swap-references.test.ts` (2 tests).

Coverage against the requested categories (union of all fixtures, then what the job e2e sees):

| Category | Fixture | Where it is tested | In the job e2e? |
|---|---|---|---|
| pump.fun bonding-curve swap | `fkey-pumpfun-full.json` (buy, sell) + parsed events `pump_fun` | `normalize.test.ts`, e2e | yes |
| pump AMM (`pump_fun_amm`/pumpswap) | `hq48-pumpswap-full.json` (8 tx) + parsed events | `normalize.test.ts`, `signed-labels.test.ts`, `helius.test.ts` | no |
| Jupiter multi-hop | `gxdc-jupiter-4hop-full.json` (circular 4-hop) + parsed events; CoinGecko-side `multi-hop-swap-rows.json` | `normalize.test.ts`, `totals.test.ts` | no |
| transfer in | `hq48-balancechanged-airdrops-full.json` (8 tx, third-party receipts) | `normalize.test.ts`, `signed-labels.test.ts` | no |
| transfer out | no dedicated fixture; `transfer_out` events built inline | `ledger.test.ts`, `pnl-adapter.test.ts`, `normalize.test.ts` | no |
| dust | thresholds in `lib/events/types.ts:12-14` (1 lamport and 890,880 lamports receipts); inline cases | `normalize.test.ts`, `ledger.test.ts` R6, `assemble.test.ts` | no |
| failed transaction | `gxdc-failed-swap-full.json` (2 tx), `KQFPxy6B` | `normalize.test.ts`, e2e (fees) | partly |
| dead token | `ohlcv-day-dead-HOMELESS/Art/UBERCAT.json` | `graveyard.test.ts`, `price-series.test.ts`, `swap-references.test.ts` | no: the e2e `fakeCoinGecko` never produces one |
| token with no OHLCV | per-mint 404 via inline verdict function | `price-errors.test.ts` (D-016) | separate e2e file, transfer events only, no swaps |
| missing parser attribution | `3uu6xd5J` has no parsed-events entry on purpose | `signed-labels.test.ts` | no |

Verdict: every category has some fixture and some unit test, but the **single job that runs all stages end to end sees only pump.fun, one buy, one sell, one failed tx, with a uniform synthetic market**. The categories that the product's punchlines depend on (graveyard, counterfactual "sold before a 10x", Jupiter hops, airdrops) reach the report only through unit tests that hand-build their inputs. Nothing asserts that normalize output for the AMM, Jupiter and airdrop fixtures flows through pricing, metrics and render into a valid report. Assemble a second e2e wallet by concatenating the Hq48 pumpswap, GxDC Jupiter and Hq48 airdrop fixtures (all already `getTransactionsForAddress` shaped) and give the fake CoinGecko per-mint behaviour.

Fixtures versus probe docs: the CoinGecko and Helius fixtures are captured responses with README provenance tables (`fixtures/README.md`, `fixtures/helius/README.md`); the shape facts in `CLAUDE.md` (cursor in `meta.next_cursor`, 400 on over-30-day window, empty window 200 with `data: []`) match the fixture bodies by name but four of those fixtures are unused (R1). The e2e fakes are the divergence: `/ohlcv/day` ignores `before_timestamp` and `include_inactive_source`, `/token_price` never returns `null` for a dead token, `/info` omits `launchpad_details`, all contradicting `CLAUDE.md` "Data layer facts". `docs/research/coingecko-probe-2-2026-12-01.md` records `include_inactive_source=true` as required for dead tokens (404 otherwise); `fkey-job.test.ts:fakeCoinGecko` would serve the dead token without it, so removing that param from `lib/clients/coingecko.ts` would not turn the e2e red. The unit test `tests/lib/clients/coingecko.test.ts:68` does pin it, which is the only guard.

## 5. Top 10 for a worker in an hour

Each is one test, small, with the exact name and assertion.

1. **`createLiveApi` URL and header contract** (R1, 25 min). New `tests/lib/report/percentile/api-live.test.ts`: `walletTrades requests from, to, per_page=300, cursor encoded, x-cg-pro-api-key header`; asserts pathname, query keys, header. Uses `wallet-trades-bot-page1-trimmed.json`.
2. **Empty window and 400 window on the live API** (R1, 10 min). Same file: `an empty window returns no rows and a null cursor` (`wallet-trades-empty.json`); `a 400 window rejects without the key in the message` (`wallet-trades-error-400-window.json`). Uses two orphan fixtures.
3. **Lease expiry reruns the stage** (R4, 10 min). In `tests/lib/report/job.test.ts`: `a lock whose lease expired is claimed by the next step`. Memory cache with injected `now`; set `lock:job:{id}` with TTL 65, advance the clock 66 s, `stepJob` runs the stage once and the job advances.
4. **Error job is returned unchanged** (R4, 5 min). `job.test.ts`: `a failed job is returned unchanged by further steps and spends nothing`; run price to error, step again, stage run count stays 1, state equal.
5. **Helius RPC failure fails the stage, caches nothing** (R3, 15 min). `tests/lib/report/stages/helius-fetch.test.ts` or the e2e: `a JSON-RPC error inside HTTP 200 on a month fails the stage and does not cache the month`; use `fixtures/helius/rpc-error-limit-1001.json` as the body. Second case: HTTP 503 after retries gives `STAGE_FAILED`, month not cached.
6. **SOL/USD outage fails the price stage** (R3, 15 min). `tests/lib/report/e2e/price-errors.test.ts`: `a 429 on market_chart/range fails the job and caches no report` (route verdict on the `market_chart` path).
7. **Fix the midnight race** (R6, 5 min). `tests/app/api/routes.test.ts:97`: replace `new Date()` with a faked `Date` (`vi.useFakeTimers({ toFake: ["Date"] }); vi.setSystemTime(...)`) and restore in `afterEach`; add `afterEach(() => vi.unstubAllEnvs())` style cleanup for the `process.env` writes.
8. **Make the e2e fake CoinGecko honest** (R2, 30 min). In `fkey-job.test.ts` `fakeCoinGecko`: return a 404 for `/ohlcv/day` when `include_inactive_source` is absent for the dead mint; return `null` in `token_prices` for that mint; honour `before_timestamp` (return the second page). Add `a dead token appears in the graveyard and is not priced as live` asserting the report has one graveyard entry and `coverage.tokensFailed` or the dead flag.
9. **Pin the e2e numbers** (R7, 10 min). `fkey-job.test.ts:109-119`: replace the `>= 1`, `> 0` assertions with the exact `tradeCount` (2), `coverage.tokensRequested`, and the first punchline key for the buy/sell pair.
10. **Spec IDs gate** (R8, 20 min). Rename `it` titles to carry `T-G##`, `T-T##`, `T-P##`, `R#` (start with the graveyard and totals files), and add `tests/docs/spec-ids.test.ts`: every ID listed in `docs/specs/*.md` section 7/9 appears in at least one `it(` title or is in an explicit `NOT_YET` list that fails when it is stale. Also add T-G15 (`candle close matches token_price within 5%`, `ohlcv-day-WIF-page1.json` vs `token-price-multi.json`) while there.

Next after these: a second job e2e over the Hq48 pumpswap + GxDC Jupiter + Hq48 airdrop fixtures (R2 and section 4), a route-to-real-pipeline test (R5), and a "every slide that shows data carries the attribution" test (R8).

## 6. Not verified

- Typecheck, lint and the build were not run.
- Coverage percentages were not measured (no coverage provider run); "no test" lists come from a name-reference scan, so a function reached only through another export shows as indirect.
- The tree was being edited concurrently (`pipeline.ts`, `price-series.ts` and their tests were modified at run time); a count of 640 may drift.
