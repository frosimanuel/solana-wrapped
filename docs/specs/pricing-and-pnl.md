# Spec: pricing, PnL and counterfactuals

Status: draft for the implementation lane, 2026-12-01. Scope: `lib/pricing/*` and `lib/metrics/pnl.ts` (counterfactuals live in `lib/metrics/counterfactual.ts`, same inputs).
Authority: `docs/VISION.md` > this file > code. Sources: plan §3 and §10, D-006, `docs/research/coingecko-probe-2026-12-01.md` [PROBE], `fixtures/coingecko/*`.
All functions are pure. No network, no clock: `asOf` and every price series are arguments. Money is `number` (IEEE double) in USD; token amounts are already decimal-adjusted `number`s.

## 1. Glossary
- **Position**: how many units of one token the wallet holds right now, tracked per mint.
- **Cost basis (moving average)**: the average USD paid per unit for what is currently held; every buy re-averages it, sells do not change it.
- **Realized PnL**: profit or loss locked in by a sell: `sellQty * (sellPrice - avgCost)`.
- **Unrealized PnL**: paper profit or loss on what is still held: `qty * (currentPrice - avgCost)`.
- **Counterfactual**: "what if you had waited": the best daily close in the 30 days after a sell, compared with the price you sold at.
- **Cash legs**: SOL (native and wrapped) and stablecoins. They are the unit of account, not PnL-tracked assets (decision, section 7).

## 2. Inputs

### 2.1 Event model (`lib/events/types.ts`, produced by the Helius lane; the lane that owns it must match this)
```ts
type Mint = string;                        // base58; native SOL is normalized to WSOL_MINT before it reaches this spec
const WSOL_MINT = 'So11111111111111111111111111111111111111112';
interface Leg { readonly mint: Mint; readonly amount: number; readonly decimals: number } // amount > 0, decimal-adjusted
interface EventBase { readonly signature: string; readonly blockTime: number /* unix s */; readonly feeLamports: number; readonly source: 'helius' | 'coingecko-trades' }
interface SwapEvent extends EventBase { readonly kind: 'swap'; readonly legIn: Leg /* wallet received */; readonly legOut: Leg /* wallet paid */ }
interface TransferInEvent extends EventBase { readonly kind: 'transfer_in'; readonly leg: Leg; readonly isAirdrop: boolean }
interface TransferOutEvent extends EventBase { readonly kind: 'transfer_out'; readonly leg: Leg }
type PnlEvent = SwapEvent | TransferInEvent | TransferOutEvent;
```
- Events are processed sorted by `(blockTime, signature)`; sorting is done inside `computePnl`, not assumed.
- `amount` comes from raw `amountRaw / 10^decimals`. Decimals 0, 6, 9 are all valid; decimals are carried only for display and validation (`Number.isInteger(decimals) && 0 <= decimals <= 12`, else reject).
- Validation (`assertValidEvent`, throws `InvalidEventError` with the event signature): `amount` finite and `> 0`, `blockTime` an integer within the window, `feeLamports` integer `>= 0`, `legIn.mint !== legOut.mint`. NaN, Infinity, negative and zero amounts are rejected, never coerced. A rejected event is counted in `notCounted.invalid`, the run continues (decision: one bad row must not blank a wallet).
- The provider-event-to-`SwapEvent` collapse (multi-hop, net deltas, same-tx round trips) is the Helius lane's job, but this module guards it: see section 7 rules R7 and R8, enforced again in `computePnl` input checks.

### 2.2 "Price of the trade" (`priceSwap`)
A swap yields a USD value for each leg. Priority, first that applies wins; the winner is recorded in `priceSource`:
1. **stable**: a leg is USDC (`EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v`) or USDT (`Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB`): that leg is USD `amount * 1` and the other leg is valued from it. Stablecoins are pinned to 1.00 USD (decision, section 7).
2. **sol**: a leg is WSOL: its USD value is `amount * solUsd(tradeDay)` from the SOL daily series (lookup rules in 3.2); the other leg is valued from it.
3. **token-token** (neither leg is cash): value both legs from the daily close of each token (`closeUsd(mint, tradeDay)`, section 3). The trade value is the leg with a price; if both priced and they differ by more than 25%, use the **tracked-token side being sold** for sells and **the leg being bought** for buys (so cost and proceeds reflect the token itself), and flag `priceDisagreement: true`. If neither is priced: swap is **unpriced** and goes to `notCounted.unpriced`.
4. Never default to 0. If the winning leg's lookup returns `unpriced`, fall to the next priority; if none, unpriced.
Implied unit price of the traded token = `tradeValueUsd / tokenAmount`. This is on-chain truth for the trade; candles are used only for the cash leg, for opening/airdrop valuation, counterfactuals and current price.
Trade-day = UTC date of `blockTime`. Daily series are close-of-day, so intraday SOL moves are ignored; the provenance string says "daily close".

