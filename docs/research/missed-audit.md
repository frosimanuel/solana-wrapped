# Missed counterfactual audit

Question: the seller-first scout (`scripts/scout-wallets.ts`, commit 6659ff5) selects wallets that sold a rising
token at a peak of at least 3x their average sell price, yet no wallet shows a "missed" counterfactual of at least
3x within 30 days through the real engine. Best reading so far: `44S7K1pt...5RADa45`, 1.8x, $76.

Scope: read-only audit, nothing fixed. 0 Helius calls, 0 CoinGecko calls (all OHLCV and trade responses replayed
from `data/cache/scout/http/*.json`; a cache-only fetch shim returned 404 for anything uncached).

## Method and provenance

- In-band sellers: the 7 entries of `data/cache/scout/sellers.json` (`{address, mints, bestRatio}`). Derived lifetime
  average sell price = seed `peakHigh` / `bestRatio` (scout `sellerRatio`, `scripts/scout-wallets.ts`).
- Each wallet was replayed through the real pipeline (`lib/report/demo-bake.ts` `runLivePipeline`, price stage in
  `lib/report/stages/pipeline.ts`) with Helius and CoinGecko served from the scout cache. Cache key is
  `sha256("<provider>|<url, Helius query stripped>|<body>")`. The Helius body carries `lte = now`, so the original
  timestamps were recovered by brute-force hashing and `Date.now` patched. asOf of every replay is about
  2026-12-02T02:2x UTC (computation: patched clock, driver output `out/*.json` in the session scratchpad).
- "Engine" columns are the pipeline's own `counterfactuals` and `notQualified` output. "What-if" columns are my
  own recomputation from the cached daily candles: window = sellDay+1 to asOfDay-1, candles with volume >= 100 USD
  (`DEATH_VOLUME_USD`), peak = highest daily close (the engine rule), plus the highest daily high as a variant.
  Candles: the seed token OHLCV responses in `data/cache/scout/http/` (PUMPCHAN `Fo2HAw...`, 7 candles from
  2026-11-26; geeg `FFGY...`, 3 candles from 2026-11-30).
- Engine constants (`lib/report/pricing/constants.ts`, `counterfactual.ts`): `CF_WINDOW_DAYS` 30,
  `MIN_PARTIAL_DAYS` 7, `MIN_SELL_USD` 25, `MIN_RATIO` 1.2, `MIN_MISSED_USD` 50, `DEATH_VOLUME_USD` 100.

## Per wallet result

| Wallet | Seed token | Scout bestRatio | Engine sells of the seed | Engine result |
|---|---|---|---|---|
| 9B2jqR | PUMPCHAN | 4.04 | 8 (2026-11-29 to 12-01) | all `too-recent` |
| D7GNSm | PUMPCHAN | 3.91 | 8 (11-27 to 12-01) | all `too-recent` |
| Fk42KR | PUMPCHAN | 4.39 | 10 (11-26 to 12-01) | all `too-recent` |
| 9jZcMX | PUMPCHAN | 3.94 | 6 (11-27 to 12-01) | all `too-recent` |
| G5L1CE | geeg | 3.62 | 12 (all 11-30) | all `too-recent` |
| 44S7K1 | geeg | 3.60 | 1 (12-01 12:32, 8.109e-5, $793.62) | `no-price-history` |
| HXG18X | geeg | 3.19 | 0 | geeg absent from ledger and perToken |

Total: 45 engine sells checked on 6 wallets, plus 1 wallet whose seed sell never reached the engine = 46 checks.

## Per sell table (what-if, close-based, with the high variant)

Sell date, price (USD per token) and proceeds come from the replayed trade list. Age = days from sell to asOf.
"Close" = peak close / sell price and missed USD; "High" = peak daily high / sell price. Peak day is in brackets.

