# Why CoinGecko and Helius together

This document is a deliverable for the CoinGecko API team and the hackathon judges. It records, feature by feature, what CoinGecko's Solana on-chain endpoints gave a wallet-year-in-review product, where they fell short, what Helius fills in, and what we would want from CoinGecko.

Status: CoinGecko facts verified by two probes on 2026-12-01 (84 calls, then 32 calls, Analyst plan). Helius facts verified by a live probe on 2026-12-01 (68 Helius calls plus 7 CoinGecko calls; plan tier not inspectable); items still taken from docs say "per docs".

Thesis: Helius is the transaction truth for one wallet, CoinGecko is the price truth over time and the market context.

Sources: `docs/research/coingecko-probe-2026-12-01.md` (cited as "probe", addendum included), `docs/research/coingecko-probe-2-2026-12-01.md` ("probe 2"), `docs/research/helius-probe-2026-12-01.md` ("helius-probe"), `docs/research/helius-api.md` ("helius-api"), `docs/DECISIONS.md` (D-006, D-009), `CONTEXT.md`.

## Feature → data source map

| Product feature | What it needs | CoinGecko gives | Gap | Helius fills | Evidence |
|---|---|---|---|---|---|
| Trade list for the year | Every swap the wallet made in 2026, one row per swap | `wallets/{addr}/trades`, 300 rows per page, cursor, `from`/`to` windows, USD price per row. Jan 2026 returned data for 3 of 5 probed wallets; reach proven back to 2025-06-23 | 30-day window cap (400 above), so at least 12 windows plus cursor pages. pump.fun bonding-curve coverage is partial (8 of 8 rows on one wallet, 5 of 13 on another; cause unknown). Multi-hop swaps split into one row per pool hop, no aggregator label, and 7 of 210 hops were absent on a dense wallet. Buy amounts exclude fees. Empty window looks the same as "before retention" | `getTransactionsForAddress` with `blockTime` filter returns the whole 2026 stream, 1000 tx per call, plus Parsed Events swap summaries with `inner_swaps` (probed: 78 tx for one wallet in one call; 60 of 60 Jupiter txs parsed) | probe §Verdict 1, §Verdict 2; helius-probe §Q1 to §Q4; helius-api §Endpoints, §Coverage and history depth |
| PnL 2026 | Realized and unrealized PnL limited to 2026 | `wallets/{addr}/pnl` gives per-token stats | All-time only, no time params. Cost-basis method undocumented (CONTEXT). Balances truncated (50 of 79) | Exact per-mint balance deltas from `meta.preTokenBalances/postTokenBalances` in full mode, so 2026 cost basis is computed from chain data and priced with CoinGecko (probed: deltas matched CoinGecko exactly on two pump.fun sells) | probe §Verdict 5, §Other shape notes; helius-api §Swap parsing shape, §What Helius gives |
| Counterfactuals ("sold X days before Nx") | Price series after each sale, per token | Token OHLCV `day|hour|minute` with `before_timestamp` paging; WIF paged back to 2025-07-02 in 3 calls; day candles are USD; SOL/USD for the year in one `market_chart/range` call | No price-at-timestamp endpoint. About 183 day candles per call. Sparse series. No pre-graduation candles for graduated pump.fun tokens | Sale timestamps and exact amounts per tx. No prices (probed) | probe §OHLCV depth, §Verdict 4; probe 2 §Q1, §Q2; helius-probe §Q6; helius-api §USD prices |
| Token graveyard with death dates | Last real trading activity per token | Day OHLCV with `include_inactive_source=true`; token info with `last_trade_timestamp`, `launchpad_details` | `last_trade_timestamp` disagreed with OHLCV on CLpXXH. Dust-level volume needs a threshold. Reserve stays non-zero on dead pools | Which tokens the wallet held, including tokens CoinGecko does not list, via DAS `getTokenAccounts` and `getAssetsByOwner` (per docs) | probe §Dead-token check; helius-api §What Helius gives |
| Percentile vs sampled wallets | A set of about 1,000 wallets with comparable yearly metrics | Pool trades give wallet addresses (the probe's test wallets came from pool trades above $500); wallet trades and PnL per wallet | Credit cost per call not observable. Dense bot wallets fill 300 rows in 15 minutes. All probed wallets were bots or active traders, none retail | No cross-wallet sample endpoint (per docs). Could fetch each sampled wallet's transactions at 10 credits per 100 tx | probe §Test wallet addresses, §Headers found; helius-api §Pricing |
| Share card prices | Current USD price for held tokens, plus token metadata | `simple/networks/solana/token_price/{addrs}` (10 addresses probed, 9 of 10 returned), token info, balances with `coingecko_coin_id` | Invalid address silently omitted. Balances truncated at 50 | Wallet API balances with `pricePerToken`, current prices only (probed: priced one long-tail mint, null for an airdrop token; per docs top 10,000 tokens, hourly) | probe §Other shape notes; helius-api §USD prices |
| cNFT mint | A Solana write path for the minted Wrapped | Not applicable | Not a CoinGecko feature | Not a Helius feature in the researched pages. Minting uses Bubblegum v2 via Umi (CONTEXT) | CONTEXT §Solana integration |

## What CoinGecko could not give us

### pump.fun bonding-curve swaps: wallet trades cover them partially
- Fact: wallet trades do return bonding-curve swaps, as `pool_dex:"pump-fun"` rows, but coverage is partial. Post-graduation `pumpswap` rows also appear. Per D-009 the claim "CoinGecko misses pump.fun" is not supported.
- Evidence: wallet `FKey...` returned 8 of 8 swaps in 2026-10-02 to 10-31, all `pump-fun`, all matched by signature, CoinGecko-only 0. Wallet `28K7...` returned 5 of 13 swaps in 2026-10-06 to 11-05 (5 rows: 2 `pump-fun`, 3 `pumpswap`; Helius saw 3 curve buys, 2 curve sells and 8 PumpSwap). The misses correlate with the transaction version Helius reports as 1: version-0 txs 4 of 4 present, version-1 txs 1 of 9. Correlation only, cause unknown. `include_anomalous=true` returned the same 5 rows (helius-probe §Q4).
- Correction to the first probe: its zero (0 bonding-curve rows in 4,030 wallet trades over 16 responses; `pumpswap` 146 rows) came from bot wallets that never touched the bonding curve. It measured those wallets, not CoinGecko's coverage. The `pump-fun` dex also exists as a pool in new_pools and pool trades.
- Consequence: bonding-curve activity in wallet trades cannot be assumed complete, and the gap is not predictable from the row alone, so a cost basis or "bought at" punchline built only from wallet trades could be wrong. The transaction list comes from Helius and CoinGecko wallet trades stay as the cross-check. Helius coverage of the curve was probed: program `6EF8rrec...` appears with `Instruction: Buy` and `Sell` logs and Parsed Events returned `protocol: pump_fun` (helius-probe §Q2, §Q3). Not established: whether the two probed wallets are human.

### Multi-hop swaps arrive as separate rows with no aggregator label
- Fact: each pool hop is its own row sharing `tx_hash`. Only the underlying pool dex is reported, no Jupiter label.
- Evidence: 277 of 3,513 distinct tx hashes (7.9%) had 2 to 5 rows (2 rows: 102, 3: 125, 4: 35, 5: 15). The sample is dominated by bots that arbitrage, so the retail share is untested. The row `id` ends `_<index>_<unix ts>`, so legs can be told apart. On GxDC (60 shared transactions) rows per tx were 2: 5, 3: 35, 4: 12, 5: 8 (helius-probe §Q2).
- Consequence: a naive row count overstates trades. Rows must be grouped by `tx_hash` and collapsed to the wallet's net in and out. Intermediate legs of a route are not swaps the user chose.

### Wallet trades against Helius on the same windows (two-wallet comparison)
Source: helius-probe §Q2. Hq48 is a low-volume wallet over a 30-day window (2026-11-02 to 2026-11-30); GxDC is a dense bot wallet, so a 15-minute slice was used (2026-01-29T23:45:00Z to 23:59:60Z). Swap = tx invokes (top level or inner) any of 7 program ids verified in live responses.

| Metric | Hq48 (30-day window) | GxDC (15-min slice) |
|---|---|---|
| Helius tx total (default `tokenAccounts`) | 37 | 83 |
| Helius swap tx (7 programs) | 16 (all PumpSwap) | 62 (all Jupiter v6; 2 failed) |
| CoinGecko rows | 16 | 203 |
| CoinGecko distinct `tx_hash` | 16 | 60 |
| Signatures in both | 16 | 60 |
| Only in Helius | 21 | 23 |
| Only in CoinGecko | 0 | 0 |
| CG rows per tx | 1 each | 2: 5, 3: 35, 4: 12, 5: 8 txs |

- Only in CoinGecko = 0 on both wallets: Helius saw every transaction behind every CoinGecko row.
- Helius-only, Hq48 (21): 16 transactions that route SOL through a temporary wSOL account (`createAccountWithSeed` + `initializeAccount` + `closeAccount`; 15 move 17.9 to 38.0 SOL out of the wallet to `7k4nqE...`, 1 brings 100 SOL in) and 5 transactions of 18 to 19 one-lamport `system:transfer` dust (fee payer `CStW4F...`). With `tokenAccounts:"balanceChanged"` add 5 more in this window (Token-2022 airdrops and their closes).
- Helius-only, GxDC (23): 2 failed Jupiter swaps (`Custom 6001`, `err` set, no CG row); 20 incoming system transfers of 890,880 lamports from third parties (plus a small second transfer of 30,000 to 51,000 lamports); 1 tx of 16 one-lamport transfers.
- Hop counts (GxDC, 60 shared txs): Parsed Events `inner_swaps` total 210 vs CoinGecko rows 203. Equal in 55 txs; CoinGecko has fewer legs in 5 txs. In `66BpYv1c` the CoinGecko rows are the first and last hop; the middle `pump_amm` and `Whirlpool` hops are absent.
- Hq48 and GxDC transactions were `legacy` or version `0` only, and all their swaps were in CoinGecko (helius-probe §Q4).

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
- Evidence: wallet `m7VmSj...` returned 0 for Oct 2025 and Aug 2025 but data in Nov 2025. `GxDC9e...` returned 109 trades back to 2025-06-23 and 0 for May 2025. The true retention floor is not proven (hard cutoff or the wallet's first activity). For Hq48 the empty Jan, Jun and Nov-1 windows were genuinely empty: Helius shows its first 2026 transaction on 2026-11-30 (helius-probe §Q2).
- Consequence: we cannot tell a user "no activity" from "outside CoinGecko's index" without a second source. Helius (unlimited mainnet retention per docs) is that second source.

### Wallet trades against the wallet's own transactions: what is missing and why

Evidence is the two-wallet comparison in the next section, plus helius-probe §Q3 and §Q4. "By design" means the item is not a trade, so its absence from a trades endpoint is expected. "Looks like a gap" means a swap, or part of one, that the wallet made and the row does not show.

| Item | Evidence | Reading |
|---|---|---|
| Buy amounts are pool-side and exclude protocol and creator fees | Hq48 buy `4zq78ukh...`: wallet paid 80.7045069 SOL, CoinGecko row 79.943598569 SOL, gap 0.761 SOL; fee transfers visible in Parsed Events `tokenTransfers`. Two sells matched exactly (18.677665365 and 18.879266317 SOL, token amounts identical) | Looks like a gap for wallet-side accounting (pool-side may be intended) |
| Hops missing inside a swap | 7 of 210 Jupiter hops absent on GxDC, in 5 of 60 transactions; `66BpYv1c` has 2 rows for 4 hops and the middle `pump_amm` and `Whirlpool` hops are absent | Looks like a gap |
| Version-1 transactions | `28K7...`: version-0 txs 4 of 4 present, version-1 txs 1 of 9 present; curve buy `21rUUtKudkVSZ...` (version 1) missing | Looks like a gap, cause unknown |
| Residual in an intermediate mint | GxDC, 21 of 60 txs: CoinGecko legs leave a residual (example `2qLZrUGZ...`, USDC +0.003398) where the wallet delta is 0 | Unclear, cause not determined |
| Failed swaps | GxDC: 2 failed Jupiter swaps (`Custom 6001`, `err` set), no CoinGecko row | By design (no trade happened; the fee was still paid) |
| Incoming transfers | GxDC: 20 incoming system transfers of 890,880 lamports from third parties | By design (not trades) |
| Token-2022 airdrops | Hq48: `tokenAccounts: "balanceChanged"` returned 86 transactions against 78 by default, 8 extra, all version-1 unsolicited 1000-unit airdrops and their closes | By design (not trades); note the Helius default also omits them |
| One-lamport dust | Hq48: 5 transactions of 18 to 19 one-lamport `system:transfer`; GxDC: 1 transaction of 16 | By design (not trades) |
| SOL moved through temporary wSOL accounts | Hq48: 16 transactions (`createAccountWithSeed`, `initializeAccount`, `closeAccount`); 15 move 17.9 to 38.0 SOL out of the wallet, 1 brings 100 SOL in | By design (not swaps); matters for any SOL balance reconstruction |

### Not returned by any probed CoinGecko endpoint (not covered above)
None of the probed responses carried these. Whether CoinGecko indexes them elsewhere was not tested.
- Airdrops and non-swap transfers: the transfers endpoint returns `direction, token_address, amount, block_timestamp, from_address, to_address` with no classification, and includes native SOL micro-transfers (for example 0.000006 SOL). Helius per docs: transfers, `getTransfersByAddress` (Developer plan or higher), Parsed Events `tokenTransfers`. CONTEXT says airdrop cost basis is the price at receipt, labelled as such.
- NFT and cNFT activity: not in any probed endpoint. Helius per docs: NFT_SALE type, DAS `getAssetsByOwner`.
- Staking: not in any probed endpoint. Helius per docs: STAKE_SOL and UNSTAKE_SOL types.
- Program-level detail, fees and tips: not in CoinGecko rows (failed transactions: see the table above). Helius per docs: `status` filter, `fee`, `feePayer`, routing `protocol` and `inner_swaps`.
- Whether the wallet signed the transaction: CoinGecko wallet trade rows carry `tx_from_address` (the transaction sender), which may help but is not the same as a signer list. Helius full mode returns getTransaction-shaped data (per docs).

## What Helius could not give us

Items marked "verified" were confirmed by the Helius probe on 2026-12-01 (helius-probe); the rest are per docs (helius-api). "Not found in probed responses" is not proof of absence in the product.

- No historical prices or OHLCV. Verified: no probed Helius response carried a historical price or candle. `getTransactionsForAddress` items, Parsed Events and Wallet API `history` items (`balanceChanges` of mint and amount only) have no USD fields (helius-probe §Q1, §Q3). Consequence: without CoinGecko there is no way to value a trade or holding at the time, so no PnL in USD and no counterfactuals.
- Current prices only, and only for part of the long tail. Verified: DAS `getAsset` `token_info.price_info` (`price_per_token`, `currency: "USDC"`) is a current price with no history. GROKTIMUS 8.762729e-05 vs CoinGecko 0.0000910534 (about 4% lower, same minutes); WIF 0.13801017 vs 0.13805057 (0.03%). The Wallet API `balances` priced a long-tail mint (CLAUDIA, `pricePerToken` 1.0097325e-05) but returned null for an airdrop token (SPOTIFY WRAPPED) (helius-probe §Q6). Per docs the Wallet API covers roughly the top 10,000 tokens, hourly. Consequence: a current price exists for some long-tail mints and not for others, and none of it is history.
- No liquidity or reserve history. Verified: none in any probed response. Consequence: no way to see a pool collapse, so no data-backed death signal.
- No token death signal. Verified: none in any probed response. Consequence: the graveyard needs CoinGecko's per-token candle series.
- No launchpad or graduation metadata. `getAsset` keys listed in the probe have no launchpad field (helius-probe §Q6). Consequence: we cannot label a pump.fun graduate or know its graduation date without CoinGecko `launchpad_details`.
- No market context: no trending, categories, market cap, rank or coin ids (per docs). Consequence: no "this category was up" punchlines and no `coingecko_coin_id` join.
- No cross-wallet sample for percentiles (per docs). Consequence: a real percentile needs a sampled set and a method, and the sample must come from CoinGecko pool trades.
- Swap amounts are not guaranteed wallet-side. Per docs, Parsed Events amounts are "venue-reported and are not the amounts the user's wallet actually sent or received". Verified in part: on the 80.7 SOL PumpSwap buy the summary said 80.70154686 SOL against 80.7045069 SOL from balance deltas; sell `3JEjv6aa` names a seller that does not match the wallet whose balance dropped (helius-probe §Q3). Consequence: exact amounts come from balance deltas, which costs extra parsing on our side.
- Balance deltas cannot give a pool-side price or hop path, and circular Jupiter routes collapse to a single wSOL delta (helius-probe §Q3). Version-1 transactions exist on mainnet and need `maxSupportedTransactionVersion: 1` (version 0 fails with `-32015`) (helius-probe §Q1).


## Why CoinGecko is core (probe 2 facts)

- One `coins/solana/market_chart/range` call returns the year of SOL/USD: 335 daily points at 00:00 UTC, 2026-01-01 (124.5210717) to 2026-12-01 (72.4761695), spacing 86,400 s on 334 of 334 gaps. Same shape for `dogwifcoin` (probe 2 §Q1, §Q2).
- Onchain day OHLCV candles are USD by default. Open of day D matched the CoinGecko price at 00:00Z of D within 0.2 to 0.4% on 5 days; `currency=token` returns the quote token (SOL), ratio equal to SOL/USD (probe 2 §Q2, §Q6).
- `tokens/{mint}/info` carries `coingecko_coin_id` (`dogwifcoin` for WIF, null for HOMELESS and GROKTIMUS), `gt_score`, `categories`, `holders`, `mint_authority`, `freeze_authority`, `is_honeypot`; `launchpad_details` comes from token info, not from `new_pools` or `trending_pools` rows (probe 2 §Q2, §Q3, §Q5).
- Batch current price: `onchain/simple/networks/solana/token_price/{mints}` takes up to 100 mints per call per docs (10 tested, 8 keys returned; invalid strings silently dropped, a dead token present with null) (probe 2 §Q4).
- Market context Helius does not have: `search/trending`, `onchain/networks/solana/trending_pools`, `new_pools`, `coins/categories` (782 entries, including `solana-meme-coins` and `pump-fun`) and `coins/markets?category=solana-meme-coins` all answered 200 (probe 2 §Q5).
- Only CoinGecko prices the long tail over time: for a mint with no coin id, onchain OHLCV is the only price series found (probe 2 §Consequences).

## How we use each one

Helius:
- `getTransactionsForAddress` in `full` mode with `blockTime` gte 2026-01-01 and lt 2027-01-01, 1000 tx per call, `paginationToken` paging, `maxSupportedTransactionVersion: 1` (version 0 fails once a version-1 tx is in the result). `tokenAccounts` default returns transactions naming the wallet; `balanceChanged` adds token-account-only transactions (8 extra on Hq48, all unsolicited Token-2022 airdrops), so the choice is a product decision (helius-probe §Q1), not a spam filter. This is the wallet's complete 2026 transaction list.
- Parsed Events summaries for swap legs aggregated per transaction (`inner_swaps`), plus `tokenTransfers` and `nativeTransfers` for airdrops and transfers.
- Net per-mint amounts from `meta.preTokenBalances/postTokenBalances`, not from venue-reported swap amounts (probed: wallet deltas matched CoinGecko on 2 of 3 Hq48 swaps and exposed the 0.761 SOL fee gap on the third).
- Credit cost per docs: 10 credits per 100 tx in full mode (minimum 10), failed calls free. Docs example: 5,000 tx in 2026 is about 500 credits. The Free plan has 1M credits per month and 10 RPC requests per second; `getTransactionsForAddress` returned HTTP 200 on this project's key, whose plan tier is not inspectable, so Free-plan availability stays unconfirmed (helius-probe §Q1).
- Legacy Enhanced Transactions (100 credits per request) is deprecated and is not used for the core. It still answered HTTP 200 on this key, but for a 4-hop Jupiter swap it returned `source: PUMP_AMM` and empty `events` (helius-probe §Q3).

CoinGecko:
- Every price: token OHLCV per token with `before_timestamp` paging (2 calls per token for a year), `include_empty_intervals=true` when a zero-filled series is wanted (window is the 6-month cap ending at the last candle), cached per token and day so repeated wallets and the percentile sample do not re-spend credits.
- Token metadata and `launchpad_details` (graduation status and date) from `tokens/{mint}/info`.
- Death date = last day candle with volume above a threshold, using `include_inactive_source=true`. The threshold is our decision and is shown with the result.
- Current prices from `simple/networks/solana/token_price/{addrs}` (docs: up to 100 addresses per call; 10 tested in probe 2 §Q4). SOL/USD for the year: one `coins/solana/market_chart/range` call..
- Pool and trending context from the pool endpoints.
- The percentile sample, built from CoinGecko pool trades (to find wallet addresses) and wallet trades (to compute the metric per wallet).
- Credit cost: not observable from headers. 84 probe calls were made and the dashboard delta has to be read manually to map weight per endpoint (probe §Verdict 3).

## What we would want from the CoinGecko API

Each request carries its evidence pointer.

1. Full transaction-version coverage in wallet trades, or a documented limitation. Evidence: `28K7...` returned 5 of 13 swaps, version-0 txs 4 of 4, version-1 txs 1 of 9; `FKey...` 8 of 8 (helius-probe §Q4).
2. Fee-inclusive, wallet-side amounts, or a fee field on the row. Evidence: a PumpSwap buy where the wallet paid 80.7045069 SOL and the row says 79.943598569 SOL, a 0.761 SOL gap; two sells matched exactly (helius-probe §Q3).
3. An aggregator or route id so hops sharing a `tx_hash` can be grouped, and complete hop coverage. Evidence: 277 of 3,513 tx hashes (7.9%) split across 2 to 5 rows with only the pool dex reported (probe §Verdict 2); 7 of 210 hops absent in 5 of 60 Jupiter transactions, for example `66BpYv1c` with 2 rows of 4 hops (helius-probe §Q2).
4. A documented `include_empty_intervals` behaviour: with `true` the window is the 6-month cap ending at the last candle, not today. Evidence: HOMELESS `ohlcv/day` returned 108 candles by default and 183 with the flag (2026-05-26 to 2026-11-24, 175 of them volume 0 with OHLC equal to the previous close) (probe 2 §Q6).
5. A note that `include_inactive_source` defaults to false and that dead tokens return 404 without it. Evidence: HOMELESS token-level OHLCV is 404 `Not found` with and without `include_empty_intervals`, and 200 with 108 candles once `include_inactive_source=true` (probe 2 §Q3).
6. A price-at-timestamp endpoint for Solana tokens addressed by mint. Evidence: `coins/{mint}` and `coins/solana/contract/{mint}` return 404 and `coingecko_coin_id` is null for HOMELESS and GROKTIMUS (probe 2 §Q3), so `coins/{id}/history` and `market_chart/range` cannot serve the long tail; the fallback is onchain day OHLCV at about 183 candles per call (WIF 183, 182, 184; probe §OHLCV depth).
7. Batch OHLCV, or `tokens/multi` outside Enterprise. Evidence: `tokens/multi` is Enterprise only (CONTEXT); a wallet with many tokens costs one OHLCV call series per token.
8. Bonding-curve (pre-graduation) trade and OHLCV indexing for graduated pump.fun tokens. Evidence: GROKTIMUS earliest candle is the graduation hour, bonding pool `2vMbS9...` has 1 candle and empty trades (probe §OHLCV depth). Reworded: the earlier evidence "0 of 4,030 wallet trades are `pump-fun`" is dropped, it was contradicted (see D-009).
9. Credit and rate-limit response headers. Evidence: none of 84 responses in the first probe carried one (probe §Headers found). Probe 2 notes cost per call as unknown for every endpoint it called.
10. Time-scoped wallet PnL with `from` and `to`. Evidence: the PnL response has no time params and is all-time only (probe §Verdict 5).
11. Balance pagination or a `per_page` parameter. Evidence: 50 of 79 holdings returned, no cursor.
12. Consistency between `last_trade_timestamp` and OHLCV. Evidence: CLpXXH reported 2026-01-28 but had volume candles to 2026-12-01 (probe §Dead-token check).
13. A documented retention floor for wallet trades, and a way to tell "no data" from "outside retention". Evidence: empty windows return HTTP 200 with `data: []`; data was proven back to 2025-06-23 only.
14. A larger window than 30 days for wallet trades, or a documented year-scale path. Evidence: 400 above 30 days; a year is at least 12 windows.

Dropped or reworded after the probes: former request 3 lost its "0 of 4,030" evidence (reworded as item 8); former request 8 (explicit zero-volume candles) is replaced by item 4 because `include_empty_intervals=true` already zero-fills, so the ask is documentation of its window; former request 7 is merged into item 3.

## Open items

- Helius probe done (68 calls, plan tier not inspectable): the probe ran on one key, so Free-plan availability of `getTransactionsForAddress` is unconfirmed. Still unverified: Parsed Events behaviour past one request of 60 signatures and its pagination on large wallets; the Wallet API's price coverage beyond the three mints probed.
- Version-1 misses in CoinGecko wallet trades: the correlation (1 of 9 version-1 txs present, 4 of 4 version-0) is from one wallet. Cause unknown.
- 21 of 60 GxDC transactions leave a residual in an intermediate mint on the CoinGecko legs while the wallet delta is zero (example `2qLZrUGZ...`). Cause (fees, tip, or an unlisted hop) is not determined (helius-probe §Q3).
- Pump.fun sell `3JEjv6aa`: Parsed Events names a different seller while wallet `28K7...` also drops to 0 of that token in the same tx. Unexplained (helius-probe §Q3).
- Whether `FKey...` and `28K7...` are human wallets is not established. A retail wallet with bonding-curve buys is still untested, and the 7.9% multi-hop share comes from a bot-heavy sample.
- `include_anomalous=true` effect: 0 of 4,030 sampled trades were anomalous, a 16-trade window returned 16 vs 16, and the `28K7...` window returned 5 vs 5.
- Exact credit cost per CoinGecko endpoint is pending a dashboard reading against the 84-call and 32-call mixes.
- Cursor paging past page 2 on CoinGecko and rate-limit behaviour at 500 RPM are untested. Batch price above 10 addresses (docs: 100) is untested.
- OHLCV currency is resolved: day candles are USD by default, `currency=token` gives the quote token (probe 2 §Q2, §Q6).
