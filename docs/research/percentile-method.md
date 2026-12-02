# Percentile method

How the "How you compare" slide ranks a wallet, and what the sample behind it is. Written 2026-12-02 for lane `percentile-swap`.

## What the slide says

Nothing today. D-036 (2026-12-02) added rule B4, which drops wallets whose average trade is under $1. It left 59 wallets,
under `MIN_SAMPLE_SIZE` (100), so the slide, its punchline and every ranking sentence are hidden. The slide is also hidden when
the sample method is `placeholder`. It comes back on its own once a larger sample passes B1 to B4.

With 100 or more wallets it reads "Ranked against {N} Solana wallets we sampled on {date} from CoinGecko pool trades." N and the
date are read from the report (which copies them from the artifact), never typed into code. The Method drawer lists the artifact
caveats in plain words.

## Artifact

| Field | Value |
|---|---|
| File | `data/percentile-sample.json` (tracked). Rebuilt offline by lane 22 from the cached run in `data/cache/sampler` (gitignored, 0 network calls) |
| method | `coingecko-wallet-trades-v1` |
| sampleSize | 59 (300 before rule B4) |
| collectedAt | 2026-12-02 |
| asOf | 2026-12-01 |
| window | 2026-01-01 to 2026-12-01 |
| sampleSetSha256 | `69cf3b2239aba95cbff2dac3b0936d74d45b50aa35373cc3a598bf4648e847ac` |
| scriptGitSha | `8199f36` |
| Metrics | `trades`, `distinctTokens`, `volumeUsd` (59 values each), `deadTokenPct` (59 values) |

The hash is over the sampled wallet set, not the file, so it identifies the wallets that were measured.

## Counts kept and dropped

Seeds 5,700 pool-trade rows from 40 pools (top, mid, trending, new) gave 900 candidate wallets. 527 were probed
(`wallet-trades`: 5,551 live calls in the original run; the rebuild reads 5,552, all from the cache), then:

- 155 dropped as bots by rule B1, 51 by B2, 12 by B3 (218 in total).
- 9 dropped as inactive (under `ACTIVE_MIN_TRADES`).
- 241 dropped by rule B4 (average trade under $1, fully fetched rows only): 107 under $0.05, 65 from $0.05 to $0.20,
  68 from $0.20 to $0.50, 1 at about $0.51. The next wallet up averages about $1.11.
- 59 kept. 527 - 218 - 9 - 241 = 59.
- 1 of the kept wallets was read only partially (very heavy activity), so its numbers are lower bounds.
- `deadTokenPct` exists for 59 wallets. Token OHLCV: 627 live calls in the original run, under `TOKEN_CALL_CAP`; the rebuild
  reads 599, all from the cache.

## Constants (from the artifact `counts.constants`)

`ACTIVE_MIN_TRADES` 10, `BOT_ROWS_WINDOW_HOURS` 24, `BOT_PAGE_ROWS` 300, `BOT_UNIQUE_TOKENS_PER_DAY` 40,
`BOT_ROUNDTRIP_SECONDS` 60, `BOT_ROUNDTRIP_SHARE` 0.3, `BOT_ROUNDTRIP_MIN_BUYS` 10, `BOT_DUST_AVG_TRADE_USD` 1, `SAMPLE_CALL_CAP` 25, `SAMPLE_RPS` 3,
`TOKEN_CALL_CAP` 8000, `DEATH_VOLUME_USD` 100, `DEATH_SILENCE_DAYS` 30, `GRAVEYARD_TOKEN_CAP` 25.
Slide side: `MIN_SAMPLE_SIZE` 100, `TOP_PHRASE_MAX` 25.

## Ranking

Mid-rank percentile: `pct = 100 * (count(x < v) + 0.5 * count(x == v)) / N` over the sorted sample (`lib/report/percentile/rank.ts`).
Shown as `topPct = clamp(round(100 - pct), 1, 100)`. `rankText` gives one phrasing everywhere (hero, rows, card chip):
"Top X%" up to 25, otherwise "Ahead of N%" (N = 100 - X), and "Ahead of under 1%" at the very bottom.

## Caveats shown to the user when the slide is visible (verbatim from the artifact)

1. Active wallets only: we sampled wallets that traded recently in large, trending and new pools, so this is not all of Solana.
2. Counts only trades CoinGecko sees; it misses pump.fun bonding-curve swaps, so the sampled wallets are undercounted.
3. Obvious bots are removed, including wallets whose average trade is under $1 (dust); some remain.
4. 1 wallets with very heavy activity were read only partially, so their numbers are lower bounds and your rank may be overstated.

Caveats 2 and 4 both push the sample down, so a user's rank can read higher than it would against complete data.
The user's own trades come from Helius, which sees the pump.fun swaps CoinGecko misses; this asymmetry is the same overstatement risk.

## Baked reports

`lib/report/percentile/refresh-fixture.ts` recomputes a report's percentile section, `extras.percentileBars`,
`extras.percentileCollectedAt` and the two `percentile.*` metrics from the fixture's own totals plus the artifact (offline, pure).
With the 59-wallet sample (D-036) it removes all of that from the three baked reports, so none of them shows a rank. The ranks
an earlier version of this page listed came from the 300-wallet sample and are withdrawn.
Caveats are shown only when the report's method and N match the committed artifact.
