# Spec: token graveyard, activity totals, percentile

Status: draft for implementation, 2026-12-01. Implements `lib/metrics/{graveyard,totals,percentile}.ts` and `scripts/sample/`.
Sources: `docs/plans/2026-12-01-mvp-plan.md` §3 stages 4-5 and §4, `docs/DECISIONS.md` D-005/D-006,
`docs/research/coingecko-probe-2026-12-01.md` (dead-token check), `fixtures/coingecko/`. VISION wins on conflict.
Everything is a pure function over inputs; no network in `lib/metrics`. All dates are UTC. `asOf` is the report's
"as of" UTC date (request day). The report window is `2026-01-01T00:00:00Z` through `asOf` end of day.

## 0. Named constants (one file, `lib/metrics/constants.ts`; shown in every provenance drawer)

| Name | Value | Note |
|---|---|---|
| `DEATH_VOLUME_USD` | 100 | day candle volume floor; tuned on day 6 against 5-10 real wallets |
| `DEATH_SILENCE_DAYS` | 30 | dead if last qualifying candle is >= 30 days before `asOf`; also the zombie gap |
| `GRAVEYARD_TOKEN_CAP` | 25 | plan §3: only the top 25 tokens by traded USD are priced and judged |
| `OWN_SHARE_FLAG` | 0.5 | card flag when the user's USD on the death day is >= 50% of that candle's volume |
| `NON_TOKEN_MINTS` | wSOL `So111...112`, USDC `EPjFWd...`, USDT `Es9vMF...` | never counted as tokens touched |
| `ACTIVE_MIN_TRADES` | 10 | sample wallets need >= 10 distinct tx in the window to be "active" |
| `BOT_ROWS_WINDOW_HOURS` | 24 | rule B1 |
| `BOT_UNIQUE_TOKENS_PER_DAY` | 40 | rule B2 |
| `BOT_ROUNDTRIP_SECONDS` / `_SHARE` / `_MIN_BUYS` | 60 / 0.30 / 10 | rule B3 |
| `SAMPLE_CALL_CAP` | 25 | CoinGecko calls per sampled wallet |
| `SAMPLE_RPS` | 3 | sustained request rate (probe: no 429 at ~3 req/s) |

## 1. Token graveyard (`graveyard.ts`)

### 1.1 Inputs
- `tokens: TokenTouch[]`: from the Helius-built event list (D-006), one per mint touched by a swap in the window, excluding `NON_TOKEN_MINTS`.
  `{ mint, symbol, firstInteraction: Date, lastInteraction: Date, usdTraded: number, timeline: { at: Date; positionAfter: number }[] }`.
  `timeline` is every position change, ascending, so `positionOn(d)` = `positionAfter` of the last entry with `at <= end of day d`, else the opening position
  (0 unless the plan §4 "opening balance" rule supplied one). Dust: position <= 1e-9 tokens counts as 0.
- `candles: Record<mint, Candle[]>`: day candles `[unix_ts, o, h, l, c, volume]`; `ts` is 00:00 UTC. Series is sparse (missing days are not zero), may be empty, and may be
  newest-first (sort ascending first).
- `asOf: Date`, `launchpad?: { completedAt?: Date }` per mint (from token info).
- Scope: only the top `GRAVEYARD_TOKEN_CAP` tokens by `usdTraded` get a status; the rest are `unpriced` and excluded from every graveyard count.

