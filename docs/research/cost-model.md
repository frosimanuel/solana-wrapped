# Cost model: calls, daily capacity and alert thresholds

Status: 2026-12-02. Purpose: let the owner set spend caps and dashboard alerts, and let the README state a wallets-per-day figure. Every number is copied from a file named beside it. "Projection" marks arithmetic on those numbers, not a measurement. Every threshold is a recommendation for the owner. No response carries a credit header, so "calls" are counted by the app and credit cost per call is unconfirmed (`CLAUDE.md` data layer facts; `docs/research/why-both.md` §3).

## 1. Calls per wallet

| Wallet | Transactions | Tokens priced | CoinGecko calls | Helius calls | Source |
|---|---:|---:|---:|---:|---|
| `FKey...` | 36 | 6 | 17 | 16 | `fixtures/report/FKeyMdbp...meta.json`, `docs/research/why-both.md` §3, §4 |
| `28K7...` | 87 | 12 | 32 (31 after the dead-token fix) | 17 | `fixtures/report/28K7...meta.json`, `docs/research/why-both.md` §3, §4 |

Rough estimate from these two points only (a two-point line, not a fit with error bars):
- CoinGecko: about 2 + 2.5 x (priced tokens). The code explains the slope: 2 to 3 day-candle pages per token, up to 60 priced tokens (`MAX_PRICED_MINTS`), at most 12 symbol lookups, 1 SOL/USD call (`docs/research/why-both.md` §3). The code's upper bound is 1 + 1 + 180 + 12.
- Helius: about 16 to 17 flat for wallets under about 100 transactions. The two wallets differ by 1 call for 51 more transactions. Inference: 1 account check, 12 monthly history windows, then a few Parsed Events calls (`docs/research/why-both.md` §4). Busy wallets cost more (`HISTORY_TX_CAP` 5,000, 1,000 per page).

| Cache state | CoinGecko | Helius |
|---|---|---|
| Cold (first wallet of the day) | 17 to 32 (measured) | 16 to 17 (measured) |
| Same wallet again | 0 for 7 days: the report is stored (`REPORT_TTL_SECONDS`, `lib/report/constants.ts`) | 0, same reason |
| Different wallet, same tokens | Not measured. Shared: SOL/USD range, token day-candles (key `cg:ohlcv:day:<mint>:before:<ts>` never expires in practice, newest page keyed by UTC day), symbol info (`lib/clients/coingecko.ts`). Not shared: tokens the new wallet alone traded | Not shared across wallets. Past full calendar months are cached per wallet (`lib/report/stages/helius-fetch.ts`) |

Conclusion: Helius is a flat cost per new wallet; CoinGecko drops only as wallets overlap in tokens, and that drop is unmeasured.

## 2. Daily capacity under the current budgets

Budgets: `dailyCoingeckoCallBudget` 5,000, `dailyHeliusCallBudget` 2,000, `judgingWeekReserve` 1,000 (`lib/report/constants.ts`, confirmed). Per-IP limits: 10 starts and 120 steps per hour. The breaker trips when either budget is used; until 2026-12-15 00:00 UTC CoinGecko trips at 5,000 - 1,000 = 4,000 (`lib/api/breaker.ts`).

| Window | CoinGecko limit | New wallets by CoinGecko (projection) | New wallets by Helius (projection, 2,000 / 17 to 16) | Binding |
|---|---:|---|---|---|
| Dec 1 to 14 | 4,000 | 125 (at 32) to 235 (at 17) | 117 to 125 | Helius, or CoinGecko for 12-token wallets |
| Dec 15 to 31 | 5,000 | 156 to 294 | 117 to 125 | Helius |

- Cold: about 117 to 125 new wallets a day (projection).
- Warm: Helius does not warm across wallets, so the cap stays about 117 to 125 new wallets a day. Warm CoinGecko only moves the CoinGecko column up. Repeat visits to a stored report and the demo wallets cost nothing, so total page views can be far higher.
- At the cap: starting a job, and every later step, rechecks the breaker and fails with `BUDGET_EXHAUSTED`, HTTP 429: "We have hit today's data limit for new wallets. Saved reports and the demo wallets still work. Try again tomorrow." (`lib/api/errors.ts`, `lib/report/job.ts`). The counter resets with the UTC day key. Calls are recorded after each step, so a burst of in-flight jobs can overshoot by their remaining calls.

## 3. The percentile sample

| Kept wallets | Calls (projection) | Hours at 3 req/s | Source |
|---:|---:|---:|---|
| 300 | 6,265 (max-case 9,651) | 0.58 | `docs/research/sampler-measurements.md` Projection |
| 1,000 | 20,858 (max-case 32,143) | 1.93 | same |