## 3. Price series

### 3.1 Types (`lib/pricing/types.ts`)
```ts
type Denomination = 'usd' | 'sol';
interface Candle { readonly day: string /* YYYY-MM-DD UTC */; readonly close: number; readonly volumeUsd: number | null }
interface DailySeries {
  readonly mint: Mint;
  readonly denomination: Denomination;   // resolved at load time, section 3.3
  readonly candles: ReadonlyMap<string, Candle>; // sparse: absent day = no data, never 0
  readonly origin: 'coins/market_chart/range' | 'onchain/ohlcv/day';
  readonly endpoint: string;             // exact path for provenance
  readonly coingeckoCoinId: string | null;
}
type PriceLookup =
  | { readonly kind: 'exact'; readonly usd: number; readonly day: string }
  | { readonly kind: 'carried'; readonly usd: number; readonly day: string; readonly ageDays: number }
  | { readonly kind: 'unpriced'; readonly reason: 'no-series' | 'no-candle-in-lookback' | 'denomination-unresolved' | 'non-positive' };
```
`volumeUsd` is `null` for `market_chart/range` series (no per-candle volume contract) and set for onchain OHLCV (`[ts, o, h, l, c, volume_usd]`, close = index 4).

### 3.2 Lookup rules (`closeUsd(series, day)`)
- **Exact**: candle for `day` exists and `close > 0` and finite.
- **Carried**: else the nearest previous candle within **LOOKBACK_DAYS = 7**, `ageDays = day - candle.day`. Why 7: sparse long-tail series skip quiet days (HOMELESS has gaps of 1 to 16 days, 108 candles over 14 months [PROBE]); a week covers a normal quiet stretch of a still-trading token, beyond that the last close is stale enough to mislead a dollar figure. SOL's own series is dense, so a SOL carry over 3 days is a data fault: `SOL_LOOKBACK_DAYS = 3`, beyond that SOL is unpriced and trades that need it are `unpriced` (never guess).
- Else `unpriced`. A lookup never searches forward (exception: the opening price, 4.1), never returns 0.
- `close <= 0` or non-finite: treated as missing (`reason: 'non-positive'` if it was the only candidate).
- Output USD is `close` if `denomination === 'usd'`, else `close * solUsd(day)` using the SOL lookup for the same **candle day** (not the query day), so a carried candle uses the SOL price of the day it was struck. If that SOL lookup is unpriced the result is unpriced.

### 3.3 Denomination resolved at load time (`resolveDenomination`)
Evidence conflict: onchain OHLCV `meta.quote` says wSOL for every sampled token, yet GROKTIMUS candles (0.00063) match its USD `token_price` (0.000636) [PROBE]. So `meta.quote` is **not** trusted as the denomination flag. Rule, run once per series when it is loaded:
1. Pick a reference USD price `refUsd` for the series' latest candle day `d`: current price from `onchain/simple/.../token_price` if `d` is today or yesterday; else a swap-implied USD price of the wallet's own trade within 2 days of any candle (from `priceSwap` with a stable or SOL leg).
2. `r = candleClose(d) / refUsd`. If `|r - 1| <= 0.25` -> `'usd'`. Else if `|r * solUsd(d) - 1| <= 0.25` -> `'sol'`. Else `'unresolved'` (series is unusable, every lookup returns `unpriced / denomination-unresolved`).
3. If no reference exists at all (no current price, no own trade), default `'usd'` is NOT assumed: result `'unresolved'`, shown as "no price history".
4. `market_chart/range` series are USD by contract: denomination `'usd'` without a check.
5. When the other lane's probe lands, flip nothing in code: the resolver already covers both branches. A fixed expectation may be added as a test, never as a shortcut in code.
Tolerance 25% absorbs intraday-vs-close drift and the 1.0009 stablecoin quirk, and cannot confuse USD with SOL-denominated unless SOL is within 25% of 1 USD.

### 3.4 Sources and current price
- SOL/USD: `coins/solana/market_chart/range` daily points (UTC midnight). Points are timestamped at 00:00 UTC, one per day; map by `new Date(ts).toISOString().slice(0,10)`. If the response gives sub-daily points (range under 90 days), take the **last point of each UTC day**.
- Token USD: `coins/{coingecko_coin_id}/market_chart/range` when `coingecko_coin_id` is non-null, else onchain `ohlcv/day` close of the top pool (plan §10.2). Fallback when `market_chart/range` errors: onchain OHLCV.
- **Current price** (unrealized valuation): `onchain/simple/networks/solana/token_price/{addrs}` (USD strings; a missing key = no current price, never 0). For `asOf` on or before the previous UTC day, use the day-`asOf` close with the 3.2 lookup instead. Year-end valuation after 2026-12-31 uses the Dec 31 close. If the current price is missing, fall back to the latest candle within 3.2's lookback and flag `valuedAt: 'candle'`; if none, unrealized is `unpriced` for that token and it is listed in `coverage`, not valued at 0.
- `asOf = min(requestTime, 2026-12-31T23:59:59Z)`. The plan says the window runs "to the request time"; the brief says Dec 31: both hold, whichever comes first. "Year" slides say "2026 so far" until Dec 31.

