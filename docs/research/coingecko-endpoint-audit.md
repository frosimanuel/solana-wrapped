# CoinGecko endpoint audit

Date 2026-12-15, branch `cg/depth`. Every endpoint the app calls, who calls it, what it costs per baked wallet, what it
produces and where a user sees it. Call counts are quoted from `fixtures/report/<address>.meta.json` (`byStage`, baked
2026-12-04). Base `https://pro-api.coingecko.com/api/v3`. One call is one credit on the Analyst plan (the dashboard is the
authority; no credit headers exist). The client is `CoinGeckoClient` in `lib/clients/coingecko.ts`.

## 1. Runtime: the report pipeline (per wallet, one job)

| Endpoint | Client method | Caller | Produces (Report field) |
|---|---|---|---|
| `coins/solana/market_chart/range` | `getSolDailyUsd` | price stage, `lib/report/stages/pipeline.ts` | SOL/USD daily series: swap valuation, `extras.solYear`, `extras.solStory` |
| `onchain/simple/networks/solana/token_price/{mints}` (`{mint}` for one) | `getTokenPrices` | price stage, `pipeline.ts`, 100 mints per call | today's price per mint: unrealized PnL, holdings value, dead-token flag (`null` price) |
| `onchain/networks/solana/tokens/{mint}/ohlcv/day` | `getTokenDayCandleHistory` (up to 3 pages) | price stage, `pipeline.ts` | daily USD candles: cost basis, realized PnL, `extras.counterfactuals`, `extras.graveyardDetails` and the graveyard section death dates, `coverage.tokensPriced/tokensFailed` |
| `onchain/networks/solana/tokens/{mint}/info` | `getTokenInfo` | metrics stage, `pipeline.ts` | symbols for named tokens, `extras.tokenFacts` (categories, holders, `graduatedAt`) |
| `onchain/networks/solana/tokens/{mint}/top_traders` | `getTopTraders` | `lib/report/stages/market-extras.ts`, only when the wallet has a win | `extras.peerBest` |
| `onchain/wallets/{address}/balances` | `getWalletBalances` | `market-extras.ts`, only for thin or mostly-unrealized wallets | `extras.holdings` |
| `onchain/networks/solana/tokens/{mint}/pools` (new today) | pool lookup in `coingecko.ts` | price stage, long-tail fallback | the pool to read candles from |
| `onchain/networks/solana/pools/{pool}/ohlcv/day` (new today) | pool candles in `coingecko.ts` | price stage, fallback for days the token series lacks (pre-graduation pump.fun, tokens with no token-level series) | priced days merged into the same series; `coverage.tokensPoolFilled` (optional, reports baked before 2026-12-15 omit it) |

`getCoinDailyUsd` (`coins/{id}/market_chart/range`) is in the interface but has no caller outside tests.
`getWalletPnl` (`onchain/wallets/{address}/pnl`) is called only by `scripts/scout-pnl.ts:14`, never in a report.
View time makes no CoinGecko call: every page reads a stored report. The Report holds no coin ids or image URLs.

## 2. Real calls per baked wallet (`byStage`, quoted)

| Wallet | price: SOL range | price: token_price | price: ohlcv/day | metrics: info | metrics: top_traders | other CoinGecko | CoinGecko total |
|---|---|---|---|---|---|---|---|
| mihao `5FZfE9…` | 1 | 1 | 125 | 8 | 1 | 0 | 136 |
| `28K7hJ…` | 1 | 1 | 24 | 7 | 1 | 0 | 34 |
| `FKeyMd…` | 1 | 1 | 20 | 3 | 0 | 0 | 25 |
| `HfzGPZ…` | 1 | 1 (`token_price/{mint}`) | 2 | 1 | 0 | `onchain/wallets/{mint}/balances`: 1 (family label as recorded) | 6 |

Helius is the rest of each wallet's calls (52, 18, 17, 16 respectively). The 2026-12-04 bakes predate the two pool
endpoints, so their counts are 0 until a re-bake.

## 3. mihao: what "60 of 161" means