### 1.2 Death rule
1. `qualifying` = candles with `volume >= DEATH_VOLUME_USD`. Not `reserve_in_usd`, not `last_trade_timestamp` (probe: CLpXXH `last_trade_timestamp` 2026-01-28 vs candles to 2026-12-01).
2. If `candles` is empty: status `unknown`. If candles exist but `qualifying` is empty: status `dust` (plan degraded table; label "never traded above $100 a day", no date).
3. `lastQualifying` = max `ts` of `qualifying`; `daysSilent = days(asOf) - days(lastQualifying)` in whole UTC days.
4. `daysSilent >= DEATH_SILENCE_DAYS` -> `dead`, `deathDate = lastQualifying`, `daysDead = daysSilent`. Else `alive`.
5. `zombie`: status is `alive` AND some pair of consecutive qualifying candles has a gap >= `DEATH_SILENCE_DAYS` whose later candle (`revivedOn`) is on or after `firstInteraction`.
   Report `diedOn` = the earlier candle of the latest such gap, `revivedOn`, `silentDays`. A zombie is not in the graveyard but is listed on the card list as "came back".
6. Status enum: `alive | dead | zombie | dust | unknown | unpriced`. (The brief listed four; `dust` and `unpriced` come from plan §3-4 and are kept. See contradictions in the report.)
7. A dead token that previously died and revived keeps `previousDeaths: { diedOn, revivedOn }[]` (every earlier gap >= 30 days). Its card uses the latest death only.
8. The candle on `asOf` is a partial UTC day; it counts as a day (a qualifying candle on `asOf` makes the token alive).
9. Units: the sixth candle element is `volume` in USD. The fixture has no field name (array positions only); the probe (line 68) infers USD from price matching, and the pool quote is SOL
   (`meta.quote`). Implementation must (a) request the USD form explicitly if the endpoint has a currency parameter (check the `coingecko` skill, unverified here) and
   (b) add a contract test (T-G15) that a priced mint's candle `close` equals `token_price` within 5%. Until (b) passes, the SOL-denomination risk in plan §10 is open. Volume is never converted.

### 1.3 Held, escaped, bag
For a dead token (death date `D`):
- `heldAtDeath = positionOn(D) > 0`.
- If held: `outcome = "bag-held"`; `bagTokens = positionOn(D)`; `bagUsd = bagTokens * close` of the last candle with `ts <= D` and `close` defined (the death-day candle; "last priced day"). `bagUsdAtLastPrice` is labelled that way, never "worth now".
  If the token has no price (`unpriced`), `bagUsd = null`.
- If not held: `outcome = "escaped"`; `exitDate` = the latest `at` where `positionAfter` fell to 0 and stayed 0 through `D`; `daysBeforeDeath = days(D) - days(exitDate)` (>= 0). Position 0 at the first interaction and never held: not a card (never held).
- Held at `asOf` but token is dead: same as bag-held; `positionNow` is shown alongside.

### 1.4 Card fields (per dead token), each with its provenance
`mint`, `symbol`, `status`, `deathDate`, `daysDead`, `outcome`, `bagTokens`, `bagUsd`, `exitDate`, `daysBeforeDeath`, `firstInteraction`, `lastInteraction`, `usdTraded`,
`deathDayVolumeUsd`, `deathDayIsYours: boolean`, `diedOnGraduationDay: boolean`, `previousDeaths`, `provenance`.
Provenance string: `"Death date: last day with at least $100 trading volume in CoinGecko daily candles (onchain/networks/solana/tokens/{mint}/ohlcv/day), dead after 30 quiet days, as of {asOf}. Position: your wallet transactions via Helius."`

### 1.5 Ordering (graveyard slide)
1. `bag-held` before `escaped`.
2. Within bag-held: `bagUsd` descending, `null` last, ties by `daysDead` descending, then `mint` ascending.
3. Within escaped: `usdTraded` descending, ties by `mint`.
4. Show the first 5 cards; the rest become "+N more". Zero dead tokens: slide is hidden (never "0 dead" confetti); zombies and dust tokens do not count as dead.