## 4. Moving-average cost basis (`computePnl`)
State per tracked mint (cash legs excluded): `{ qty: number, avgCost: number, unknownQty: number }` plus run totals. `unknownQty` is units held with no basis (unpriceable airdrop).

Process events in order. Let `px` = implied unit USD price (2.2).
- **Swap where legIn is tracked (buy)**: `usd = tradeValueUsd`; `avgCost = (qty*avgCost + usd) / (qty + amount)`; `qty += amount`. Unpriced swap: skip, count `notCounted.unpriced`, but still move `qty` by `amount` into `unknownQty` (we know we hold it, not at what price).
- **Swap where legOut is tracked (sell)**: `sold = amount`. Known units first: `fromKnown = min(sold, qty)`; `realized += fromKnown * (px - avgCost)`; `qty -= fromKnown`; `avgCost` unchanged (set to 0 when `qty` reaches 0). Remainder `rest = sold - fromKnown`:
  1. consume `unknownQty` (`min(rest, unknownQty)`): excluded from realized, counted in `notCounted.noBasis` (units and USD proceeds);
  2. any remainder is the **opening position** (held before 2026, or received outside the visible history): basis = Jan 1 2026 close of that token via 4.1; `realized += remainder * (px - openPrice)`, recorded as an `opening` contribution with label "opening balance valued at Jan 1"; if no opening price: excluded, counted in `notCounted.noBasis`.
  Each realized contribution is stored as a `Realization { mint, signature, blockTime, qty, proceedsUsd, basisUsd, pnlUsd, basisKind: 'average' | 'opening' }` so biggest win/loss can cite its trades.
- **Swap with both legs tracked (token-for-token)**: apply the sell to `legOut` and the buy to `legIn`, both at `tradeValueUsd`.
- **transfer_in** (airdrop or any receipt with no swap): basis = `amount * closeUsd(mint, receiptDay)` (lookup 3.2), label "valued at receipt". It re-averages exactly like a buy. Unpriced (lookup 3.2 returns `unpriced`): the quantity is **excluded from PnL**, never given zero basis: `unknownQty += amount` and it is recorded in `coverage.notCounted` as `{ kind: 'no-basis', mint, qty, signature, day, reason: <PriceLookup unpriced reason> }`, shown to the user with that reason. Coordinator decision 2026-12-01: same fair-value principle as the Jan 1 opening price (daily USD price on the day it arrived); the only difference is the lookup (previous candle within 7 days, no forward search).
- **transfer_out**: `qty -= min(amount, qty)` at `avgCost`, no realized (a transfer is not a sale); the basis leaves with the units. Excess over `qty` consumes `unknownQty`, then is ignored. Counted in `totals.transfersOutUsd` only when priced.
- **Fees**: `feeLamports` of every counted tx summed into `feesPaidSol = lamports / 1e9` and `feesPaidUsd = sum(lamports/1e9 * solUsd(day))` (unpriced days omitted and counted). Fees are **not** in cost basis and **not** subtracted from realized PnL; they are displayed beside it ("before network fees"). `totalPnlAfterFees` is offered as a second figure, never replaces the first.
- Dust residue: after a sell, if `qty * avgCost < 1e-9` set `qty = 0` (float residue); no other rounding inside the engine.

### 4.1 Opening price (`openingPrice(series)`)
Jan 1 2026 close: candle dated `2026-01-01`. If absent: the **first** candle after it, limited to `OPENING_MAX_FORWARD_DAYS = 30`; result carries `substituteDay` so the slide prints "valued at the first available price, <date>". Beyond 30 days, or an unresolved denomination: unpriced.
(Note: this deliberately differs from 3.2, which never looks forward; the brief fixes it.)

## 5. Unrealized, total, biggest win and loss
- `unrealized(mint) = qty * (currentPrice - avgCost)`; `unrealizedTotal` sums priced tokens only; tokens with `unknownQty > 0` contribute nothing for those units (listed). Never added into "realized"; shown separately.
- `totalPnl = realizedTotal + unrealizedTotal` (both labelled; unrealized "at <asOf date>").
- `perToken[mint] = { realized, unrealized, qty, avgCost, buys, sells, realizations[] }`.
- **Biggest win / loss (per token)**: token with max / min `realizedTotal` (ties: larger traded volume, then mint order). Evidence trades: the 3 largest-magnitude `Realization`s of that token, with signature, day, qty, sell price, avg cost. Biggest loss is shown only if `realized < 0` (a wallet with no losing token has none). Biggest single trade win/loss is also kept (`bestRealization`, `worstRealization`).
- Tokens whose realizations are all `basisKind: 'opening'` are flagged `openingOnly` so copy can say so.