| Wallet | Sell date | Age d | Price | Proceeds | Engine | What-if close | What-if high |
|---|---|---|---|---|---|---|---|
| 9B2j | 11-29 | 3 | 0.01039 | $1405 | too-recent | 2.16x, $1636 [11-30] | 3.09x |
| 9B2j | 11-29 | 3 | 0.01163 | $1414 | too-recent | 1.93x, $1319 | 2.76x |
| 9B2j | 11-29 | 3 | 0.02109 | $2810 | too-recent | 1.07x, $186 | 1.52x |
| 9B2j | 11-29 | 3 | 0.02007 | $190 | too-recent | 1.12x, $23 | 1.60x |
| 9B2j | 11-30 | 2 | 0.02560 | $3556 | too-recent | 0.06x | 0.94x |
| 9B2j | 12-01 x3 | 1 | 0.0077, 0.0043, 0.0025 | $361, $577, $2159 | too-recent | no window candle | none |
| D7GN | 11-27 | 5 | 0.01542 | $154 | too-recent | 1.46x, $70 | 2.08x |
| D7GN | 11-28 | 4 | 0.01630 | $107 | too-recent | 1.38x, $41 | 1.97x |
| D7GN | 11-28 | 4 | 0.01303 | $253 | too-recent | 1.73x, $184 | 2.46x |
| D7GN | 11-28 | 4 | 0.01296 | $409 | too-recent | 1.74x, $301 | 2.48x |
| D7GN | 11-29 | 3 | 0.01591 | $2810 | too-recent | 1.41x, $1161 | 2.02x |
| D7GN | 11-30 | 2 | 0.02816 | $3555 | too-recent | 0.05x | 0.85x |
| D7GN | 12-01 x2 | 1 | 0.0125, 0.0020 | $2457, $1726 | too-recent | no window candle | none |
| Fk42 | 11-26 | 6 | 0.001561 | $55 | too-recent | 14.41x, $736 | 20.56x |
| Fk42 | 11-26 | 6 | 0.001371 | $191 | too-recent | 16.40x, $2941 | 23.41x |
| Fk42 | 11-29 | 3 | 0.01301 | $1378 | too-recent | 1.73x, $1005 | 2.47x |
| Fk42 | 11-29 | 3 | 0.01539 | $2810 | too-recent | 1.46x, $1296 | 2.09x |
| Fk42 | 11-29 | 3 | 0.02169 | $5620 | too-recent | 1.04x, $209 | 1.48x |
| Fk42 | 11-30 x2 | 2 | 0.0229 | $305, $157 | too-recent | 0.06x | 1.05x |
| Fk42 | 12-01 x3 | 1 | 0.0034, 0.0014, 0.0014 | $1801, $364, $398 | too-recent | no window candle | none |
| 9jZc | 11-27 x2 | 5 | 0.01056, 0.01051 | $317, $273 | too-recent | 2.13x $358, 2.14x $311 | 3.04x, 3.05x |
| 9jZc | 11-29 | 3 | 0.01551 | $2810 | too-recent | 1.45x, $1264 | 2.07x |
| 9jZc | 11-29 | 3 | 0.01881 | $2108 | too-recent | 1.20x, $412 | 1.71x |
| 9jZc | 12-01 x2 | 1 | 0.0147, 0.0046 | $1419, $4575 | too-recent | no window candle | none |
| G5L1 | 11-30 | 2 | 1.42e-5 | $106 | too-recent | 3.59x, $274 [12-01] | 10.56x |
| G5L1 | 11-30 x11 | 2 | 9.1e-5 to 1.78e-4 | $78 to $158 | too-recent | 0.29x to 0.56x | 0.84x to 1.65x |
| 44S7 | 12-01 | 1 | 8.109e-5 | $794 | no-price-history | no window candle | none |

Source: what-if computed from the cached OHLCV and the replay's sells (`whatif.py` in the session scratchpad,
not committed; rerunnable from the cache).

## Classification of the gap

Counts are per sell (46 checks). Each sell gets one primary cause.

| Cause | Sells | Evidence |
|---|---|---|
| (a) peak after the 30-day window | 0 | Seeds are 1 to 7 days old; no window can be shorter than the data. |
| (b) close vs intraday high | 0 primary, contributes broadly | Scout uses the max daily HIGH (`peakHigh`), engine uses the max daily CLOSE. On the PUMPCHAN wallets high/close is about 1.4x (e.g. 3.09x high vs 2.16x close for 9B2j). |
| (c) volume floor dropped the peak | 0 | Not observed: the what-if applied the 100 USD volume floor and still found a peak for all 34 scorable sells (volume of dropped candles not inspected). |
| (d) sell missing from Helius list | 1 (HXG1, unconfirmed) | geeg is absent from the replayed ledger and perToken. Cause not provable from cache; open question below. |
| (e) pricing, USD or denomination | 0 | Candles are USD by default (CLAUDE.md probe 2). |
| (f) discovery peak before sell / different average | 0 primary, contributes on all | Scout ratio is peak / LIFETIME average sell price (`top_traders.average_sell_price_usd`), with no ordering between peak and sell. It does not identify any single sell. |
| (g) real engine bug | 1 (44S7) | G1 below. |
| New: engine `too-recent` gate (`MIN_PARTIAL_DAYS` = 7) | 44 | Every PUMPCHAN and geeg sell of the 5 wallets is under 7 days from asOf. |