### 1.6 Edge cases
- Died twice: latest death wins, `previousDeaths` has the first (T-G09).
- Volume only on graduation day: if the single qualifying candle ts equals `launchpad.completedAt` (UTC day) and it is >= 30 days old: `dead`, `diedOnGraduationDay = true`, copy "lived one day". Do not infer a pre-graduation life: no candles exist before `completedAt` and a never-graduated token has none at all (-> `unknown`).
- Graduated pump.fun token, user bought on the bonding curve before the first candle: `firstInteraction < first candle`; death logic unchanged, `outcome` uses the Helius position, card label "bought before it listed".
- Candles quoted against SOL: volume is the sixth element in USD regardless of quote (1.2.9). Never multiply by SOL price.
- The user's own trade is the last volume: if `usdOn(D) / deathDayVolumeUsd >= OWN_SHARE_FLAG` then `deathDayIsYours = true`, the date is unchanged, and the card says "Your sale may be the last real trade". We cannot isolate our own volume from the candle.
- `asOf` earlier than every candle, or `ts` after `asOf`: ignore candles after `asOf`.

## 2. Worked example: HOMELESS (`fixtures/coingecko/ohlcv-day-dead-HOMELESS.json`)
Mint `BNs4XQRzJcMC1pqhKKjfsJrmFXHXoWhaGo2D1DJGpump`. Run with `python3 -I` over `data.attributes.ohlcv_list` (108 candles, 2025-09-14 to 2026-11-24). `asOf = 2026-12-01`.

Final candles (newest first, volume USD): 2026-11-24 0.0202; 2026-09-14 1.6686; 2026-09-13 0.0256; 2026-07-21 0.1069; 2026-07-08 0.2092; 2026-06-30 0.5973; 2026-06-15 0.3409.

| Threshold | Qualifying candles | Last qualifying candle | Volume that day | Days silent at 2026-12-01 | Status |
|---|---|---|---|---|---|
| any volume > 0 | 108 | 2026-11-24 | 0.0202 | 7 | alive |
| $1 | 84 | 2026-09-14 | 1.6686 | 78 | dead |
| $10 | 68 | 2026-02-13 | 10.79 | 291 | dead |
| **$100 (default)** | 59 | **2026-01-17** | 191.61 | **318** | **dead** |
| $1,000 | 29 | 2025-11-04 | 1900.28 | 392 | dead |

Test expectations (T-G01): at $100 `deathDate = 2026-01-17`, `daysDead = 318`, `status = dead`, `lastQualifying volume = 191.61 (+-0.01)`.
Sensitivity: the date moves by 8+ months across $1 to $1,000, so the constant is a product decision and must be visible. A zero-ish floor reproduces the probe's problem (alive on dust).
Zombie probe (T-G05): consecutive qualifying candles at $100 are 2025-11-19 ($530.9) then 2026-01-17 ($191.6), a 59-day gap. With `asOf = 2026-02-10` (24 days silent) and
`firstInteraction = 2025-12-01`: status `zombie`, `diedOn = 2025-11-19`, `revivedOn = 2026-01-17`, `silentDays = 59`. With `asOf = 2026-12-01` the same gap becomes `previousDeaths[0]` of a dead token.

## 3. Totals (`totals.ts`)
Input: swap events from Helius (`kind = swap`, one per transaction, plan §3 stage 2), airdrop events, fee records, SOL/USD and token day candles. Failed transactions are not swaps. Window: 2026-01-01..`asOf`.
Zero swaps: every swap-derived total is `null` (never 0) and the slides do not render (section 6).

