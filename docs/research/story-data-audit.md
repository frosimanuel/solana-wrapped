# Story data audit (lane S1, 2026-12-04)

Purpose: tell lane S2 and the orchestrator which story beats the data we already hold can honestly support, what each beat costs, and which wallet types each one serves. Research only. No code was changed, no `/w/` route was opened, no report job was run, nothing was baked, and no Helius call was made.

Provenance: code read at `/Users/cube/casa/solana-wrapped` on `main` (working tree dirty from other lanes; their `components/slides/*` diffs ignored). Fixture numbers come from `fixtures/report/*.json` (baked 2026-12-02). SOL numbers come from my own CoinGecko call 1 below (fetched 2026-12-04). A number marked "n/a" has no value in any fixture because the field is dropped before the report is stored; it will exist after a re-bake that wires the beat.

## 1. Key finding in one paragraph

Raw events are not stored in the Report. Only `extras`, `metrics`, `punchlines`, `sections` and `coverage` survive. So almost every new beat needs two edits: a field in `lib/report/extras-schema.ts` and a line in `buildExtras` (`lib/report/stages/assemble.ts`). No new API call is needed for the 38 zero-cost beats in section 3, because the inputs already pass through `summarize` or `computeTotals`, or are already received and thrown away (token info, ledger timestamps, OHLCV highs and lows, protocol labels, Jito tips). All three baked fixtures predate any such wiring, so they carry no streaks, no first or last trade, no pump.fun share.

## 2. Inventory

Status key: SHOWN = on a screen; METHOD = only in the Method panel or a metric; DROPPED = computed then not stored in the Report; UNUSED = received from the API, never read.

### 2.1 CoinGecko endpoints in the pipeline (`lib/clients/coingecko.ts`)

| Endpoint | Fields received | Status |
|---|---|---|
| `coins/solana/market_chart/range` (1 per wallet) | `prices` (daily 00:00Z), `market_caps`, `total_volumes` | `prices` used for SOL/USD, fees in USD, hold-SOL. `market_caps`, `total_volumes` UNUSED |
| `onchain/networks/solana/tokens/{mint}/ohlcv/day` (about 2 per priced token) | per candle: timestamp, open, high, low, close, volume USD; `meta.base.coingecko_coin_id` | close and volume used (ledger prices, peaks, death date). open, high, low UNUSED. `coingecko_coin_id` used for listed-coin routing |
| `onchain/networks/solana/tokens/{mint}/info` (capped at 12 per report) | name, symbol, image, `coingecko_coin_id`, `launchpad_details` (graduation percentage, `completed`, `completed_at`, migrated pool) | name, symbol, image SHOWN. `completed_at` feeds graveyard status only. See next row |
| same `info` response, verified in my call 4 on mihao | `categories` ("Pump Fun", "Animal"), `gt_category_ids`, `holders.count` (49,378) and distribution, `gt_score` (89.09) and details, `gt_verified`, `mint_authority`, `freeze_authority`, `is_honeypot`, `developer_address`, `developer_holding_percentage` (3.31), websites, twitter, description | UNUSED. Already paid for; zero extra calls |
| `onchain/simple/networks/solana/token_price/{mints}` (batch of 100) | current USD price per mint | used for open holdings; null for dead tokens |

Wallet-level endpoints (`wallets/{addr}/pnl`, `wallets/{addr}/balances`) exist as fixtures (`fixtures/coingecko/wallet-pnl.json`, `wallet-balances.json`) and in the scout and sampler, but are not in the report pipeline. PnL gives all-time `total_realized_pnl_usd`, `total_unrealized_pnl_usd`, `total_tokens` and per-token `token_stats` with average buy price. Balances give `total_value_usd`, `total_holdings` and per-holding balance, price, value, 24h change and `coingecko_coin_id`, truncated (50 of 79 in the fixture, no cursor).

### 2.2 Helius (`lib/clients/helius.ts`, `lib/report/stages/normalize.ts`)

