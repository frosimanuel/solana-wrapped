# Percentile method

How the "How you compare" slide ranks a wallet, and what the sample behind it is. Written 2026-12-02 for lane `percentile-swap`.

## What the slide says

"Ranked against 300 Solana wallets we sampled on December 2 from CoinGecko pool trades." N and the date are read from the
report (which copies them from the artifact), never typed into code. The Method drawer lists the artifact caveats in plain words.
The slide is hidden when the sample method is `placeholder` or N is under `MIN_SAMPLE_SIZE` (100).

## Artifact

| Field | Value |
|---|---|
| File | `data/percentile-sample.json` (tracked). Source: `data/cache/percentile-sample.local-300.json` (gitignored), validated with `sampleSchema` before the copy |
| method | `coingecko-wallet-trades-v1` |
| sampleSize | 300 |
| collectedAt | 2026-12-02 |
| asOf | 2026-12-01 |
| window | 2026-01-01 to 2026-12-01 |
| sampleSetSha256 | `8ea59f52c85f6b8c1dc12588fcd03de06fb545e6fa816f798490bf50917925b2` |
| scriptGitSha | `fb25992` |
| Metrics | `trades`, `distinctTokens`, `volumeUsd` (300 values each), `deadTokenPct` (296 values) |

The hash is over the sampled wallet set, not the file, so it identifies the wallets that were measured.

## Counts kept and dropped

Seeds 5,700 pool-trade rows from 40 pools (top, mid, trending, new) gave 900 candidate wallets. 527 were probed
(`wallet-trades` calls, 5,551 in total), then:

- 155 dropped as bots by rule B1, 51 by B2, 12 by B3 (218 in total).
- 9 dropped as inactive (under `ACTIVE_MIN_TRADES`).
- 300 kept. 527 - 218 - 9 = 300.
- 5 of the kept wallets were read only partially (very heavy activity), so their numbers are lower bounds.
- `deadTokenPct` exists for 296 wallets; 627 token OHLCV calls were made, under `TOKEN_CALL_CAP`.

## Constants (from the artifact `counts.constants`)

`ACTIVE_MIN_TRADES` 10, `BOT_ROWS_WINDOW_HOURS` 24, `BOT_PAGE_ROWS` 300, `BOT_UNIQUE_TOKENS_PER_DAY` 40,
`BOT_ROUNDTRIP_SECONDS` 60, `BOT_ROUNDTRIP_SHARE` 0.3, `BOT_ROUNDTRIP_MIN_BUYS` 10, `SAMPLE_CALL_CAP` 25, `SAMPLE_RPS` 3,
`TOKEN_CALL_CAP` 8000, `DEATH_VOLUME_USD` 100, `DEATH_SILENCE_DAYS` 30, `GRAVEYARD_TOKEN_CAP` 25.
Slide side: `MIN_SAMPLE_SIZE` 100, `TOP_PHRASE_MAX` 25.

## Ranking

Mid-rank percentile: `pct = 100 * (count(x < v) + 0.5 * count(x == v)) / N` over the sorted sample (`lib/report/percentile/rank.ts`).
Shown as `topPct = clamp(round(100 - pct), 1, 100)`. `rankText` gives one phrasing everywhere (hero, rows, card chip):
"Top X%" up to 25, otherwise "Ahead of N%" (N = 100 - X), and "Ahead of under 1%" at the very bottom.

## Caveats shown to the user (verbatim from the artifact)

1. Active wallets only: we sampled wallets that traded recently in large, trending and new pools, so this is not all of Solana.
2. Counts only trades CoinGecko sees; it misses pump.fun bonding-curve swaps, so the sampled wallets are undercounted.
3. Obvious bots are removed; some remain.
4. 5 wallets with very heavy activity were read only partially, so their numbers are lower bounds and your rank may be overstated.

Caveats 2 and 4 both push the sample down, so a user's rank can read higher than it would against complete data.
The user's own trades come from Helius, which sees the pump.fun swaps CoinGecko misses; this asymmetry is the same overstatement risk.

## Baked reports

`lib/report/percentile/refresh-fixture.ts` recomputes a report's percentile section, `extras.percentileBars`,
`extras.percentileCollectedAt` and the two `percentile.*` metrics from the fixture's own totals plus the artifact (offline, pure).
Applied to the FKey and 28K fixtures on 2026-12-02: FKey is Top 18% (volume), 28K is Top 16% (volume). Punchlines and
`bestMoment` in those fixtures were not re-picked; a re-bake (`pnpm demo:bake`) does that.
Caveats are shown only when the report's method and N match the committed artifact.