Basis: 13.9 calls per kept wallet measured on 11 kept wallets, 342 live calls spent. The sampler spends CoinGecko only, no Helius (D-006).

- `SAMPLE_DAILY_CAP` is the sampler's own ledger, under `data/cache/sampler/`, and counts only the sampler's calls. The app breaker counts only the app's calls. Neither sees the other, so on one key the dashboard shows the sum.
- Example from the measurements doc: `SAMPLE_DAILY_CAP=4000` makes 300 wallets take 2 UTC days and 1,000 wallets about 5.2 days (projection, 20,858 / 4,000).

Conclusion: run the sample before Dec 9, or on a day with the app quiet, or set `SAMPLE_DAILY_CAP` to 5,000 minus the app's expected use.

## 4. Alert thresholds (recommendations for the owner)

The Analyst key is free until Dec 31, 2026. The repo does not hold the plan's daily or monthly credit quota (`docs/research/sampler-measurements.md` asks the owner to read it), so these are set from our own ceilings. If the dashboard shows a lower quota, use that instead.

| # | Dashboard | Recommended alert | Derivation |
|---|---|---|---|
| 1 | CoinGecko, per day | 4,500 calls | 90% of the 5,000 app budget. A sampler day adds its `SAMPLE_DAILY_CAP` on top |
| 2 | CoinGecko, Dec 1 to 31 | 150,000 calls | App ceiling: 14 days x 4,000 + 17 days x 5,000 = 141,000 (projection), plus a 300-wallet sample 6,265 |
| 3 | Helius credits, per day / Dec 1 to 31 | 20,000 per day; 500,000 per month | 2,000 calls x at most 10 credits (`lib/clients/helius.ts`, docs figure) = 20,000. Free plan has 1M credits a month (`docs/research/helius-api.md`) |
| 4 | Upstash Free commands | 250,000 per month | Half of the 500K a month limit (`docs/research/hosting-limits-2026-12-01.md`) |

Helius credits per wallet: both baked reports record 120 (`fixtures/report/*.meta.json`), which is 12 monthly windows x 10. Parsed Events cost is not counted by the app (`lib/clients/helius.ts`). Run L18 (2026-12-02 04:12 UTC, `scripts/measure-stages.ts`, cold cache) counted them: 3 calls on `FKey...`, 4 on `28K7...`, next to 12 `getTransactionsForAddress` and 1 `getAccountInfo` each. Adding the docs price of 10 per request for those 3 to 4 calls gives 150 to 160 credits per wallet (projection), so about 19,000 a day at the 117-wallet cap.

Other free-tier numbers to watch (`docs/research/hosting-limits-2026-12-01.md`, `docs/research/deploy.md`): Vercel Hobby 1,000,000 function invocations a month, 4 CPU-hours active CPU, 360 GB-hours memory, 100 GB transfer; Upstash 250 MB data and 10 GB bandwidth. A wallet takes 1 start plus 6 steps plus polling (`docs/research/deploy.md`); the total is not measured. Hobby commercial-use terms are unconfirmed.

## 5. Open measurements

| Not measured | Command that measures it |
|---|---|
| ~~CoinGecko calls per stage~~ Measured by Run L18 (2026-12-02 04:12 UTC, `SMOKE_LIVE=1 MEASURE_OUT_DIR=<dir> pnpm tsx --conditions=react-server scripts/measure-stages.ts <wallet>`): `FKey...` 17 = SOL/USD 1 + current prices 1 + `ohlcv/day` 12 + `info` 3; `28K7...` 32 = 1 + 1 + 24 + 6. Helius: 1 + 12 + 3 (`FKey...`), 1 + 12 + 4 (`28K7...`). Day-candle history is 34 of 49 CoinGecko calls, 69.4% (`docs/research/why-both.md` §5, request 1). New wallets now get `byStage` in the bake meta | Rerun the same command for any wallet |
| Cache-hit second run, and a second wallet sharing tokens | Run `pnpm smoke` twice against the same file-cache dir (`data/cache/`), then once with a different wallet; compare `calls.coingecko` in each output |
| CoinGecko credits per call | Read the dashboard delta for the 100-call slice (`docs/research/sampler-measurements.md`, "Dashboard-read instructions") |
| Helius credits per call, incl. Parsed Events | Read the Helius dashboard usage before and after one `pnpm smoke` run of `28K7...`; compare with 120 recorded |
| Plan quotas (CoinGecko daily and monthly) | Owner reads the CoinGecko dashboard, plan page |
| Vercel invocations and Upstash commands per wallet | Read both dashboards before and after `pnpm smoke:prod` (`docs/research/deploy.md`) |

## 6. Wave C fetch wiring and the five-fixture bake (D2, projection until the bake runs)