| Source | Fields received | Status |
|---|---|---|
| `getTransactionsForAddress` (full) | slot, blockTime, version, account keys with signer flag, `meta.fee`, pre and post SOL and token balances, inner-instruction program ids. Schema is `looseObject`, so log messages and compute units also arrive | blockTime, fee, balances SHOWN indirectly (trades, volume, fees). slot, version, log messages, compute units UNUSED |
| `/v1/parsed-events/transactions` | `parserStatus`, `summary.type`, `description`, `parsedData` (`protocol`, `kind`, `input_mint`, `output_mint`, `inner_swaps`) | amounts and mints used. `protocol` and `hops` land on `WalletEvent` and then DROPPED at `summarize` |
| `getAccountInfo` | account owner data | used for token program checks |

### 2.3 Computed values

| Value | Where computed | Status |
|---|---|---|
| trade count, distinct tokens, volume USD, active days, top token | `computeTotals`, `buildExtras` | SHOWN (totals slide) |
| busiest day (date, swaps, USD) | `computeTotals` | SHOWN |
| busiest hour UTC | `computeTotals`, stored as `extras.busiest.busiestHourUtc` | in the schema, zero reads in `lib/slides/view-model.ts` (UNUSED downstream) |
| `streaks.longestStreak`, `longestBreak`, `nightShare` | `computeTotals` | DROPPED (never reach `extras`). Metric keys `streaks.*` exist in `lib/report/metrics-keys.ts` but no fixture `metrics` object contains them |
| `firstTrade`, `lastTrade` | `computeTotals` | DROPPED |
| fees (SOL, USD, failed count) | `summarize`, `assemble` | SHOWN as `feesText` and `failedText` (failed only at 10 or more) |
| Jito tips | `tipsUsd` and `tipSol` | hard-coded 0 (`assemble.ts`, `toActivity` in `summarize.ts`); never computed |
| win and loss (token, bought, sold, hold days, USD, multiple) | `winLoss` | SHOWN |
| counterfactuals missed and dodged (sold, peak, days, multiple, missed USD, sale price, low day, death day, drop %, saved USD) | `lib/report/pricing/counterfactual` | SHOWN on what-if. `salePriceUsd`, `lowAt` stored, not read by the view-model |
| graveyard (died on, first traded, lived days) | `graveyard/status.ts` | SHOWN |
| airdrops (count, USD, best) | `summarize` | SHOWN only when USD is 10 or more |
| `pnlTotalUsd`, `pnlUnrealizedShare` | `summarize` | `pnlTotalUsd` in extras; `pnlUnrealizedShare` only feeds a metric |
| SOL story (`solFromUsd`, `solToUsd`, your result, hold-SOL result) | `summarize`, `sol-hold.ts` | SHOWN on the what-if SOL card |
| ledger `buys` and `sells` (per trade: time, mint, USD, qty), `perToken` (buys, sells, tradedUsd, avgCost, holdingValue), `biggest` (best and worst realization) | `lib/report/pricing/ledger` | only `win`, `loss` and headline are stored; the rest DROPPED |
| percentile bars (trades, volume, profit, tokens) | `percentile` | hidden: sample is 59 wallets, below `MIN_SAMPLE_SIZE` 100 (D-036). `percentileBars` is empty on all three fixtures |
| coverage flags (truncated, priced tokens, budget hit, no basis, no price history) | `assemble` | SHOWN as honesty labels |

## 3. Zero-extra-cost beats (38)

Cost for every row: zero new API calls. "Edit" says what must be stored. Strength codes in section 5: H heavy trader, D memecoin degen, G graveyard-heavy, B one big moment, O holder, T thin or new. Wallet names: 5FZf (`5FZfE9Zp...ftiJ`, 640 trades), FKey (`FKeyMdbp...c4ND`, 14 trades), 28K7 (`28K7hJPL...YV8K`, 35 trades). Every fixture example below is a real value from that wallet's report.

