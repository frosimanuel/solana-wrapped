# Breaker tripped: the three baked wallets still work, any other wallet gets the honest limit state

Run on 2026-12-03 around 15:10 UTC by lane 26 `finish-map-closeout`, locally, with no possible spend. Closes the gap in
`docs/plans/2026-12-02-finish-map.md` (Definition of done, baked demo reports): "covered by code only".

## Setup
- Export: `git archive` of `b5b5f72` (taken Dec 2). Code under `app/ lib/ components/ fixtures/` is identical at `00b8ff5`
  (`git diff --stat b5b5f72 HEAD -- app lib components fixtures` is empty), so the result holds for HEAD.
- No `.env`, no Upstash variables (cache falls back to the file adapter inside the export). Env was `env -i`: dummy
  `COINGECKO_API_KEY` and `HELIUS_API_KEY` (so `MISSING_KEY` cannot mask the breaker), `DAILY_COINGECKO_CALL_BUDGET=0`,
  `DAILY_HELIUS_CALL_BUDGET=0`, `JUDGING_WEEK_RESERVE=0`, `DEMO_WALLETS` set to the three baked addresses.
- Why 0 trips it: `readCount` in `lib/report/constants.ts` treats only unset, blank or negative/non-numeric as "unset"; 0 is
  usable. `getBreakerState` in `lib/api/breaker.ts` trips when `used >= limit` or `heliusUsed >= heliusLimit`, so
  `0 >= 0` is true from the first call. `limit = max(0, budget - reserve)`, so the result does not depend on the date
  (re-checked Dec 3, after the UTC day rolled; the counters are keyed by day and always start at 0).
- No outbound call can leave, from the code: `POST /api/report/start` serves a baked wallet before any provider code
  (`app/api/report/start/route.ts`); for any other address `startJob` throws `BUDGET_EXHAUSTED` before a job exists
  (`lib/report/job.ts:146`), and `/step` needs a job and rechecks the breaker (`job.ts:285`). Provider fetches exist only in
  `lib/clients/coingecko.ts` and `lib/clients/helius.ts`, called from stages. As a second layer, the server ran with a
  preload (`NODE_OPTIONS --require`, scratchpad `guard.cjs`) that logs and rejects any `fetch`, `http` or `https` call to a
  host matching coingecko, geckoterminal or helius. Log after all requests: zero hits (only "guard loaded" lines).
- Build: `next build` under `lockf -k /tmp/orca-heavy.lock`, exit 0 (Turbopack). `next start -p 3961`. Turbopack refuses a
  `node_modules` symlink outside the project root, so the export used an APFS clone (`cp -Rc`) of the repo's
  `node_modules`. A first attempt with `--webpack` built but rendered unstyled: Tailwind here runs through
  `@tailwindcss/turbopack`. That is a harness artifact (production builds with Turbopack), not a product bug; the screenshot
  below is from the Turbopack build.

## What came back
| Request | Status | Body or visible text |
|---|---|---|
| `GET /api/report/<5FZf...>` (mihao) | 200 | `status: done`, `cached: true`, report keys address, year, generatedAt, sections, extras, metrics, punchlines, bestMoment, coverage |
| `GET /api/report/<FKey...>` | 200 | same shape |
| `GET /api/report/<28K7...>` | 200 | same shape |
| `POST /api/report/start` for each of the three | 202 | `{"jobId": ...}` (baked job id) |
| `GET /w/<each of the three>` (CDP, 375x812) | 200 | slide 1 renders: "YOUR SOLANA YEAR, WRAPPED", "The part of mihao you sold on November 10 was 5 days before a 12x...", "14 trades, 6 tokens, and 3 of them didn't make it.", "35 trades, 12 tokens, and 5 of them didn't make it.", "Powered by" CoinGecko lockup |
| `POST /api/report/start` for `9xQeWvG816bUx9EPjHmaEdnMfzbeJvjGfUhvPz7UZ1Qa` (valid, not baked) | 429 | `{"error":{"code":"BUDGET_EXHAUSTED","message":"We have hit today's data limit for new wallets. Saved reports and the demo wallets still work. Try again tomorrow."}}` |
| `GET /api/report/9xQe...` (same address) | 404 | `JOB_NOT_FOUND` (no fake report) |
| `GET /w/9xQe...` | 200 | "YOUR SOLANA YEAR, WRAPPED", the address, "We hit today's data limit", "New wallets are paused until tomorrow so we stay inside our data plan. Saved reports and the example wallet still work.", button "TRY AN EXAMPLE WALLET", "Powered by" CoinGecko lockup |

Screenshot (375x812, CDP device emulation, viewed): scratchpad `limit-375.png`. Headline, sentence, one button, footer
lockup; nothing cut off; the long address wraps to two lines.

## What it proves
Locally, with both daily budgets at zero and valid-looking keys, the three baked wallets still return full reports and
render, and a valid non-baked address gets a typed 429 and a plain limit page with a way forward (the example wallet),
not a 500 and not a fabricated report. No provider call was attempted.

## What it does not prove
- Production behaviour with Upstash counters and the real budgets (not exercised: no spend, no job on production). The
  production breaker is the same code reading shared counters.
- The mid-job path (breaker tripping between steps, `job.ts:285`) was not exercised here; it needs a running job, which
  needs a provider call.
- Fresh-cache first read of a baked wallet took 1.8 s locally (file cache write), then about 20 ms.
- A stricter variant (keys unset) returns `MISSING_KEY` first by design (D-035); that is a different state.

## Cleanup
Server pid 81511 and the headless Chrome were stopped by pid; the export's `.next`, `node_modules` and `data/cache` and the
Chrome profile were deleted.