New CoinGecko calls, all through the budget-counting wrapper and the cache (`lib/clients/coingecko.ts`, `lib/report/stages/market-extras.ts`), keyed by token or wallet plus UTC day (`cg:top_traders:<mint>:<limit>:<day>`, `cg:wallet_balances:<addr>:<day>`, `cg:wallet_pnl:<addr>:<day>`). No Helius change.

| Beat | Call | Per wallet | When | Why it earns the credit |
|---|---|---|---|---|
| Token facts (categories, holder count, graduation date) | none new | 0 | rides on the `tokens/{mint}/info` response the symbol lookup already makes (capped at 12) | free |
| C1 top traders | `onchain/networks/solana/tokens/{mint}/top_traders?traders=50&sort=realized_pnl_usd_desc` | 1 | only with a realized win, for that one token | the peer comparison no on-chain parse gives |
| C2 balances | `onchain/wallets/{addr}/balances?networks=solana` | 1 | only a holder candidate (unrealized share 0.5 or more, no win) or a thin wallet (under 10 trades) | HELD and the holder shape need current holdings |
| C3 wallet PnL | `onchain/wallets/{addr}/pnl?networks=solana` | 1 on each of 3 scout wallets, once | `scripts/scout-pnl.ts`, not in the product | picks the holder fixture |

A wallet with no win and no holder signal costs 0 extra calls (`tests/lib/report/stages/market-extras.test.ts`).

Planned bake, cold, memory cache (projection: the measured 17, 32 and 133 from section 5 plus at most 1 for C1):

| Wallet | Estimate | Cap (1.25x) | Measured (bake of 2026-12-04, `calls.coingecko`) |
|---|---|---|---|
| thin `HfzG...` | 20 | 25 | 6 |
| holder (after the C3 scout) | 40 | 50 | not baked (no scouted wallet reached 0.5; synthetic fixture only) |
| FKey | 18, re-estimated 20 before the run | 23, re-set 25 | 25 |
| 28K7 | 33 | 41 | 34 |
| 5FZf | 134 | 168 | 136 |
| C3 scout, 3 wallets | 3 | n/a | 3 |
| Total | 248 | 300 run ceiling | 204 |

The ceiling check: 248 against 300 leaves 52 calls of headroom; the sum of the caps (307) is above 300, so the running `--max-total 300` is what stops a run, not the per-wallet caps. A wallet over its cap aborts alone and keeps its old fixture. 

Measured (bake of 2026-12-04, ledger = `fixtures/report/<address>.meta.json` `calls.coingecko`, memory cache, no retries needed): thin 6, FKey 25, 28K7 34, 5FZf 136, plus the C3 scout 3. Bake total 201, with the scout 204, against the 300 ceiling. Projections were thin 20 (the wallet has 1 token: 6 calls), FKey 18 (the wallet traded more since Dec 2: 10 tokens, 20 day-candle calls instead of 12, so its estimate is now 20 and its cap 25), 28K7 33 (34, includes 1 C1), 5FZf 134 (136, includes 1 C1). C2 balances ran once, on the thin wallet. C1 ran on 28K7 and 5FZf (1 call each, both have a realized win and `peerBest`); FKey has no win, so no C1 and no C2 (not thin, not a holder). No wallet needed more than the info lookups beyond that. The `--max-total` and per-wallet caps count attempts at the fetch seam: FKey logged 23 attempts there against 25 in the budget wrapper, so the cap is not a perfect mirror of the ledger (open item).

Re-bake (2026-12-04 17:52 UTC, lane SY, `SMOKE_LIVE=1 pnpm demo:bake --max-total 240 --promote`, caps HfzG 8, FKey 32, 28K7 43, 5FZf 170, no scout): ledger `calls.coingecko` HfzG 6, FKey 25, 28K7 34, 5FZf 136, total 201 of 240 (the first run of the day's second bake refused without `SMOKE_LIVE=1`, 0 calls). Why: the 17:35 bake left FKey with 5 of 6 symbols as short mints. Its cap was 23 and the 22 price-stage calls plus one info lookup spent it; the other two symbol lookups threw the cap error, which the metrics stage swallowed (the ledger showed 25 against 23 attempts at the fetch seam for that reason). A spent cap now aborts the wallet (`CapReachedError`, `tests/lib/report/stages/metrics-cap.test.ts`). FKey now has 3 of 6 truncated symbols, 28K7 2, HfzG 1, 5FZf 16: the rest are mints the symbol lookups never cover (Wave C extras such as `topTokens`, `lastSwap`, and counterfactual rows past the fifth), not a cap effect.

Scout (C3, `scripts/scout-pnl.ts`, 3 calls): `HfzG...` unrealized share 0.27, `44S7...` 0.30, `G5L1...` 0.07. None reaches 0.5, so there is no holder fixture; the holder shape stays covered by the synthetic fixture only.