| Total | Formula | Edge rules | Provenance string |
|---|---|---|---|
| `tradesCount` | number of swap events (one per tx signature; multi-hop = 1) | transfers, LP adds, failed tx excluded | "Swaps found in your wallet's 2026 transactions (Helius), one per transaction." |
| `distinctTokens` | distinct mints on either leg of any swap, minus `NON_TOKEN_MINTS` | airdropped-but-never-swapped mints not counted | "Different tokens you swapped, SOL/USDC/USDT not counted." |
| `volumeUsd` | sum over swaps of `swapUsd` (below) | unpriceable swaps excluded and reported as `notCounted: {count, ...}`, never added as 0 | "Sum of the USD value of each swap, priced from CoinGecko daily candles ({n} swaps not priced)." |
| `busiestDay` | UTC date with most swaps; value = count | tie -> earliest date | "UTC calendar day with the most swaps." |
| `busiestHour` | UTC hour of day 0-23 with most swaps summed over the year | tie -> earliest hour; always say "UTC" | "Hour of day (UTC) in which you swapped most often." |
| `longestStreak` | longest run of consecutive UTC days each with >= 1 swap; `{days, from, to}` | ties -> earliest run; one trade day = 1 | "Most days in a row (UTC) with at least one swap." |
| `longestBreak` | longest run of consecutive UTC days with 0 swaps strictly between the first and last swap day; `{days, from, to}` | no gap -> 0; one swap day -> 0; ties -> earliest | "Longest quiet stretch between your first and last swap." |
| `firstTrade`, `lastTrade` | swap with min/max `blockTime`; ties by signature ascending | one swap -> both same | "Earliest/latest swap in 2026 (UTC)." |
| `feesSol` | sum of network fee + priority fee lamports for every transaction the wallet paid fees on, failed included, / 1e9 | Jito tips shown separately as `tipsSol` (plan: fees and tips separated); 0 fees on 0 txs = 0 | "SOL paid as network fees (Helius transaction data), tips shown separately." |
| `airdropsCount` | number of airdrop events (tokens received with no outflow from the wallet in that tx, not a swap output) | counted per receiving transaction; spam NFT/cNFT counted only if Helius labels them airdrop | "Tokens that arrived without you swapping for them." |
| `deadTokens` | `{count, percent}` from graveyard: `count` = status `dead`; `percent = round(100 * count / judged)`, `judged` = tokens with status alive, dead, zombie, dust | `judged = 0` -> `null`; zombies count as not dead; `unknown` and `unpriced` are excluded and shown as "N tokens had no price history" | "{count} of {judged} priced tokens you touched have had no day with $100 volume for 30+ days (CoinGecko), top {cap} by traded USD." |

`swapUsd` (one number per swap, never both legs, never summed over hops):
1. If either leg is USDC or USDT: that leg's amount (1 USD each).
2. Else if either leg is SOL/wSOL: SOL amount x SOL/USD day close of the swap's UTC day (SOL day candles, cached).
3. Else (token for token): the sold leg's amount x that token's day close, falling back to the bought leg; if neither has a candle on or before that day, the swap is unpriced.
Day close = the candle of the swap's UTC day, else the last earlier candle (forward-fill for pricing only, never for death).
CoinGecko-side (sampler) equivalent: group rows by `tx_hash`, `tradesCount` = distinct hashes, `swapUsd` = max `volume_in_usd` over the rows of that hash
(`multi-hop-swap-rows.json`: legs 6.86, 6.81, 6.82 are sequential hops of one ~$6.8 swap, so sum would triple it).

## 4. Percentile (`percentile.ts`, sampler in `scripts/sample/`)

### 4.1 Metrics compared and why
`tradesCount`, `distinctTokens`, `volumeUsd`, `deadTokenPercent` (graveyard percent over the same top-25 token cap). All four are defined identically on both sides (sample: CoinGecko wallet trades; user: computed from the same
CoinGecko trade view per plan §4.3, or if that costs too many calls, from Helius with the difference stated in the drawer).
Realized PnL is NOT compared (this overrides plan §4.3, flagged): the sample view cannot see opening positions, pump.fun bonding-curve rows, or sells of tokens bought before 2026; the 25-call cap truncates
heavy wallets so PnL is biased exactly where it matters; and the user's PnL comes from a different source (Helius) with an opening-balance valuation. A PnL rank would be the number people screenshot and the least defensible one.
The user's PnL still appears on its own slide, unranked.