## 6. Counterfactuals (`lib/metrics/counterfactual.ts`)
Inputs: `Realization[]` (sells only), series per mint, `asOf`.

**Definition**: for a sell on UTC day `D` at unit price `P`:
- `window = candles with day in [D+1, D+30]` inclusive, both edges UTC dates. The sell day's own candle is excluded (it contains the sell). Candles dated after `asOfDay` are excluded; the `asOfDay` candle is partial (today) and counts only when `D+30 < asOfDay`... simplified: window is **complete** iff `D + 30 < asOfDay`; otherwise **partial**, truncated at `asOfDay - 1` (last full day).
- `peak = max(close)` over the window (USD via 3.2 conversion), `peakDay` its date (earliest on ties).
- `ratio = peak / P`, `missedUsdPerUnit = max(0, peak - P)`, `missedUsd = qty * missedUsdPerUnit`, `daysToPeak = peakDay - D`.

**Qualification** (all must hold; otherwise no counterfactual for that sell and the reason is recorded):
1. `proceedsUsd >= MIN_SELL_USD = 25` (floor: below it the slide would celebrate dust, and it hides gas-sized noise).
2. Window has `>= 1` candle and, if partial, `>= MIN_PARTIAL_DAYS = 7` days elapsed since `D` (else reason `too-recent`).
3. Series resolved and priced (`unpriced` series: reason `no-price-history`, never invented).
Outcome kind per sell:
- `missed`: `ratio >= 1.2` and `missedUsd >= MIN_MISSED_USD = 50` (slide-worthy). Smaller gains are kept in the list but flagged `minor`.
- `dodged`: `peak <= P` and the token is **dead at window end** (no candle in the window with `volumeUsd >= DEATH_VOLUME_USD = 100`, onchain series only) or last window close `<= 0.5 * P`. This is "it went to zero (or halved), you got out in time". `savedUsd = qty * (P - lastWindowClose)`. For a dead token with fewer than 30 days of candles we do not extend the window: the missing days are the signal, not a gap. We never turn missing candles into 0, we say "stopped trading".
- `neutral`: otherwise.
`market_chart/range` series have `volumeUsd = null`; they can be `missed` or `dodged` by the `<= 0.5 * P` branch only.

Peak-volume guard (eng review E6, D-013): on onchain series the peak used for `missed` is the highest close among window days with `volumeUsd >= DEATH_VOLUME_USD`; days below the floor are ignored for the peak so a thin-liquidity print is never called a missed gain. `market_chart/range` series skip the guard (no per-day volume).

**The ONE slide counterfactual**: among `missed` sells, the largest `missedUsd` (ties: earlier sell). If none, the largest `savedUsd` `dodged` as a fallback ("the one that got away" becomes "the bullet you dodged"). If none, no counterfactual slide. Cited fields: token, sell date, qty, sell price, peak, peak date, source endpoint.
Sells of the same token on the same day are **not merged** for ranking; the slide may show the sum for the day as a secondary line.

**Mirror for buys** (cheap, same code with `min`): for a buy on day `D` at unit price `P`, `trough = min(close)` in `[D+1, D+30]`, `drop = 1 - trough / P`, `lostUsd = qty * (P - trough)`. Qualifies when buy `usd >= 25`, window rules as above, `drop >= 0.5` and `lostUsd >= 50`: "you bought X, it fell 90% in 30 days". `peak`/`trough` use closes, not intraday highs/lows (reproducible, can be shown).
Token cap: counterfactuals are computed for the top 25 tokens by traded USD (plan §3).

