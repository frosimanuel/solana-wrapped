# Token deaths, v1 ("The Autopsy", lite)

A small public dataset of Solana token deaths, published at `/autopsy` and downloadable as
`public/data/token-deaths.v1.json` (JSON Schema: `public/data/token-deaths.v1.schema.json`).

Its job is to prove the product's promise on a surface anyone can check: no number without a source, and no source
without its limits. It is deliberately small. It is not a census of Solana tokens.

## Build

```
pnpm autopsy:build
```

`scripts/build-autopsy.ts` reads committed fixtures only (list in `lib/autopsy/load.ts`), runs the pure derivation in
`lib/autopsy/derive.ts`, validates it with the zod schema in `lib/autopsy/schema.ts`, and writes the JSON and the JSON
Schema. It reads no key and makes **zero provider calls** (`source.providerCalls` is the literal `0`).
`tests/lib/autopsy/derive.test.ts` fails if the committed JSON drifts from what the fixtures derive (only
`generatedAt` may differ).

## The rule

The repo's own death rule, unchanged (`lib/report/graveyard/death.ts`, constants in
`lib/report/graveyard/constants.ts`):

- **Candle**: one CoinGecko onchain day candle per token per UTC day, from
  `GET /onchain/networks/solana/tokens/{mint}/ohlcv/day`: `[unix seconds, open, high, low, close, volume]`, volume in
  USD. Days without trades have no candle.
- **Last trading day**: the last candle with volume of at least **$100** (`DEATH_VOLUME_USD`).
- **Dead**: at least **30** UTC days (`DEATH_SILENCE_DAYS`) passed between that day and the day the candles were judged.
- A token with no $100 candle at all is "dust", not dead.

The app adds one adjustment on screen: a death date is never shown before the wallet's own last trade
(`lib/report/consistency.ts`). That adjustment is an inference from wallet activity, not an observation of the
token's market. **This dataset never applies it.** A token where it would change the date is left out (see below).

## Sources and evidence tiers

Every row carries `evidence`:

| `evidence` | What it means | Rows |
|---|---|---|
| `candles` | The rule was re-run by `pnpm autopsy:build` on raw CoinGecko day candles committed in `fixtures/coingecko/`, judged as of the capture day (`observedAsOf`, 2026-12-01). | 3 |
| `baked-report` | The rule ran on real CoinGecko day candles during the demo bake of 2026-12-04 (commit `5b4932f`), and the bake stored the date in `fixtures/report/<wallet>.json`. The candles were not committed, so `peakVolumeUsd` is `null`. | 9 |

Why the baked dates count as observed: the bake ran before the own-last-trade adjustment existed (added 2026-12-09,
commit `8f0c857`). At that time the pipeline wrote `status.diedOn` straight from `deathDate()` and listed only
`status === "dead"` tokens in the graveyard section (`lib/report/stages/assemble.ts` at `5b4932f`). No later commit
changed a graveyard `deathDate` in those fixtures. As a cross-check, the two tokens in both tiers (Art, ÜBERCAT)
give the same date from the committed candles as the bake recorded: 2026-10-03. If two observations of one token
ever disagree, the build throws instead of choosing one.

## Fields

| Field | Meaning |
|---|---|
| `mint` | The token mint. |
| `symbol` | The ticker as the source gave it. The page masks slurs at display (D-061); the data keeps the source text. |
| `name` | `meta.base.name` from the committed OHLCV response; `null` for baked-report rows (the bake stored no name). |
| `lastTradingDay` | The last UTC day with a $100+ volume candle: the death date. |
| `firstSeenDay` | The earliest of the token's first committed candle and any demo wallet's proven trade day. |
| `daysLived` | `lastTradingDay − firstSeenDay` in whole days. A **lower bound**. |
| `peakVolumeUsd` | Highest day-candle volume (USD) in the committed candles; `null` when the candles are not committed. |
| `observedAsOf` | The day the rule was judged (capture day or bake day). |
| `observedIn` | How many of the 4 demo wallets' baked reports list the token in their graveyard. |
| `evidence` | `candles` or `baked-report`, above. |

`excluded[]` lists every token left out, with its reason, count and mints.

## What was left out (v1)

| Reason | Count | Detail |
|---|---|---|
| `death-date-before-a-wallet-trade` | 1 | `dood` (`4pzu…pump`): candle death 2026-05-03, but the demo wallet's first trade was 2026-05-04. The app would show the inferred date; we publish neither. |
| `synthetic-demo-token` | 3 | Placeholder mints (`DemoMint1111…`) in `fixtures/report/demo-report.json`, the slide-deck demo. Not real tokens. |
| `not-dead-as-of-capture` | 1 | WIF: $100+ days right up to the capture day. |

Result: **12 tokens published, 5 left out.**

## What this dataset cannot say

- **Survivorship.** The tokens here are the ones four demo wallets happened to trade (plus HOMELESS, captured by an
  earlier probe of another wallet; `observedIn: 0`). It is not a sample of Solana tokens. It says nothing about how
  often tokens die, how fast, or which kinds.
- **Unobserved tokens.** A token none of these wallets traded was never checked. Within a wallet, only its 25
  most-traded tokens by USD were priced and judged (`GRAVEYARD_TOKEN_CAP`).
- **No history before first sighting.** `daysLived` starts at the first committed candle or the first demo-wallet
  trade. A token may be much older than it reads. Graduated pump.fun tokens have no candles before graduation, so their
  bonding-curve days are not counted at all.
- **Death is a snapshot.** It is judged as of the capture or bake day. A token can trade again later (the app calls
  that a zombie); this file does not follow it.
- **Thin volume is not zero volume.** HOMELESS had candles until 2026-11-24, but every one after 2026-01-17 was under
  $100, so under the rule it died on 2026-01-17.
- **Peak volume is partial.** It is the highest day in the committed candles, which is the token's whole candle
  history only where the fixture holds fewer candles than one call returns (~183 per call).
- **Names are missing** for baked-report rows. We did not look them up: that would be a provider call.

## Versioning

`schemaVersion: 1`. Adding an optional field keeps v1. Renaming, removing or changing the meaning of a field, or changing
the rule, ships `token-deaths.v2.json` next to v1.