### 4.2 Definition
For user value `v` and sample `S` (sorted ascending, size `N >= 1`, metric-specific `N`):
`pct(v) = 100 * ( count(x < v) + 0.5 * count(x == v) ) / N` (mid-rank; ties split; result in [0,100]).
Display `moreThan = floor(pct)`; copy: "more than {moreThan}% of the {N} active wallets we sampled on {sampleDate}". `deadTokenPercent` is phrased "buried more tokens than". No "top X%" form (a mid-rank has no clean top-X).
Above every value (`count(x < v) = N`): `pct = 100`, copy "more than every one of the {N} wallets we sampled", never "top 0%". Below every value: `pct = 0`, "fewer than every one of..." only if `count(x == v) = 0`.
`N < 100` for a metric: the percentile for that metric is hidden ("sample too small"). Inputs are validated: `v` finite and >= 0, else throw.

### 4.3 Sample design
- Pools (about 40, source tag stored per pool): 10 top by 24h volume (listing page 1), 10 mid-size (top listing ranks 51-100), 10 trending, 10 from `new_pools` (age under 48 h). Reason: the biggest pools are bot-dominated, mid-size and trending
  pools hold the retail-like wallets, new pools hold snipers who still make human-scale trade counts. Each pool: 3 pages of 300 rows of `pools/{pool}/trades` (newest first). Recency and big-pool bias is stated in the UI.
- Collect `tx_from_address` (exact string, case-sensitive), dedupe globally across pools. Target 3,000 candidates; if short, page 4-6 of pools in listing order, hard cap 400 seed calls. Drop obvious program/relayer addresses on a static list.
- Active: wallet needs >= `ACTIVE_MIN_TRADES` distinct tx hashes in the window after fetching. Else dropped as `inactive`.
- Bot filter (each rule counted separately in the artifact). Runs on the latest-window page 1 (probe page) and re-runs on all fetched rows at the end:
  - B1: 300 rows in the page spanning under `BOT_ROWS_WINDOW_HOURS` (page 1 is newest-first: `rows[0].ts - rows[299].ts < 24h`). The plan rule; probe bot filled 300 in 15 minutes.
  - B2: any UTC day with >= `BOT_UNIQUE_TOKENS_PER_DAY` distinct non-`NON_TOKEN_MINTS` mints.
  - B3: >= 30% of buys (min 10 buys) followed by a sell of the same mint within 60 s.
  - Fixture check: `wallet-trades-bot-page1-trimmed.json` rows span 2026-11-29T23:58 to 11-30T00:00 (two minutes).
- Honest limit: removes obvious bots only. CoinGecko wallet trades miss pump.fun bonding-curve swaps, so the sample undercounts trades and tokens.
- Fetch order per kept wallet (25 calls max), windows are 30 days minus 1 s, anchored back from `asOf`, `W1` newest ... `W12` clipped at 2026-01-01:
  1. Call 1 = `W1` page 1 (also the bot probe; never re-fetched).
  2. Calls 2-12 = page 1 of `W2..W12`, newest to oldest (every window gets depth 1; no month is starved).
  3. Calls 13-25 = follow `next_cursor` one page per turn, round-robin over windows that still have a cursor, starting at the oldest (the probe call already weighted the newest window).
  4. Any window with an unconsumed cursor at the cap sets `truncated = true`. Truncated wallets stay in the sample as lower bounds; the artifact counts them and the drawer says the percentile may overstate the user's rank.
  Dedupe rows by `id` across window edges and pages (plan degraded table).
- `deadTokenPercent` per wallet: top 25 tokens by volume; token status from ONE call `ohlcv/day` page 1 (latest ~183 candles): dead if no qualifying candle in that page, or last qualifying >= 30 days old; cached per mint and shared across wallets.
  Hard cap 8,000 token calls; past it `deadTokenPercent` is dropped from the artifact (`null`), never approximated. Stables and wSOL excluded.