## 7. Edge cases (rule IDs are referenced by tests)
- **R1 no candles at all**: series absent or empty: state `unknown`; trade pricing falls to the swap's implied price (stable/SOL leg); no counterfactual, no opening price, no current price valuation (unrealized unpriced). Listed under "no price history". Never an invented date.
- **R2 gaps over the sell**: counterfactual uses only candles that exist; a gap is not zero. If the window is non-empty but the sell day has no candle, nothing changes, `P` comes from the swap, not from a candle.
- **R3 wrapped vs native SOL**: one asset, `WSOL_MINT`. The event layer must merge lamport deltas (excluding fee and tips) with wSOL deltas into one WSOL leg. `closeUsd` rejects the native mint `11111111111111111111111111111111`: events carrying it are invalid.
- **R4 stablecoins**: USDC and USDT are pinned to 1.00 USD for all pricing and are cash legs (no PnL line, no counterfactual). Not read from candles (the 1.0009 drift in [PROBE] would otherwise leak into every number). Any other stablecoin-like token (USDe, PYUSD, ...) is treated as an ordinary tracked token until a later decision; the allowlist is the two constants `STABLE_MINTS`.
- **R5 SOL as a cash leg**: SOL is not PnL-tracked (decision): realized PnL is the USD result of **tokens**, with SOL valued at each trade day. A wallet that only buys and sells SOL has no token PnL. Rationale: the Wrapped is about the long tail, and SOL PnL would mix wallet funding with trading.
- **R6 dust positions**: a position with `qty * currentPrice < 1 USD` at `asOf` is `dust`: excluded from the "still holding" count and from unrealized total, kept in `perToken` with `dust: true`, and its realized PnL stays counted. A holding with `unknown` price is not dust, it is "unpriced".
- **R7 same-tx round trip** (token bought and sold in one transaction, arbitrage): the event layer nets deltas per mint, so a token with zero net delta produces no leg. If both legs end up the same mint the event is `other` (outside this module). If `computePnl` receives two swap events with the same `signature`, the second is dropped as `duplicate-signature` (counted).
- **R8 multi-hop**: only the wallet's net in and net out mint of a transaction form the swap; an intermediate token with a net delta below `max(0.5% of trade value, 0.01 USD)` is routing residue and ignored. More than two mints with significant deltas: not a swap, goes to `other`. `computePnl` never sees intermediate tokens; for CoinGecko-fallback rows grouped by `tx_hash`, the first hop's `from` and last hop's `to` are the legs.
- **R9 decimals 0, 6, 9**: all supported; amounts are doubles, so an NFT-like 0-decimal token with amount `1` is valid. No scaling happens inside this module.
- **R10 invalid numbers**: negative, zero, NaN, Infinity amounts and prices are rejected (2.1). A price lookup producing NaN is `unpriced`.
- **R11 sell more than held with no unknown or opening basis**: handled by the opening rule (4); an unpriced opening excludes the remainder.
- **R12 same-timestamp events**: tie-break on `signature` string order; order within the same second is otherwise unknowable.
- **R13 pre-graduation pump.fun buys**: a buy with an implied price but no candles is still priced by its swap; the token is `unknown` for counterfactuals (the earliest candle is the graduation hour [PROBE]).

## 8. Worked examples (numbers are test expectations)
Precision: expectations below were computed with Python `decimal` at 40 digits from the fixture, shown to 6 decimals; implementation tests use `toBeCloseTo` with relative error `1e-9` (doubles, summation order). **Display rounding** (not applied inside the engine): USD amounts to 2 decimals, half away from zero, thousands separators; unit prices to 4 significant digits; percentages to 1 decimal; token quantities to 2 decimals.

### 8.1 Moving average on `fixtures/coingecko/wallet-trades-Hq48-30d.json` (16 trades, all on 2026-11-30)
Token: GROKTIMUS `569Mcff7sfW4C1JryZN67YUYjNfE6zMhX1Sx4co8pump`. One buy of 32,216,508.929771 for 79.943598569 SOL at 00:07, then 15 sells (mapped as `legOut` GROKTIMUS, `legIn` WSOL). The fixture is a stand-in for Helius events: `kind: buy` = `legIn` is the token; amounts come from `from_token_amount` / `to_token_amount`.
SOL price on 2026-11-30 (test injects it as the only point of the SOL series): arithmetic mean of the 16 per-row SOL USD prices (`price_from_in_usd` on the buy, `price_to_in_usd` on sells) = **71.366853475945643** (row range 70.3305 to 72.5804).

