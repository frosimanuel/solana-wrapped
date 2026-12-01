# Why CoinGecko and Helius together

This document is a deliverable for the CoinGecko API team and the hackathon judges. It records, feature by feature, what CoinGecko's Solana on-chain endpoints gave a wallet-year-in-review product, where they fell short, what Helius fills in, and what we would want from CoinGecko.

Status: CoinGecko facts verified by probe on 2026-12-01 (84 calls, Analyst plan); Helius facts from docs, probe pending.

Thesis: Helius is the transaction truth for one wallet, CoinGecko is the price truth over time and the market context.

Sources: `docs/research/coingecko-probe-2026-12-01.md` (cited as "probe"), `docs/research/helius-api.md` (cited as "helius-api"), `CONTEXT.md`.

## Feature → data source map

| Product feature | What it needs | CoinGecko gives | Gap | Helius fills | Evidence |
|---|---|---|---|---|---|
| Trade list for the year | Every swap the wallet made in 2026, one row per swap | `wallets/{addr}/trades`, 300 rows per page, cursor, `from`/`to` windows, USD price per row. Jan 2026 returned data for 3 of 5 probed wallets; reach proven back to 2025-06-23 | 30-day window cap (400 above), so at least 12 windows plus cursor pages. No pump.fun bonding-curve swaps (0 of 4,030 rows). Multi-hop swaps split into one row per pool hop, no aggregator label. Empty window looks the same as "before retention" | `getTransactionsForAddress` with `blockTime` filter returns the whole 2026 stream, 1000 tx per call, plus Parsed Events swap summaries with `inner_swaps` (per docs, unprobed) | probe §Verdict 1, §Verdict 2; helius-api §Endpoints, §Coverage and history depth |
| PnL 2026 | Realized and unrealized PnL limited to 2026 | `wallets/{addr}/pnl` gives per-token stats | All-time only, no time params. Cost-basis method undocumented (CONTEXT). Balances truncated (50 of 79) | Exact per-mint balance deltas from `meta.preTokenBalances/postTokenBalances` in full mode, so 2026 cost basis is computed from chain data and priced with CoinGecko | probe §Verdict 5, §Other shape notes; helius-api §Swap parsing shape, §What Helius gives |
| Counterfactuals ("sold X days before Nx") | Price series after each sale, per token | Token OHLCV `day|hour|minute` with `before_timestamp` paging; WIF paged back to 2025-07-02 in 3 calls | No price-at-timestamp endpoint. About 183 day candles per call. Sparse series. No pre-graduation candles for graduated pump.fun tokens | Sale timestamps and exact amounts per tx. No prices (per docs) | probe §OHLCV depth, §Verdict 4; helius-api §USD prices |
| Token graveyard with death dates | Last real trading activity per token | Day OHLCV with `include_inactive_source=true`; token info with `last_trade_timestamp`, `launchpad_details` | `last_trade_timestamp` disagreed with OHLCV on CLpXXH. Dust-level volume needs a threshold. Reserve stays non-zero on dead pools | Which tokens the wallet held, including tokens CoinGecko does not list, via DAS `getTokenAccounts` and `getAssetsByOwner` (per docs) | probe §Dead-token check; helius-api §What Helius gives |
| Percentile vs sampled wallets | A set of about 1,000 wallets with comparable yearly metrics | Pool trades give wallet addresses (the probe's test wallets came from pool trades above $500); wallet trades and PnL per wallet | Credit cost per call not observable. Dense bot wallets fill 300 rows in 15 minutes. All probed wallets were bots or active traders, none retail | No cross-wallet sample endpoint (per docs). Could fetch each sampled wallet's transactions at 10 credits per 100 tx | probe §Test wallet addresses, §Headers found; helius-api §Pricing |
| Share card prices | Current USD price for held tokens, plus token metadata | `simple/networks/solana/token_price/{addrs}` (10 addresses probed, 9 of 10 returned), token info, balances with `coingecko_coin_id` | Invalid address silently omitted. Balances truncated at 50 | Wallet API balances with `pricePerToken` for the top 10,000 tokens only, hourly, current prices (per docs) | probe §Other shape notes; helius-api §USD prices |
| cNFT mint | A Solana write path for the minted Wrapped | Not applicable | Not a CoinGecko feature | Not a Helius feature in the researched pages. Minting uses Bubblegum v2 via Umi (CONTEXT) | CONTEXT §Solana integration |

## What CoinGecko could not give us

### pump.fun bonding-curve swaps are absent from wallet trades
- Fact: wallet trades never contain the `pump-fun` bonding-curve dex. `pumpswap` (post-graduation AMM) does appear.
- Evidence: 0 bonding-curve rows in 4,030 wallet trades over 16 responses; `pumpswap` 146 rows. The `pump-fun` dex exists as a pool elsewhere (new_pools, pool trades).
- Consequence: a retail wallet that bought a token on the bonding curve before graduation will be missing that buy. Cost basis and "bought at" punchlines would be wrong or empty. The transaction list has to come from Helius. Helius coverage of pump.fun swaps is itself unverified: PUMP_FUN and METEORA do not appear in the documented Enhanced source enum (helius-api §Swap parsing shape).

### Multi-hop swaps arrive as separate rows with no aggregator label
- Fact: each pool hop is its own row sharing `tx_hash`. Only the underlying pool dex is reported, no Jupiter label.
- Evidence: 277 of 3,513 distinct tx hashes (7.9%) had 2 to 5 rows (2 rows: 102, 3: 125, 4: 35, 5: 15). The sample is dominated by bots that arbitrage, so the retail share is untested. The row `id` ends `_<index>_<unix ts>`, so legs can be told apart.
- Consequence: a naive row count overstates trades. Rows must be grouped by `tx_hash` and collapsed to the wallet's net in and out. Intermediate legs of a route are not swaps the user chose.

### 30-day window cap and 300 rows per page
- Fact: a `from`/`to` window over 30 days returns HTTP 400 ("Invalid range: window cannot exceed 30 days."). Pages hold at most 300 rows, newest first, with `meta.next_cursor`.
- Evidence: wallet `m7VmSj...` returned 300 rows plus a cursor for each of Jan, Dec 2025 and Nov 2025. A bot wallet filled 300 rows in 15 minutes. Cursor behaviour past page 2 was not tested.
- Consequence: one year costs at least 12 windows plus cursor pages for every active window. For dense wallets this is many calls with unknown credit weight. `from`/`to` are optional (`?per_page=5` alone returns the latest trades).

### Balances truncated, PnL all-time only
- Fact: `balances` returns a partial list with no cursor. PnL has no time scoping.
- Evidence: wallet `m7VmSj...`: `total_holdings` 79, `balances` array 50, no `meta`. PnL response keys `wallet_address, total_realized_pnl_usd, total_unrealized_pnl_usd, total_tokens, networks[], token_stats[]`, no time params. Same wallet has buy and sell counts in the millions.
- Consequence: the holdings screen can miss tokens, and 2026 PnL cannot be read from the endpoint. It must be recomputed from the trade list, and the cost-basis method is ours to define and show.

### No pre-graduation OHLCV for graduated pump.fun tokens
- Fact: a graduated token's candles start at the graduation hour.
- Evidence: GROKTIMUS `569Mcff...pump` graduated 2026-11-29T22:22:07Z. `ohlcv/hour?limit=1000` returned 44 candles, earliest 2026-11-29T22:00Z; `ohlcv/day` returned 3. Its bonding pool `2vMbS9...` has 1 hourly candle and empty pool trades. Un-graduated pump.fun pools are indexed live (a pool created 17:27Z had trades and 1 minute candle).
- Consequence: counterfactuals and cost basis for bonding-curve buys cannot be priced from CoinGecko history. Those rows need an explicit "no price history before graduation" label rather than an invented price.

### Day OHLCV: about 183 candles per call, sparse, paged by `before_timestamp`
- Fact: `limit` above about 183 does not return more day candles. Days without trades are omitted, not zero-filled.
- Evidence: WIF `ohlcv/day?limit=365` and `limit=1000` both returned 183 (2026-06-02 to 2026-12-01). Paging with `before_timestamp=1780272000` returned 182 (2025-12-02 to 2026-06-01); `before_timestamp=1767225600` returned 184. HOMELESS returned 108 candles spanning 2025-09-14 to 2026-11-24.
- Consequence: a full year needs 2 calls per token, and gaps must be forward-filled by us. A missing day is not a zero price. Caching per token and day is mandatory.

### No credit or rate-limit headers
- Fact: responses carry no `x-ratelimit-*`, `x-cg-*`, `retry-after` or credit header.
- Evidence: all 84 header files hold only generic headers (date, cloudflare, security headers, `x-request-id`, `x-runtime`). `access-control-expose-headers: link, per-page, total` is listed but those headers were not returned. No 429 at about 3 requests per second.
- Consequence: the per-wallet credit cost (CONTEXT estimates 65 to 80 calls) cannot be measured in code. A budget guard must count calls itself and the weight per endpoint must be read from the dashboard.

### `last_trade_timestamp` can disagree with OHLCV
- Fact: token info and the OHLCV series are not the same source.
- Evidence: `CLpXXH...pump` reported `last_trade_timestamp` 2026-01-28 yet had day candles with volume through 2026-12-01 (last day volume 0.216). HOMELESS reported 2026-11-24T17:40:37Z, matching its last volume candle (0.0202 USD).
- Consequence: a death date from `last_trade_timestamp` can be wrong. We derive it from the last candle with volume above a threshold (a $0.02 candle is dust), and show the rule.

### Empty window is indistinguishable from "before retention"
- Fact: an empty window returns HTTP 200 with `{"data":[],"meta":{"next_cursor":null}}`.
- Evidence: wallet `m7VmSj...` returned 0 for Oct 2025 and Aug 2025 but data in Nov 2025. `GxDC9e...` returned 109 trades back to 2025-06-23 and 0 for May 2025. The true retention floor is not proven (hard cutoff or the wallet's first activity).
- Consequence: we cannot tell a user "no activity" from "outside CoinGecko's index" without a second source. Helius (unlimited mainnet retention per docs) is that second source.

### Not returned by any probed CoinGecko endpoint
None of the probed responses carried these. Whether CoinGecko indexes them elsewhere was not tested.
- Airdrops and non-swap transfers: the transfers endpoint returns `direction, token_address, amount, block_timestamp, from_address, to_address` with no classification, and includes native SOL micro-transfers (for example 0.000006 SOL). Helius per docs: transfers, `getTransfersByAddress` (Developer plan or higher), Parsed Events `tokenTransfers`. CONTEXT says airdrop cost basis is the price at receipt, labelled as such.
- NFT and cNFT activity: not in any probed endpoint. Helius per docs: NFT_SALE type, DAS `getAssetsByOwner`.
- Staking: not in any probed endpoint. Helius per docs: STAKE_SOL and UNSTAKE_SOL types.
- Program-level detail, fees, tips, failed transactions: not in CoinGecko rows. Helius per docs: `status` filter, `fee`, `feePayer`, routing `protocol` and `inner_swaps`.
- Whether the wallet signed the transaction: CoinGecko wallet trade rows carry `tx_from_address` (the transaction sender), which may help but is not the same as a signer list. Helius full mode returns getTransaction-shaped data (per docs).

## What Helius could not give us

All items are per docs (helius-api). The Helius key has not been probed.

- No historical prices or OHLCV. Wallet history has no USD fields. Consequence: without CoinGecko there is no way to value a trade or holding at the time, so no PnL in USD, no counterfactuals.
- No liquidity or reserve history. Consequence: no way to see a pool collapse, so no data-backed death signal.
- No token death signal. Consequence: the graveyard needs CoinGecko's per-token candle series.
- No launchpad or graduation metadata. Consequence: we could not label a token as a pump.fun graduate or know its graduation date without CoinGecko `launchpad_details`.
- Current prices only for roughly the top 10,000 tokens through the Wallet API (hourly, "estimates, not real-time"); `price_info` on DAS `getAsset` is also top 10k, cached up to 600 s, field names unverified. Consequence: the long tail, the entire premise of this product, is exactly the part Helius prices as null.
- No market context: no trending, categories, market cap, rank or coin ids. Consequence: no "this category was up" punchlines and no `coingecko_coin_id` join.
- No cross-wallet sample for percentiles. Consequence: a real percentile needs a sampled set and a method, and the sample must come from elsewhere (CoinGecko pool trades).
- Swap amounts in Parsed Events are "venue-reported and are not the amounts the user's wallet actually sent or received". Consequence: exact amounts come from balance deltas, which costs extra parsing on our side.

## How we use each one

Helius:
- `getTransactionsForAddress` in `full` mode with `blockTime` gte 2026-01-01 and lt 2027-01-01, 1000 tx per call, `paginationToken` paging, `tokenAccounts=balanceChanged` to avoid spam. This is the wallet's complete 2026 transaction list.
- Parsed Events summaries for swap legs aggregated per transaction (`inner_swaps`), plus `tokenTransfers` and `nativeTransfers` for airdrops and transfers.
- Net per-mint amounts from `meta.preTokenBalances/postTokenBalances`, not from venue-reported swap amounts.
- Credit cost per docs: 10 credits per 100 tx in full mode (minimum 10), failed calls free. Docs example: 5,000 tx in 2026 is about 500 credits. The Free plan has 1M credits per month and 10 RPC requests per second; plan gating for `getTransactionsForAddress` is not stated.
- Legacy Enhanced Transactions (100 credits per request) is deprecated and is not used for the core.

CoinGecko:
- Every price: token OHLCV per token with `before_timestamp` paging (2 calls per token for a year), cached per token and day so repeated wallets and the percentile sample do not re-spend credits.
- Token metadata and `launchpad_details` (graduation status and date) from `tokens/{addr}`.
- Death date = last day candle with volume above a threshold, using `include_inactive_source=true`. The threshold is our decision and is shown with the result.
- Current prices from `simple/networks/solana/token_price/{addrs}` (CONTEXT: 100 addresses per call).
- Pool and trending context from the pool endpoints.
- The percentile sample, built from CoinGecko pool trades (to find wallet addresses) and wallet trades (to compute the metric per wallet).
- Credit cost: not observable from headers. 84 probe calls were made and the dashboard delta has to be read manually to map weight per endpoint (probe §Verdict 3).

## What we would want from the CoinGecko API

1. A price-at-timestamp endpoint for Solana tokens addressed by mint. `coins/{id}/history` and `coins/{id}/market_chart/range` exist for coins that have a CoinGecko id, but the long tail has no id; for those we page onchain OHLCV at about 183 day candles per call (WIF 183, 182, 184).
2. Batch OHLCV, or `tokens/multi` outside Enterprise. Evidence: `tokens/multi` is Enterprise only (CONTEXT); a wallet with many tokens costs one OHLCV call series per token.
3. Bonding-curve (pre-graduation) trade and OHLCV indexing for graduated pump.fun tokens. Evidence: GROKTIMUS earliest candle is the graduation hour, bonding pool `2vMbS9...` has 1 candle and empty trades; 0 of 4,030 wallet trades are `pump-fun`.
4. Credit and rate-limit response headers. Evidence: none of 84 responses carried one.
5. Time-scoped wallet PnL with `from` and `to`. Evidence: the PnL response has no time params and is all-time only.
6. Balance pagination or a `per_page` parameter. Evidence: 50 of 79 holdings returned, no cursor.
7. Transaction-level grouping or an aggregator label on wallet trades. Evidence: 277 of 3,513 tx hashes (7.9%) split across 2 to 5 rows; only the pool dex is reported.
8. Explicit zero-volume candles or a "no trades" marker. Evidence: HOMELESS returned 108 candles over 14 months with skipped days.
9. Consistency between `last_trade_timestamp` and OHLCV. Evidence: CLpXXH reported 2026-01-28 but had volume candles to 2026-12-01.
10. A documented retention floor for wallet trades, and a way to tell "no data" from "outside retention". Evidence: empty windows return HTTP 200 with `data: []`; data was proven back to 2025-06-23 only.
11. A larger window than 30 days for wallet trades, or a documented year-scale path. Evidence: 400 above 30 days; a year is at least 12 windows.

## Open items

- Helius probe pending: the key is not yet in `.env`. Every Helius fact in this document is from docs. Unverified per helius-api: `events.swap` shape in the legacy API, PUMP_FUN and METEORA swap coverage, `getTransactionsForAddress` on the Free plan, Parsed Events request body and pagination, DAS `price_info` field names.
- A retail wallet with bonding-curve buys is untested on both APIs. All probed CoinGecko wallets were bots or active traders, and the 7.9% multi-hop share comes from a bot-heavy sample.
- `include_anomalous=true` effect is untested: 0 of 4,030 sampled trades were anomalous, and a 16-trade window returned 16 vs 16.
- Exact credit cost per CoinGecko endpoint is pending a dashboard reading against the 84-call mix.
- Cursor paging past page 2 and rate-limit behaviour at 500 RPM are untested.
- OHLCV currency: GROKTIMUS candles looked USD-denominated (0.00063 vs 0.000636 from `token_price`); WIF was not cross-checked, and the `currency=usd` parameter was not tested.