| ID | Beat | Example copy line (real number, wallet) | Source and computation | Strong for | Thin wallet | Honesty risk |
|---|---|---|---|---|---|---|
| Z1 | First move of the year | n/a yet (5FZf's first activity sits at SOL $126.96, the Jan 2 price in the series) | `computeTotals.firstTrade` DROPPED; store date and token | O T B | Works with one trade | First event may be a transfer or airdrop, not a swap; label it "first activity" or filter to swaps |
| Z2 | Last move and "still here" | n/a | `computeTotals.lastTrade` DROPPED | O T | Works | 5FZf is truncated at 2026-11-13: last trade is not the real last |
| Z3 | Busiest day | "Nov 1: 94 swaps and $10,629 in one day" (5FZf) | `extras.busiest`, SHOWN | H D | Shows with 1 swap, reads weak | None beyond UTC day boundary |
| Z4 | Busiest hour | "Your busiest hour was 05:00 UTC" (5FZf, `busiestHourUtc` 5) | stored, unread by view-model | H | Needs 5 or more swaps to mean anything | UTC only; never call it "night owl" (D-049 excluded it). Say "05:00 UTC" and let the reader convert |
| Z5 | Busiest month | n/a | group activity by `YYYY-MM`; store month and count | H D | Hide under 3 active months | UTC month edge |
| Z6 | Busiest weekday | n/a | group by UTC weekday | H | Hide under 10 trades | UTC; small counts look dramatic |
| Z7 | Longest streak of days | n/a | `streaks.longestStreak` (days, from, to) DROPPED | H D | Hide under 3 | Streak counts days with any swap, UTC |
| Z8 | Longest break and comeback | n/a | `streaks.longestBreak` DROPPED | O H | Works (a break needs two active spells) | Break inside a truncated window is not real (5FZf) |
| Z9 | Weekend share | n/a | UTC Saturday and Sunday swaps over all swaps; metric key exists unwired | H | Hide under 10 | UTC |
| Z10 | Longest hold | win held 9 days: mihao bought Nov 2, sold Nov 11 (5FZf); true longest not stored | `ledger.buys` and `sells`: max of sell day minus first buy day per token | O B D | Works with one round trip | Moving-average basis: a token bought twice has no single hold. State "first buy to last sell" |
| Z11 | Fastest round trip | "TARD: bought and sold the same day, +$312.85, 3.55x" (28K7) | min `holdDays` of realized wins; today only the single win is stored | B D H | Works | Same-day means within one UTC day, not minutes (needs `blockTime`, available) |
| Z12 | Biggest single buy | n/a | `max(ledger.buys.costUsd)`; store token and USD | B H T | Works | Pool-side buy amounts exclude fees; pump.fun bonding-curve coverage is partial (CLAUDE.md). Say "about" |
| Z13 | Biggest single sale | n/a | `max(ledger.sells.proceedsUsd)` | B H | Works | Multi-hop swaps split per pool; use the transaction (signature) as the unit, not the row |
| Z14 | Most traded token (by count) | n/a (by volume it is mihao for 5FZf) | count swaps per mint | H D | Trivial with few tokens | Show only when different from top-by-USD, otherwise it repeats the totals slide |
| Z15 | New tokens per active day | "133 tokens in 62 active days: 2.1 new tokens a day" (5FZf); FKey 6 in 3 days (2.0) | `distinctTokens / activeDays`, already stored | D H | Fine but flat | A token is "touched", not necessarily bought: dust and airdrops inflate it (5FZf has 216 airdrops) |
| Z16 | Pump.fun share | 5 of 5 sampled FKey swaps carried `protocol: pump_fun` (`fixtures/events/fkey-art-ubercat-swaps.json`) | share of swaps with `protocol` of `pump_fun` or `pump_fun_amm`; field exists on `WalletEvent`, dropped at `summarize` | D G | Works | Parsed Events labels can be missing for a month (`unlabeledMonths`); report the denominator. Mint suffix "pump" is a fallback, not proof |
| Z17 | Route mix: Jupiter and multi-hop share | n/a | `protocol === "jupiter"` and `hops > 0` share | H | Hide under 10 | Helius probe: Jupiter hops partly dropped in CoinGecko (7 of 210); Helius builds the list, so fine for us |
| Z18 | Win rate on sells | n/a | `ledger` realizations: sells with proceeds above basis over all sells | H B D | Hide under 5 sells | Moving-average basis; sells with no basis (5FZf: 285) are excluded, say so |
| Z19 | Best and worst trade | "mihao 13.87x, +$5,666; Hypurr -$1,752" (5FZf) | `win` and `loss`, SHOWN | B D | Often one side missing (FKey has no win) | Realized only; unrealized not counted |
| Z20 | Total saved by dodges | "Your sales dodged $339.46 of losses" (28K7); PLTR alone saved $206 (5FZf) | sum `savedUsd` over `dodged` rows, not shown as a sum today | G B T | Works with one sale | "Saved" is a 30-day window counterfactual, not advice (D-018 wording) |
| Z21 | Total missed and sold-early rate | "$9,672 left on the table across 51 sells" (5FZf) | sum `missedUsd`; share of sells with ratio at least 1.2 | B D H | Hide with no sells | Priced tokens only (5FZf: 60 priced of 161); say "of the tokens we could price" |
| Z22 | Graveyard lifespans | "PLTR lived 190 days; Scooby lived 0" (5FZf); "Art, ÜBERCAT and AI all died Oct 3" (FKey) | `graveyardDetails.livedDays`, SHOWN partly; shortest, longest and share dead are new | G D | Works if any token died | Death date rule: last day with volume above $100 (DEATH_VOLUME_USD), not `last_trade_timestamp` |
| Z23 | Oldest survivor | n/a | among tokens not dead, min `firstTradeDay` from `TokenFacts` | O G | Works | "Alive" means traded above threshold recently; only priced tokens are classified |
| Z24 | Fees per trade and total | "$4.16 in fees over 640 trades: 0.65 cents each" (5FZf); 28K7 $0.35 over 35 (1 cent) | `fees.usd / tradesCount` | H T | Works | Fees in USD use the SOL close of each day; tips are separate (Z38) |
| Z25 | Failed transactions | "11 failed transactions in 6 active days" (28K7); 13 (5FZf) | `fees.failedCount`, shown only at 10 or more | H D T | Show at 3 or more for thin wallets | Failed does not mean a loss; fee on a failed tx is real |
| Z26 | Airdrop dust | "216 airdrops, worth $0" (5FZf) | `airdrops`, hidden under $10 | O D G | Works | Count without value reads as spam; say "tokens that showed up uninvited" |
| Z27 | Realized versus still open | "Down $237.38 in total; $214.69 realized, 9.6% still open" (FKey) | `pnlTotalUsd`, `pnlUnrealizedShare` | O T G | Strong | Open value uses current `token_price`; null for dead tokens |
| Z28 | SOL's own year | "SOL opened 2026 at $124.52 and sits at $68.79: down 44.8%. High $146.51 on Jan 15, low $62.18 on Jun 7" (my call 1) | one `market_chart/range` per wallet already made; max, min, first, last | all | Strong, wallet-independent | Daily points at 00:00Z, so the "high" is a daily value; the intraday high is higher (Jan 15 intraday $148.27, call 2). Say "daily" |
| Z29 | You versus holding SOL | "You made $5,244.75; just holding SOL would have lost $3,713.55" (5FZf) | `solStory`, SHOWN | all | Works | 5FZf: `solToUsd` is $72.41 (Dec 2) while the data stops Nov 13; window mismatch, see section 9 |
| Z30 | SOL when you started | "SOL was $83.01 when you started" (28K7) | `solStory.solFromUsd`, SHOWN as a number only | T O | Strong | 28K7's $83.01 matches spring prices, yet its first win is Oct 6 (SOL about $118): the "first event" is probably a transfer. Use first swap |
| Z31 | Your buys versus SOL's range | n/a | mean SOL price of your buys (`sol-hold.ts` already walks every buy) against SOL's year low and high | H B T | Works with one buy | Buy USD value is pool-side; SOL price is the day close, not intraday |
| Z32 | You and SOL's worst day | SOL's worst day was Feb 6: down 14.8%, $92.06 to $78.40 (call 1). Wallet part n/a | find SOL's biggest daily drop; check whether the wallet traded that day | H O T | Wallet either traded or not | Fine as context: "you sat that one out" is also a beat |
| Z33 | Month-by-month rhythm strip | SOL in August went from $74.5 to $101.7 (+36.5%); wallet bars n/a | monthly swap counts beside monthly SOL close | H D O | Sparse bars on thin wallets | Truncated windows (5FZf ends Nov 13) must grey out later months |
| Z34 | How early you were | mihao graduated Oct 25 (16:43 UTC); 5FZf bought first on Nov 2, 8 days after | `launchpad_details.completed_at` (received, unused) against first buy day; or first OHLCV candle against first buy for non-pump tokens | D B | Works if the token was looked up | Info is capped at 12 tokens per report; graduated tokens have no pre-graduation candles, so "first candle" equals graduation. Bonding-curve buys before graduation exist but are partly invisible |
| Z35 | Token facts already fetched | "mihao had 49,378 holders; the developer kept 3.31%" (my call 4) | read `holders.count`, `gt_score`, `developer_holding_percentage`, `categories` from the same `info` response | D B O | Works for the top 12 tokens | Holders and score are today's snapshot, not the day you held. Say "now" |
| Z36 | Category mix of top tokens | mihao is tagged "Pump Fun" and "Animal" (call 4); mix n/a | count `categories` across tokens with an info response | D | Weak on few tokens | Covers at most 12 tokens; categories are CoinGecko's labels, show the source |
| Z37 | Median hold time and flip share | holds seen so far: 9 days (mihao), 0 days (Hypurr, TARD) | median `holdDays` over realized token round trips; share closed within one day | H D B | Hide under 5 trips | Same basis caveat as Z10 |
| Z38 | Jito tips paid | n/a (hard-coded 0 today) | transfers inside the existing full transactions to the Jito tip accounts; no new Helius call | H D | Often zero; hide at 0 | Needs a verified list of tip accounts first; unverified here. Add one line to `docs/research/why-both.md` |

## 4. Cheap extra CoinGecko beats (7)

Credit cost per call is unconfirmed (D-018: no credit headers exist). Counts below are calls.

| ID | Beat | Endpoint and params | Calls per wallet | Cache key | Example (real) | Verified |
|---|---|---|---|---|---|---|
| C1 | You versus the best trader of your best token | `onchain/networks/solana/tokens/{mint}/top_traders?traders=50&sort=realized_pnl_usd_desc` (Analyst plan, beta) | 1 (best-win token only) | per token and day | "The best mihao trader made $336,363; you made $5,666." Rows carry realized PnL, buy and sell counts, buy and sell USD, average buy and sell price, explorer URL | call 3, HTTP 200, 10 rows |
| C2 | What you still hold | `wallets/{addr}/balances` | 1 | per wallet and day | n/a. Fixture shows value, holdings count and per-holding `coingecko_coin_id` | fixture only; not called this lane |
| C3 | Cross-check of our PnL against CoinGecko's | `wallets/{addr}/pnl` | 1 | per wallet and day | n/a. All-time, not 2026 only, so it can only back a "Method" line | fixture only |
| C4 | SOL intraday extremes | `coins/solana/ohlc/range?vs_currency=usd&from=&to=&interval=daily` | 2 per year (about 180 daily rows per call) | global, per year half | "SOL touched $148.27 on Jan 15" | call 2, HTTP 200, 148 rows for Jan 1 to May 28 |
| C5 | Entry hour | `onchain/.../tokens/{mint}/ohlcv/hour` around the first buy | 1 per token, cap at 3 | per token and day | n/a | not called |
| C6 | Category weather: how your category did | `coins/categories` with market data (the `/list` form only gives ids; 859 entries incl. "AI Meme", "Chinese Meme") | 1 | global per day | n/a | only `/list` verified in call 5 |
| C7 | All-time high for listed coins | `coins/{id}` (ath, ath_date) for tokens with a `coingecko_coin_id` | 1 per listed token | per coin and day | n/a; long-tail mints have no id (CLAUDE.md) | not called |

Recommended order: C1 (strongest, one call, verified), C2 for holders, C4 only if the intraday high matters (Z28 works with the daily series already fetched). C3, C5, C6, C7 are weak or unverified.

## 5. Archetypes and strong beats

D-049 titles stay as they are (first matching rule wins, shown in Method). The story profile below is a second layer: it picks which beats the deck leads with. Profiles use real fields only. A wallet can match more than one; order by the first match.

| Profile | Detection (real fields) | Maps to D-049 id | Strong beats | Count |
|---|---|---|---|---|
| Heavy trader | trades per active day 10 or more, or trades 200 or more | grinder (D-049 needs 20 per day; 5FZf runs 10.3, so the story rule is looser) | Z3 Z4 Z5 Z6 Z7 Z9 Z12 Z13 Z14 Z15 Z17 Z18 Z24 Z25 Z33 Z37 Z38 | 17 |
| Memecoin degen | pump.fun share 50 percent or more, or token-tourist (10 or more tokens and tokens/trades 0.3 or more) | token-tourist | Z10 Z11 Z15 Z16 Z19 Z21 Z22 Z26 Z33 Z34 Z35 Z36 Z37 Z38 | 14 |
| Graveyard-heavy | dead tokens 3 or more and share 0.4 or more | gravedigger | Z10 Z16 Z19 Z20 Z22 Z23 Z26 Z27 Z29 Z30 Z34 Z35 | 12 |
| One big moment | multiple 10 or more missed, or realized win held a day or less at 2x or more, or dodged with 50 percent drop | got-away, sniper, escape-artist | Z1 Z10 Z11 Z12 Z13 Z18 Z19 Z20 Z21 Z29 Z31 Z34 Z35 | 13 |
| Holder | `pnlUnrealizedShare` 0.5 or more with 3 or fewer sells | none today (falls to quiet-one) | Z1 Z2 Z8 Z10 Z23 Z26 Z27 Z28 Z29 Z30 Z31 Z33 plus C2 | 12 plus C2 |
| Thin or new | trades under 10, or active days 2 or fewer | quiet-one | Z1 Z2 Z12 Z20 Z24 Z25 Z26 Z27 Z28 Z29 Z30 Z31 Z32 Z33 | 14 |

Market-context fill for any profile (every wallet gets these, no wallet data needed except a first date): Z28 (SOL's year), Z29, Z30, Z32 (SOL's worst day), Z33 (SOL monthly strip), and C4. A thin wallet reaches 10 honest beats with six of them being context, and the deck must say so. It is the only profile that leans on context for more than half its beats.

Detection gap: "Holder" has no D-049 id; today such a wallet becomes "quiet-one". If S2 wants a holder story, a rule such as `pnlUnrealizedShare >= 0.5` needs a D-049 amendment. FKey (9.6 percent open) does not qualify.

## 6. Fixture coverage

| Wallet | D-049 id (computed by hand from the fixture) | Story profiles it covers |
|---|---|---|
| 5FZf | got-away (Jimothy 12.9x missed; headline mihao 12.2x) | Heavy trader (640 trades), Memecoin degen (133 tokens), One big moment |
| FKey | gravedigger (3 of 6 dead; escape-artist does not fire: Art dropped 42.2 percent, under 50) | Graveyard-heavy, Thin (14 trades, 3 active days) |
| 28K7 | sniper (TARD 3.55x, same day; escape-artist would also fit later in order) | One big moment |

Not covered: Holder, a wallet under 10 trades, a true grinder (20 or more trades per active day), an escape-artist title, and a mid-size wallet (between 35 and 640 trades). The percentile section is absent from all three.

### Wallets to bake (addresses only from `docs/research/wallet-scout.md`; none baked or opened by me)

1. `HfzGPZXFHfu1qfp73yAhiyY5J4Ah2UR9WoLXPSRpYgMS`: 24 transactions, 1 swap of $779, 6 active days, NKT dodged (sold 2026-07-04, fell 58 percent, $174 saved). Covers Thin and Holder, and gives an escape-artist title (58 is over 50).
2. `44S7K1ptfUWKPQ5PbU1ZT1B48Q8E16V38t3Ud5RADa45`: 365 transactions, 100 swaps, $12.2k, 30 active days, 14 dead tokens, Nobody sold 2026-08-19 and saved $153. Covers the mid-size gap and a second graveyard profile with real spread. The scout notes it still needs an explorer label check.
3. `G5L1CEjT49GfxW3zx4ZzQ96GNFaeEYHbLChBNKiNvDMS`: 131 transactions, 14 swaps, $6.6k, geeg 4.5x +$341, BENI -$50. A clean one-big-moment wallet that does not duplicate 5FZf's volume.

Skip `9B2jqR8T5NmnJBm5qQutaEWiyKF2TNsYTPPDYmaU6wjw` (and Fk42, D7GN, 9jZc): near-identical volumes suggest one cluster, not independent wallets. No true grinder appears in the scout or sampler docs, so none can be recommended without inventing an address.

## 7. API call log

Five CoinGecko calls, all `GET https://pro-api.coingecko.com/api/v3/...`, key read from `.env` inside the same shell command (never printed or written). Bodies saved to `/private/tmp/claude-501/-Users-cube-casa-solana-wrapped/53d10ebd-0f95-4564-9be3-96468b6b997f/scratchpad/wave-c/s1/`. Zero Helius calls.

| # | Endpoint and params | HTTP | File |
|---|---|---|---|
| 1 | `coins/solana/market_chart/range?vs_currency=usd&from=1767225600&to=1796342400` | 200, 338 daily points Jan 1 to Dec 4 | `1-sol-range.json` |
| 2 | `coins/solana/ohlc/range?vs_currency=usd&from=1767225600&to=1780000000&interval=daily` | 200, 148 rows (Jan 1 to May 28) | `2-sol-ohlc-range.json` |
| 3 | `onchain/networks/solana/tokens/4CxjZyMNoF1p6eXHXHv1TWpS2X47CuUmLwtGe18spump/top_traders?traders=10&sort=realized_pnl_usd_desc` | 200, 10 traders | `3-top-traders.json` |
| 4 | `onchain/networks/solana/tokens/4CxjZyMNoF1p6eXHXHv1TWpS2X47CuUmLwtGe18spump/info` | 200 | `4-token-info.json` |
| 5 | `coins/categories/list` | 200, 859 entries | `5-categories.json` |

Credit cost of each is not visible (no headers; dashboard only). Budget used: 5 of the 15 allowed calls.

## 8. Recommendations for S2

1. Build the deck from beats gated by data present, not by profile alone. The profile only orders them.
2. First wiring wave (one schema change, no new calls): Z1, Z2, Z7, Z8, Z10, Z11, Z12, Z16, Z18, Z20, Z21, Z22, Z28, Z32, Z34, Z35. This gives enough for 10 screens on every profile.
3. Add C1 for any wallet with a realized win, and C2 for the Holder profile.
4. Every copy line with a UTC hour, weekday or month says UTC. Do not reintroduce Night Owl.
5. Any "saved" or "missed" total says "of the tokens we could price".

## 9. Noticed outside scope

- `tipsUsd` and `tipSol` are hard-coded to 0 (`lib/report/stages/assemble.ts`, `toActivity` in `lib/report/stages/summarize.ts`), so the `fees.tipsUsd` field can never be non-zero.
- `lib/report/metrics-keys.ts` defines `streaks.*`, `pumpfun.graduatedCount` and `pumpswap.tokenCount`, but no fixture metrics object contains them; the keys are unwired.
- `TokenInfo` keeps only name, symbol, image, coin id and launchpad; categories, holders, `gt_score` and developer fields in the same response are discarded.
- 5FZf: `solToUsd` is $72.41 (the Dec 2 price) although the data is truncated at 2026-11-13, so the hold-SOL comparison spans a window longer than the wallet data. The live series now reads $68.79 for Dec 4.
- 28K7: `solFromUsd` $83.01 does not match its first swap date (Oct 2026, SOL about $95 to $121), so the "first event" is probably a transfer, not a trade.
- `busiestHourUtc` is stored in every report and read nowhere in the view-model.
- `percentileBars` is empty on all fixtures; the deck is effectively 6 slides while the sample is 59 wallets.
- 5FZf: 216 airdrops worth $0; 285 sells or buys with no cost basis; 97 tokens with no price history.
- A stray `undefined-4000.png` sits untracked at the repo root (visible in `git status`).