| # | UTC time | side | qty | USD (qty/SOL x 71.36685) | unit price | qty after | avgCost | realized |
|---|---|---|---|---|---|---|---|---|
| 0 | 00:07:00 | buy | 32,216,508.929771 | 5,705.323086 | 0.000177093151 | 32,216,508.929771 | 0.000177093151 | 0 |
| 1 | 08:00:57 | sell | 1,280,419.565225 | 1,332.966207 | 0.001041038612 | 30,936,089.364546 | 0.000177093151 | 1,106.212672 |
| 2 | 08:09:13 | sell | 1,192,873.186514 | 1,347.353833 | 0.001129502992 | 29,743,216.178032 | same | 1,136.104161 |
| 3 | 08:39:50 | sell | 1,180,818.55708 | 1,313.187965 | 0.001112099701 | 28,562,397.620952 | same | 1,104.073085 |
| 4 | 09:05:36 | sell | 983,895.667921 | 1,386.326512 | 0.001409017803 | 27,578,501.953031 | same | 1,212.085328 |
| 5 | 09:09:22 | sell | 1,048,570.679913 | 1,395.055139 | 0.001330435007 | 26,529,931.273118 | same | 1,209.360453 |
| 6 | 09:12:06 | sell | 1,102,130.712348 | 1,348.922060 | 0.001223922032 | 25,427,800.560770 | same | 1,153.742260 |
| 7 | 09:27:02 | sell | 1,006,084.154634 | 1,291.977876 | 0.001284164818 | 24,421,716.406136 | same | 1,113.807262 |
| 8 | 09:43:44 | sell | 1,254,393.203665 | 1,402.569597 | 0.001118125954 | 23,167,323.202471 | same | 1,180.425152 |
| 9 | 10:43:22 | sell | 888,186.673635 | 1,361.540946 | 0.001532944578 | 22,279,136.528836 | same | 1,204.249169 |
| 10 | 15:54:51 | sell | 1,665,213.147594 | 1,990.211853 | 0.001195169433 | 20,613,923.381242 | same | 1,695.314009 |
| 11 | 20:04:41 | sell | 928,141.647466 | 1,325.889218 | 0.001428541884 | 19,685,781.733776 | same | 1,161.521688 |
| 12 | 20:15:16 | sell | 1,000,529.101357 | 1,309.871483 | 0.001309178795 | 18,685,252.632419 | same | 1,132.684631 |
| 13 | 20:22:59 | sell | 1,105,500.808514 | 1,364.456024 | 0.001234242448 | 17,579,751.823905 | same | 1,168.679402 |
| 14 | 22:35:17 | sell | 1,012,740.259926 | 1,280.792901 | 0.001264680542 | 16,567,011.563979 | same | 1,101.443537 |
| 15 | 23:54:16 | sell | 1,148,573.680999 | 2,075.137614 | 0.001806708310 | 15,418,437.882980 | same | 1,871.733081 |

Check: avgCost = 5,705.323085413640756 / 32,216,508.929771 = 0.00017709315115. Row 1: `1,280,419.565225 * (0.001041038612 - 0.000177093151) = 1,106.2127`.
- **Realized total = 18,551.435892** (sum of column). Cost basis released = `16,798,071.046791 * avgCost` = 2,974.823335. Basis still held (remaining qty 15,418,437.882980 x avgCost) = **2,730.499751**. Ratio realized / cost of the buy = 3.2516x.
- **Unrealized** at the current price in `token-price-multi.json` (0.000635700776795526): value 9,801.512939, unrealized **7,071.013189**. Total PnL **25,622.449081**. Provenance of the current price: `onchain/simple/networks/solana/token_price`. No fee data in this fixture (CoinGecko rows have none): `feesPaidSol = 0` and `coverage.feesUnknown = true`.
- Cross-check variant (each row at its own price, same arithmetic): realized **18,554.424999**, remaining basis 2,733.599102. The 2.99 USD gap is the intraday SOL drift that the daily-close rule deliberately ignores; a test pins both so a future change to the SOL rule is visible.
- No sell exceeds holdings, so the opening rule is not exercised here (see 8.2).
- Counterfactual for these sells: **none**. `asOf = 2026-12-01`, sells on 2026-11-30: 1 day elapsed < `MIN_PARTIAL_DAYS` (reason `too-recent`); also only 3 day candles exist after graduation [PROBE] (R13).