On `5FZfE9…`: `coverage.tokensRequested` = 161, `tokensPriced` = 60, `tokensFailed` = 0, `pricingBudgetHit` = true.
`MAX_PRICED_MINTS = 60` in `lib/report/stages/pipeline.ts` caps how many mints go to CoinGecko. The other 101 tokens
were never sent. CoinGecko priced 60 of the 60 it was asked for (0 failed). The gap is our per-wallet call budget, not
CoinGecko coverage. 125 `ohlcv/day` calls for 60 tokens is the paging (up to 3 pages each). The receipt's Data sources
block states this from those same four fields.

## 4. Build and bake time

| Where | Endpoints | Notes |
|---|---|---|
| `scripts/demo-bake.ts`, `lib/report/demo-bake.ts:5` | same as section 1, with a per-wallet cap | spends credits; writes the fixtures and `.meta.json` above |
| `lib/report/percentile/sampler/api-live.ts:8` (driven by `scripts/sample-wallets.ts`) | `trending_pools`, `new_pools`, `pools?sort=h24_volume_usd_desc`, `pools/{pool}/trades`, `wallets/{wallet}/trades` (300 rows, 29-day windows), `tokens/{mint}/ohlcv/day?limit=365&include_inactive_source=true` | all under `onchain/networks/solana`; builds the percentile sample behind `extras.percentileBars` |
| `scripts/scout-wallets.ts` (`CG_BASE` at `:650`) | `wallets/{wallet}/trades`, `tokens/{mint}/ohlcv/day`, `tokens/{mint}/info` | scouting demo wallets, not shipped |
| `scripts/compare-coverage.ts:23` | `wallets/{address}/trades` | measured the wallet-trades gaps that led to Helius (D-006, D-009) |
| `scripts/scout-pnl.ts` | `wallets/{address}/pnl` | probe only |
| `scripts/probe-coingecko.sh`, `scripts/mcp-coingecko.sh` | probes and the MCP server | research tooling |
| `lib/autopsy/load.ts:15` | none: reads committed OHLCV captures in `fixtures/coingecko/` (2026-12-01) | `/autopsy` makes no live call |

Wallet trades is deliberately not a runtime source: it misses part of pump.fun and Jupiter flow, so Helius builds the
trade list (see `docs/research/why-both.md`).

## 5. Where the numbers show up

All surfaces read a stored Report, so they inherit the endpoint behind each field.

| Report field | Endpoint | Surfaces |
|---|---|---|
| swap prices, realized PnL, totals | `ohlcv/day` + SOL range | deck slides (`lib/slides/*`), receipt amounts (`lib/receipt/build.ts`), share card (`lib/card/share-payload.ts`), `/books` ledger (`lib/ledger/build.ts`, `books.ts`), `/vs` (`lib/versus/compare.ts`) |
| `extras.counterfactuals` (missed, dodged) | `ohlcv/day` | deck (`lib/slides/view-model.ts`, `archetype.ts`), share card, receipt |
| graveyard death dates | `ohlcv/day` | deck graveyard slide, receipt section; `/autopsy` uses the committed captures |
| `extras.solYear`, `solStory` | SOL range | deck (`lib/slides/beats/solyear.ts`, `solmoments.ts`), receipt series, `/books` SOL column |
| `extras.holdings` | `balances` (or `token_price` for held mints) | deck (`beats/held.ts`), share card, `/books` |
| `extras.peerBest` | `top_traders` | referenced by `lib/slides/deck-shape.ts:140` and `beats/shared.ts:129` |
| `extras.tokenFacts` | `info` | captured in the Report and counted by `deck-shape.ts:142`; no screen prints it yet (schema comment: "capture only") |
| `coverage.*` | all price calls | receipt coverage line, limits and Data sources block; `/books` coverage list (`books.ts:158`) |
| `coverage.tokensPoolFilled` | pool endpoints | Data sources block (shows the two pool rows only when above 0) |

There is no `/api/mcp` route in `app/api` on this branch (`mint`, `receipt`, `report`, `share`), so nothing to list there.
Attribution ("Powered by CoinGecko API" from `lib/content/attribution.ts`) sits on every data surface.