### 4.4 Artifact `data/percentile/2026-12-XX.json` (committed, regenerable from `data/cache/`, zod-validated on load)
```
{ "version": 1, "generatedAt": ISO, "asOf": "YYYY-MM-DD", "window": {"from": "2026-01-01", "to": asOf},
  "scriptGitSha": str, "constants": { ...section 0 values used... },
  "pools": [{ "address": str, "source": "top|mid|trending|new", "pagesFetched": int }],
  "counts": { "seedRows": int, "candidates": int, "probed": int, "droppedBot": {"B1":int,"B2":int,"B3":int},
              "droppedInactive": int, "sampleSize": int, "truncated": int, "tokenCalls": int, "callsByEndpoint": {...} },
  "metrics": { "tradesCount": {"n": int, "sorted": number[], "p": {"5":..,"25":..,"50":..,"75":..,"95":..,"99":..}},
               "distinctTokens": {...}, "volumeUsd": {...}, "deadTokenPercent": {...} | null },
  "sampleSetSha256": hex, "caveats": [str], "method": str }
```
- Wallet addresses are NOT stored (decision; plan §4.5 proposed storing them). Argument: addresses are public, but a committed list plus per-metric rows is a profile of named-by-address people
  (activity, bot-or-not label) published on a hackathon repo. The four arrays are sorted independently, so no row links a wallet to its numbers. Inspectability comes from `sampleSetSha256` (hash of the sorted address list), the pool list, the constants, the script SHA,
  and the cache replay on AWS. The raw address list stays in gitignored `data/cache/`.
- Percentiles at runtime read the sorted arrays directly (N about 1,000 numbers per metric, small).
- Caveat strings (verbatim in `caveats`, rendered in the drawer): (1) "Active wallets only: we sampled wallets that traded recently in large, trending and new pools, so this is not all of Solana." (2) "Counts only trades CoinGecko sees; it misses pump.fun bonding-curve swaps, so the sampled wallets are undercounted." (3) "Obvious bots are removed; some remain." (4) "{truncated} wallets with very heavy activity were read only partially, so their numbers are lower bounds and your rank may be overstated."

### 4.5 UI method drawer (fields from the artifact only)
Sample date (`generatedAt`), `asOf`, N per metric, pool counts by source, candidates -> dropped (per bot rule, inactive) -> kept, truncated count, window, the metric definition and `pct` formula, the caveats, constants, `scriptGitSha`, link to the JSON in the repo, "Data by CoinGecko".

## 5. Sampler call budget (3 req/s, `SAMPLE_RPS`)

| Stage | Calls (max case) | Basis |
|---|---|---|
| Pool listings: top (5 pages), trending 1, new pools 2 | 8 | assumption: 20 pools per page |
| Pool trades: 40 pools x 3 pages | 120 | 300 rows/page; 36,000 rows must yield 3,000 distinct addresses (8.3%): UNMEASURED, `pool-trades-page.json` is 20 trimmed rows |
| Bot probe: 1 per candidate, 3,000 candidates | 3,000 | plan §4.4; survival 1,000/3,000 = 33% is an assumption |
| Kept wallets: 1,000 x (25 cap - 1 reused probe call) | 24,000 | expected about 1,000 x 13 = 13,000 (12 windows minimum, most retail wallets have no cursor) |
| Token death calls (top-25 tokens, shared cache) | 6,000 (cap 8,000) | assumption: about 6,000 distinct mints; measure on the 20-wallet dry run |
| SOL day candles | 2 | |
| Calibration slice before the run (cube reads dashboard delta) | 100 | plan §4.4 |
| **Total, max** | **33,230** (35,230 at token cap) | |
| **Total, expected** | **about 22,300** | probes 3,000 + kept 13,000 + tokens 6,000 + 230 |
| Wall time at 3 req/s | max 11,077 s = 3.1 h; expected 2.1 h | |