### 8.2 Opening position, candle lookup and counterfactual on `ohlcv-day-WIF-page1.json` + `page2.json` (365 contiguous candles, 2025-12-02..2026-12-01)
The WIF series has `coingecko_coin_id: dogwifcoin`, meta quote wSOL; for this demo it is loaded as `denomination: 'usd'` (test passes the flag explicitly; the resolver itself is tested in 9). Synthetic ledger (labelled synthetic, only candles are real; sell prices are the day's close): wallet holds 10,000 WIF before 2026 with no buy in the year; sells 4,000 on 2026-09-01 and 6,000 on 2026-11-10.
- Opening price: candle 2026-01-01 exists, close **0.3006751972131781** (`exact`). Basis `basisKind: 'opening'`.
- Sell A, 2026-09-01, `P = 0.19458649647057474`: proceeds 778.345986, basis 1,202.700789, **realized -424.354803**.
- Sell B, 2026-11-10, `P = 0.1569160762186417`, 6,000 units: proceeds 941.496457, basis 1,804.051183, **realized -862.554726**. Realized total **-1,286.909529**; qty 0 after, no unrealized.
- Counterfactual A: window 2026-09-02..2026-10-01 (30 candles, complete since 2026-10-01 < 2026-12-01). Peak close **0.25589643697228653 on 2026-09-22** (`daysToPeak = 21`), ratio 1.315078, `missedUsd = 4,000 * (0.25589643697228653 - 0.19458649647057474) = 245.239762`. Qualifies (`>= 25` proceeds, ratio >= 1.2, missed >= 50): kind `missed`, it is the slide's ONE counterfactual.
- Counterfactual B: window is partial: candles 2026-11-11..2026-12-01 are 21 days, but `D+30 = 2026-12-10 > asOfDay`, so truncated at 2026-11-30 (20 candles, the 12-01 candle is today's). Peak 0.1547400056741688 (2026-11-11) < P: kind `neutral`; not `dodged` (last close above 0.5 P). The partial flag is shown ("window still open").
- Mirror (buy): buy 2026-03-05 at close 0.2142720872095527; window min close **0.16356239297418057 on 2026-03-10**, drop 23.7% < 50%: no mirror slide. Buy 2026-01-20 at 0.3290546511061114: min 0.2064401649451207 (2026-02-05), drop 37.3%: no slide. (Test for the positive branch uses an injected series.)
- Lookup demo on `ohlcv-day-dead-HOMELESS.json` (108 sparse candles): query 2026-01-12 -> `carried` from 2026-01-11 (ageDays 1, close 3.6991401118085148e-06); query 2026-03-01 -> carried from 2026-02-21 (ageDays 8 > 7) -> `unpriced no-candle-in-lookback`; query 2026-01-05 -> previous candle is 2025-12-26 (10 days) -> `unpriced`. **Opening price** for HOMELESS: no candle on 2026-01-01 (gap 2025-12-26..2026-01-11): first candle after is 2026-01-11, `substituteDay: '2026-01-11'`, close 3.6991401118085148e-06.
- Dead token: HOMELESS last candle with `volumeUsd >= 100` is **2026-01-17** (close 3.5375899573435e-06, volume 191.608503); later candles stay below $11. Sell at `P = 3.5375899573435e-06` on 2026-01-17 (synthetic): window 2026-01-18..2026-02-16 has only 6 candles (01-22, 01-24, 01-26, 01-27, 02-13, 02-15), none with volume >= 100, peak 2.9590062567553097e-06 < P, last close 2.00633577623239e-06 (-43.3%): kind **dodged**, `savedUsd = qty * (P - 2.00633577623239e-06)`. Death date shown = 2026-01-17.

## 9. Test list (vitest; `tests/pricing/*.test.ts`, `tests/metrics/pnl.test.ts`, `tests/metrics/counterfactual.test.ts`)
Fixtures: A = `wallet-trades-Hq48-30d.json`, W = `ohlcv-day-WIF-page1/2.json`, H = `ohlcv-day-dead-HOMELESS.json`, P = `token-price-multi.json`, M = `multi-hop-swap-rows.json`, B = `wallet-trades-bot-page1-trimmed.json`. `inline` = constructed in the test.
- `describe('priceSwap')`: `it('values a SOL-quoted swap with the SOL daily close', A)`; `it('pins USDC and USDT to 1.00 USD', inline)`; `it('values a token-token swap from both candles and flags a >25% disagreement', inline)`; `it('returns unpriced, never 0, when no leg can be priced', inline)`; `it('uses the trade day UTC date at 23:59:59 and 00:00:00 boundaries', inline)`.
- `describe('closeUsd lookup')`: `it('returns exact when the day exists', W)`; `it('carries the previous candle within 7 days and reports ageDays', H)`; `it('is unpriced at 8 days of gap', H)`; `it('never looks forward', H)`; `it('treats zero, negative and NaN closes as missing', inline)`; `it('SOL lookback is 3 days', inline)`; `it('converts SOL-denominated candles with the SOL price of the candle day', inline)`.
- `describe('resolveDenomination')`: `it('detects usd when close/ref is within 25% of 1', inline GROKTIMUS 0.00063 vs P 0.0006357)`; `it('detects sol when close x solUsd matches ref', inline)`; `it('returns unresolved with no reference or a mismatch', inline)`; `it('ignores meta.quote', W)`; `it('market_chart series are usd without a check', inline)`.
- `describe('moving average cost basis')`: `it('re-averages on each buy', inline 2 buys)`; `it('realizes sellQty x (price - avg) and keeps avg unchanged', A)`; `it('matches the 16-trade table to 1e-9 relative', A)`; `it('cross-check variant at per-row SOL prices gives 18554.424999', A)`; `it('resets avgCost to 0 when qty reaches 0', inline)`; `it('sells beyond held qty use the Jan 1 close as opening basis', W)`; `it('uses the first candle after Jan 1 and says so when Jan 1 has no candle', H)`; `it('excludes an unpriced opening remainder and counts it in notCounted.noBasis', inline)`; `it('values an airdrop at receipt-day close', inline)`; `it('keeps unpriced airdrop units out of realized, with zero-basis NOT applied, and reports a notCounted entry with reason', inline)`; `it('transfer_out moves basis without realizing', inline)`; `it('sums fees separately and leaves cost basis untouched', inline)`; `it('sorts by blockTime then signature', inline)`; `it('drops a duplicate signature', inline)`.
- `describe('unrealized and totals')`: `it('values remaining qty at the current token_price and never adds it to realized', A + P)`; `it('missing current price is unpriced not zero', inline)`; `it('marks positions under 1 USD as dust but keeps their realized PnL', inline)`; `it('picks biggest win and loss per token with their trades', inline)`; `it('has no biggest loss when nothing lost', A)`.
- `describe('counterfactual')`: `it('takes the max close in D+1..D+30 inclusive', W)`; `it('excludes the sell day candle', W)`; `it('partial window is truncated at the last full day and flagged', W)`; `it('too-recent below 7 days', A)`; `it('requires 25 USD proceeds', inline)`; `it('classifies missed only at ratio >= 1.2 and missed >= 50', W)`; `it('ranks the ONE counterfactual by largest missedUsd', inline)`; `it('falls back to the best dodged sell when nothing was missed', inline)`; `it('dead token with a short window is dodged, not zero-filled', H)`; `it('never treats a missing candle as 0', H)`; `it('mirror for buys uses min close and a 50% drop floor', inline)`; `it('unpriced series yields no-price-history', inline)`.
- `describe('edge cases')`: R1 `it('token with no candles falls back to swap implied price')`; R3 `it('rejects native SOL mint and treats WSOL as one asset')`; R4 `it('USDC and USDT are cash legs with no PnL line')`; R5 `it('SOL swaps produce no token PnL')`; R7 `it('a token with zero net delta in a tx yields no swap')`; R8 `it('multi-hop collapses to first-in last-out and ignores intermediate residue', M)`; `it('three significant mints is not a swap')`; R9 `it('accepts decimals 0, 6, 9 and rejects 13 or fractional decimals')`; R10 `it('rejects negative, zero, NaN and Infinity amounts without aborting the run')`; R12 `it('breaks ties by signature', B)`; R13 `it('pre-graduation buy is priced by the swap, no counterfactual')`.

## 10. Provenance (every output number; `lib/metrics/provenance.ts`)
```ts
interface Provenance { readonly source: 'coingecko' | 'coingecko+helius'; readonly endpoint: string; readonly method: string; readonly window: string; readonly notes?: readonly string[] }
```
- `realizedPnl`: `{ source: 'coingecko+helius', endpoint: 'helius getTransactionsForAddress + coins/solana/market_chart/range + (coins/{id}/market_chart/range | onchain/networks/solana/tokens/{mint}/ohlcv/day)', method: 'moving-average cost basis; SOL and USDC/USDT as cash legs; daily close prices; before network fees', window: '2026-01-01..2026-12-31 UTC (through <asOf>)' }`. Add notes `'opening balance valued at Jan 1'`, `'airdrop valued at receipt'` when used.
- `unrealizedPnl`: `endpoint: 'onchain/simple/networks/solana/token_price/{mints}'` (or the candle endpoint when `valuedAt: 'candle'`), `method: 'qty x current price - moving-average cost'`, `window: 'as of <asOf ISO>'`.
- `feesPaid`: `source: 'helius'`, `endpoint: 'getTransactionsForAddress (meta.fee)'`, `method: 'sum of lamports / 1e9; USD at SOL daily close (coins/solana/market_chart/range)'`, `window` as above.
- `counterfactual`: `endpoint` = the series' own `endpoint`, `method: 'max daily close in the 30 days after the sale vs. the price you sold at (window D+1..D+30 UTC, complete|partial)'`, `window: '<D+1>..<D+30>'`, notes carry the peak day and the series origin. Mirror: `'min daily close in the 30 days after the buy'`.
- `openingBalance`: `method: 'Jan 1 2026 daily close (or first candle after it, <date>)'`.
- `deathDate`: `method: 'last daily candle with volume >= $100 (DEATH_VOLUME_USD)'`, endpoint onchain ohlcv/day.
- Every provenance carries the attribution flag `attribution: 'Data by CoinGecko'` at render time (constant in one file, plan §10.4). A number with an unresolved denomination, unpriced input or partial window carries `notes` naming it; a slide with only unpriced inputs is suppressed, never softened (plan §5).
- Constants (single file `lib/pricing/constants.ts`): `LOOKBACK_DAYS=7`, `SOL_LOOKBACK_DAYS=3`, `OPENING_MAX_FORWARD_DAYS=30`, `CF_WINDOW_DAYS=30`, `MIN_SELL_USD=25`, `MIN_MISSED_USD=50`, `MIN_RATIO=1.2`, `MIN_PARTIAL_DAYS=7`, `DEATH_VOLUME_USD=100`, `DENOM_TOLERANCE=0.25`, `DUST_USD=1`, `STABLE_MINTS`.