44 + 1 + 1 = 46.

### New cause: seed tokens are days old, so the 7-day gate fires first

A rising-token seed is by construction recent. Seeds have 3 to 7 candles, so every sell is 1 to 6 days old at asOf.
`counterfactual.ts` requires a full 30-day window, or at least `MIN_PARTIAL_DAYS` = 7 days since the sale, otherwise
reason `too-recent`. Result: 44 of 45 sells cannot be scored at all, so the engine cannot show a 3x on them.

Counterfactual what-if (gate removed, rest of the engine rule kept): 34 of the 44 sells have a window candle.
Close-based, only 3 reach 3x: Fk42 two sells (14.41x $736, 16.40x $2941; both 6 days old, one day under the gate) and
G5L1 one sell (3.59x, $274; an outlier price 1.42e-5 vs the wallet's 1.2e-4 to 1.8e-4 range). With the intraday high,
6 reach 3x. The large majority of the in-band sellers' sells sit at 1.0x to 2.2x close-based.

### G1: priced-mint cap ranks by event count, not value (engine bug, 44S7)

`MAX_PRICED_MINTS` = 60 (`lib/report/stages/pipeline.ts:39`) and `chooseMints` (`:274`) rank mints by event count.
44S7 has 102 tokens; the series map has exactly 60. geeg is rank 1 by tradedUsd ($1,634.5) but not among the 60 most
traded by count, so it got no series and its $794 sell became `no-price-history`. 20 of the top 25 mints by USD have
a series, so the cap drops high-value tokens that were traded few times. Test: `tests/lib/report/pricing/missed-audit.test.ts`
(`it.fails`, passes as an expected failure while the bug exists).
**Fixed in `5149fb1`** (D-030): `chooseMints` ranks by traded USD (cash leg of each swap), then count, then mint;
the test is now a plain `it`.

Note: even if geeg had been priced, the 12-01 sell is 1 day old and would still be `too-recent`.

## Verdict

Mix, leaning on expected rarity plus a scout design flaw, not an engine under-detection of real 3x misses:

1. The scout's 3x is peak high versus lifetime average sell price. It does not check that the peak came after a sell,
   and it picks tokens that are days old. The engine then cannot score sales under 7 days old. So the two filters
   are mutually exclusive on fresh seeds.
2. When the gate is lifted the engine does find large misses (Fk42: 14x to 16x), so it is not blind. Genuine 3x
   close-based misses among all those sells are rare: 3 of 34 scorable what-if sells.
3. One real engine bug (G1) loses high-value sells on wallets with more than 60 traded tokens.

## What I would change, in order

1. Scout criterion (`scripts/scout-wallets.ts`, `sellerRatio` and `aggregateSellers`): require a sell at least 7
   (better 30) days before asOf, the peak after that sell, and compare against that sell's price, not the lifetime
   average. Without this the scout keeps picking wallets the engine must reject.
2. Engine: `chooseMints` at `lib/report/stages/pipeline.ts:274` should rank by tradedUsd (or take the union of top
   by count and top by USD); `MAX_PRICED_MINTS` at `:39` stays. Consider lowering `MIN_PARTIAL_DAYS`
   (`lib/report/pricing/constants.ts`) only if the product wants fresh-token regrets; that is a product decision.

## Open questions

- HXG1 geeg sell missing from the trade list: needs a Helius `getTransactionsForAddress` check on geeg
  (`FFGY...`) for that wallet. No Helius calls were allowed in this lane. Possible causes: pump.fun bonding-curve swap
  missing from the parsed list (CLAUDE.md data layer facts), or the sell is outside the fetched month buckets.
- 5 non-seed mints on the PUMPCHAN wallets had no cached OHLCV (assumed 404, not cached by design); they do not
  affect the seed-token conclusions.

## Out of scope observations

- Fk42's two 11-26 sells are 6 days old, exactly one day below the 7-day line; a boundary effect.
- The scout stores no per-sell data, so its results cannot be audited per sell without replaying the pipeline.