Plan §4.4 says 28,000-30,000 calls and under 3 h. The plan double-counts the 1,000 probe pages (3,000 + 25,000 for kept) and omits graveyard token calls: without tokens the max is 27,230 (inside the plan's range, 2.5 h);
with the `deadTokenPercent` metric it is 33,230, about 11% above the plan's top and 3.1 h. If survival is 20% instead of 33%, probes become 5,000 and the max is 35,230. Weighted credits per call are still unknown; the 100-call slice decides.
Dry run first: 20 wallets locally (D-005: AWS only after plan review).

## 6. Edge cases (totals and percentile)
- Zero 2026 activity (no swaps): pipeline stops after stage 2; every slide shows the single "no 2026 activity" screen with the date range; no totals object, no percentile, no share card. Wallet with only transfers/fees: totals show `feesSol`, `airdropsCount`; swap totals `null`; percentile and graveyard skipped.
- One swap: `tradesCount = 1`, streak 1, break 0, first = last, busiest day/hour = that day/hour. Percentile computed if `N` allows; it is below `ACTIVE_MIN_TRADES` so copy "fewer than every sampled wallet" only when `count(x == v) = 0` holds, else mid-rank.
- Value above every sample value: `pct = 100`, wording in 4.2.
- Sample file missing, unparseable, or `version` unsupported: `loadSample()` returns `{ available: false, reason }`; the percentile slide shows "sample not available" with no number; never a default, never a hardcoded percentile.
- Metric with `null` array (token budget exceeded): that metric's line is hidden, others stay.
- Unpriced swaps: volume and graveyard carry `notCounted`; a total never silently drops a swap.

## 7. Tests (vitest; `describe` > `it`). Fixtures under `fixtures/coingecko/`; synthetic ones built inline.

`describe("graveyard death date")` (HOMELESS file unless noted)
- T-G01 `it("HOMELESS at $100 dies 2026-01-17, 318 days dead as of 2026-12-01")`.
- T-G02 `it("HOMELESS at $10, $1, $1000 gives 2026-02-13, 2026-09-14, 2025-11-04")`; T-G03 `it("a $0.01 floor calls HOMELESS alive (7 days)")`.
- T-G04 `it("exactly 30 days silent is dead, 29 is alive")` (synthetic).
- T-G05 `it("HOMELESS asOf 2026-02-10 is zombie, diedOn 2025-11-19, revivedOn 2026-01-17")`.
- T-G06 `it("empty candles -> unknown")` (`wallet-trades-empty.json` pattern, `[]`); T-G07 `it("candles all under $100 -> dust, no date")`.
- T-G08 `it("sorts newest-first input before scanning")` (HOMELESS is newest-first).
- T-G09 `it("died twice keeps the latest death and lists the first in previousDeaths")` (synthetic).
- T-G10 `it("single qualifying candle on completedAt day -> diedOnGraduationDay")` (`token-info-graduated.json` completed_at).
- T-G11 `it("ignores candles after asOf and counts the asOf day")`.
- T-G12 `it("reserve_in_usd and last_trade_timestamp never decide status")` (token-info fixture with stale `last_trade_timestamp`).
- T-G13 `it("deathDayIsYours when user USD >= 50% of death-day volume")`.
- T-G14 `it("volume is read as USD even when meta.quote is SOL")` (HOMELESS meta quote = wSOL).
- T-G15 contract: `it("candle close matches token_price within 5%")` (`ohlcv-day-WIF-page1.json` vs `token-price-multi.json`; skipped is not pass, report it).

`describe("graveyard outcome and ordering")`
- T-G20 held at death -> bag-held with `bagUsd = position * close` of the death-day candle (HOMELESS close 1.576e-06 x synthetic position).
- T-G21 sold to 0 on D-12 -> escaped, `daysBeforeDeath = 12`; T-G22 re-bought then sold again, exit is the last fall to 0.
- T-G23 order: bag-held by `bagUsd` desc, null last, then escaped by `usdTraded`; T-G24 ties by `mint`; T-G25 5 cards plus "+N more".
- T-G26 zero dead tokens -> slide hidden; unpriced beyond cap 25 excluded from counts.

`describe("totals")` (synthetic event lists; `multi-hop-swap-rows.json` for the CoinGecko-side)
- T-T01 multi-hop swap = 1 trade; T-T02 `swapUsd` stable leg wins; T-T03 SOL leg x day close; T-T04 token-token uses sold leg then bought leg; T-T05 unpriced swap -> `notCounted`, not 0.
- T-T06 busiest day tie -> earliest; T-T07 busiest hour is UTC (event at 23:30 UTC is hour 23); T-T08 streak across UTC midnight; T-T09 streak tie -> earliest; T-T10 break excludes edges; one swap day -> 0.
- T-T11 first/last with ties by signature; T-T12 fees include failed tx and exclude tips; T-T13 airdrop count vs swap output; T-T14 `deadTokens` percent denominator excludes unknown/unpriced, zombie counted not dead, `judged = 0 -> null`.
- T-T15 zero swaps -> swap totals `null`. T-T16 CoinGecko-side volume of `multi-hop-swap-rows.json` is 6.86 (max), not 20.5.

`describe("percentile")`
- T-P01 `pct` mid-rank on `[1,2,2,3]` for v=2 is 50; v below all is 0; T-P02 v above all is 100 and wording "more than every one"; T-P03 `N < 100` hides; T-P04 negative/NaN throws; T-P05 sample missing -> `available:false` and no number; T-P06 invalid schema or `version: 2` rejected; T-P07 null metric hides only that line.

`describe("sampler")` (`scripts/sample/*.test.ts`)
- S-01 bot B1 drops `wallet-trades-bot-page1-trimmed.json` shape (rows spanning 2 min, padded to 300) and keeps `wallet-trades-Hq48-30d.json` (16 rows over a day); S-02 B2 40 mints in a day drops, 39 keeps; S-03 B3 round trips 60 s boundary (60 s counts, 61 s does not); S-04 inactive (<10 tx) dropped; S-05 each drop counted under its own rule.
- S-06 collector dedupes `tx_from_address` across pools using `pool-trades-page.json`, exact-case; S-07 stops at 3,000 candidates and at the 400 seed-call cap.
- S-08 cap ordering: call 1 is W1 page 1, calls 2-12 are W2..W12 page 1 in that order, calls 13-25 round-robin from the oldest window with a cursor, never exceeds 25 (mock client with call log).
- S-09 retail wallet without cursors uses exactly 12 calls; S-10 window with unconsumed cursor at cap -> `truncated`; S-11 windows are 30 days minus 1 s and W12 is clipped to 2026-01-01; S-12 rows deduped by `id` across window edges.
- S-13 artifact schema validates with zod; S-14 no field matches a base58 address pattern (`/[1-9A-HJ-NP-Za-km-z]{32,44}/`) outside `pools[].address` and `scriptGitSha`; S-15 arrays sorted ascending and `n = length`; S-16 `sampleSetSha256` is order-independent; S-17 token calls over 8,000 -> `deadTokenPercent: null`; S-18 resumable: second run over a warm cache makes 0 network calls.
- S-19 `throttle` never exceeds 3 req/s (fake timers); S-20 429 backs off with jitter 3 tries then records the typed error.

## 8. Provenance strings (one per output number; implementation holds them in `lib/metrics/provenance.ts`)
- Death date / days dead: section 1.4 string.
- Bag value: "Tokens you held on {deathDate} x the closing price that day (CoinGecko daily candle). Not what they are worth now."
- Escaped, days before: "You sold your last tokens {n} days before the last $100 trading day (your transactions via Helius, CoinGecko candles)."
- Totals: strings in the table in section 3, each ending "Window: 2026-01-01 to {asOf} UTC."
- Percentile: "More than {moreThan}% of {N} active wallets sampled on {sampleDate} by {metric label}. Mid-rank among tied values. Sample: {nPools} pools, bots filtered, trades CoinGecko can see. Method and sample details in the info panel. Data by CoinGecko."
- Dead-token percent in percentile: same, with "share of your top 25 traded tokens with no $100 day for 30+ days".
- Every surface that shows market-derived numbers adds "Data by CoinGecko".
