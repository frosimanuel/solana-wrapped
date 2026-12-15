# Why Solana Wrapped uses both CoinGecko and Helius (v3)

Audience: the CoinGecko API team and the hackathon judges. This document says what the app computes, which CoinGecko endpoint serves each data need, where it fell short in our probes, which Helius method fills the gap, and what we would ask CoinGecko to build so the second provider is not needed.

Status: 2026-12-02. CoinGecko facts come from two probes (84 calls, then 32 calls, Analyst plan). Helius facts come from one probe (68 Helius calls, 7 CoinGecko calls, plan tier not inspectable). A live end-to-end run of the app on two real wallets (2026-12-02, 00:50 to 01:01 UTC, live CoinGecko and Helius) supplies the "live run" figures below. Anything taken only from provider docs says "per docs". Run L18 (per-stage call counts, 2026-12-02 04:12 UTC) is named where used. Where no run recorded a figure, the text says "not recorded".

Sources, cited by short name below:
- `probe` = `docs/research/coingecko-probe-2026-12-01.md` (the addendum "standard endpoints" is part of it)
- `probe 2` = `docs/research/coingecko-probe-2-2026-12-01.md`
- `helius-probe` = `docs/research/helius-probe-2026-12-01.md`
- `helius-api` = `docs/research/helius-api.md` (docs research, not measured)
- `live run` = the app's pipeline run end to end on two wallets, 2026-12-02 00:50 to 01:01 UTC, with the `scripts/smoke.ts` call counters (commit `7c25d6a`)
- `D-006`, `D-009`, `D-013`, `D-014` = `docs/DECISIONS.md`

## 1. What the app computes

For one pasted wallet, the app builds a year-in-review of 2026: how many swaps, which tokens, realized and unrealized PnL, counterfactuals ("you sold X four days before it went up 10x"), a graveyard of tokens that died with the day they stopped trading, and a percentile against a sampled set of wallets. Every one of those needs two things. First, a complete list of what the wallet did, one event per real swap, with wallet-side amounts, including airdrops, transfers and failed attempts. Second, a USD price for each token on each day, including long-tail pump.fun tokens that have no CoinGecko coin id. A missing swap changes a cost basis and every number built on it, so the trade list has to be complete. A missing price day changes a sale value, so the price series has to cover the year. CoinGecko is the only provider we found for the second need, and in our probes it was not complete enough for the first, so Helius supplies the transaction list (D-006, D-009).

## 2. Data need by data need

Gap numbers are measured unless marked "per docs". "Request" is a concrete feature we would want from CoinGecko; section 5 ranks them.

| Data need | CoinGecko endpoint used (exact path and params) | Returns well | Gap we measured | How Helius fills it | Request to CoinGecko |
|---|---|---|---|---|---|
| Wallet's 2026 swap list | Not used for the user's report. Used for the percentile sample only: `GET /onchain/networks/solana/wallets/{addr}/trades?from=&to=&per_page=300[&cursor=]` | USD price per row, 300 rows per page, cursor in `meta.next_cursor`, newest first; Jan 2026 reachable, proven back to 2025-06-23 (probe §Verdict 1) | `from`/`to` window over 30 days returns HTTP 400. A year is at least 12 windows plus cursor pages; a bot wallet filled 300 rows in 15 to 20 minutes. Empty window and "outside retention" both return HTTP 200 `data: []` (probe §Verdict 1; helius-probe §Q2) | `getTransactionsForAddress` (JSON-RPC, `mainnet.helius-rpc.com`), `transactionDetails: "full"`, `encoding: "jsonParsed"`, `limit: 1000`, `sortOrder: "asc"`, `maxSupportedTransactionVersion: 1`, `filters.blockTime {gte,lte}`, `filters.tokenAccounts: "balanceChanged"`, `paginationToken`. One call returned a whole year for a quiet wallet (78 tx, 0.54 s) (helius-probe §Q1) | Wallet trades with a window of at least 366 days, or a cursor that ignores the window, plus a field that says "history starts here" for the wallet |
| pump.fun bonding-curve swaps | Same wallet trades endpoint | Returns curve swaps as `pool_dex: "pump-fun"` rows | Partial: 8 of 8 swaps on `FKey...`, 5 of 13 on `28K7...`. Misses track tx version: version-0 4 of 4 present, version-1 1 of 9. Cause unknown (helius-probe §Q4; D-009) | Same `getTransactionsForAddress` call; curve program `6EF8rrec...` shows `Instruction: Buy`/`Sell` in `meta.logMessages`. Parsed Events labels it `protocol: pump_fun` (helius-probe §Q2, §Q3) | Full version-1 transaction coverage in wallet trades, or a documented list of what is not indexed |
| Multi-hop (aggregator) swaps | Same wallet trades endpoint | Pool dex per row; row `id` ends `_<index>_<unix ts>` so hops can be ordered | One row per pool hop sharing `tx_hash`, no aggregator or route label. 277 of 3,513 tx hashes (7.9%) had 2 to 5 rows, from a bot-heavy sample (probe §Verdict 2). 7 of 210 hops absent in 5 of 60 Jupiter transactions on one dense wallet, for example `66BpYv1c` has 2 rows for 4 hops (helius-probe §Q2) | Full transactions give one event per signature; wallet net in and out come from `meta.preTokenBalances/postTokenBalances` and `preBalances/postBalances`. Parsed Events `POST /v1/parsed-events/transactions` (60 signatures per call) adds the `protocol` label and `inner_swaps` hop count; the code never takes amounts from it (`lib/report/stages/normalize.ts`) | A `route_id` or `aggregator` field on each row so hops group by route, with complete hop coverage |
| Wallet-side amounts and fees | Same wallet trades endpoint | Sell amounts matched the wallet exactly on two of two PumpSwap sells | Buy amounts are pool-side: wallet paid 80.7045069 SOL, row says 79.943598569 SOL, a 0.761 SOL gap (helius-probe §Q3) | Balance deltas from full transactions are exact by construction (matched CoinGecko on 2 of 3 swaps and exposed the fee gap on the third) | Fee-inclusive wallet-side amounts, or a `fee_*` field per row |
| Failed swaps, transfers, airdrops, wSOL wrapping | Wallet transfers exist (`direction, token_address, amount, block_timestamp, from_address, to_address`) but we did not use them | Includes native SOL micro-transfers | No classification of airdrop vs transfer. Failed swaps are absent by design: 2 failed Jupiter swaps on GxDC had no row. 20 incoming third-party transfers and 21 other non-swap txs were Helius-only (helius-probe §Q2) | Same full transactions: `meta.err` for failures, `meta.fee`, system and token transfer instructions, token-balance deltas. `tokenAccounts: "balanceChanged"` adds token-account-only transactions (86 vs 78 on Hq48, all unsolicited Token-2022 airdrops and their closes) (helius-probe §Q1) | A transfers endpoint with a `type` (swap leg, airdrop, plain transfer) and failed-transaction status |
| PnL limited to 2026 | `GET /onchain/networks/solana/wallets/{addr}/pnl` (probed, not used by the app) | Per-token stats | All-time only, no time params; cost-basis method undocumented (probe §Verdict 5) | Not applicable: we compute cost basis ourselves from the Helius event list and CoinGecko prices, and show the method | `from`/`to` on PnL and a documented cost-basis method |
| Holdings | `GET /onchain/networks/solana/wallets/{addr}/balances?networks=solana` (probed, not used) | `coingecko_coin_id` per holding | Truncated: 50 of 79 holdings, no cursor (probe §Verdict 5) | Not needed: balances follow from the event list | `page` or `per_page` on balances |
| USD price per token per day | `GET /onchain/networks/solana/tokens/{mint}/ohlcv/day?limit=1000&include_inactive_source=true[&before_timestamp=]` | USD candles by default; day open matches CoinGecko price at 00:00Z within 0.2 to 0.4% on 5 dates (probe 2 §Q2); reaches long-tail mints that have no coin id | About 183 day candles per call whatever `limit` says (WIF: 183, 182, 184). Days without trades are omitted. 404 for dead tokens without `include_inactive_source=true` (probe 2 §Q3, §Q6). No price-at-timestamp endpoint for a mint. No batch | None. Helius has no historical price anywhere: `getAsset` `price_info` is current only (helius-probe §Q6) | Multi-mint or year-length day OHLCV; price-at-timestamp by mint |
| SOL/USD for the year | `GET /coins/solana/market_chart/range?vs_currency=usd&from=&to=` | One call returns 335 daily points at 00:00 UTC, spacing 86,400 s on 334 of 334 gaps (probe 2 §Q1) | No point for the current partial day | None | None |
| Pre-graduation pump.fun prices | `.../tokens/{mint}/ohlcv/{hour,day}` | Post-graduation candles | A graduated token's earliest candle is the graduation hour (GROKTIMUS: 44 hourly candles, bonding pool has 1 candle, empty trades) (probe §OHLCV depth). The app must label bonding-curve buys "no price before graduation" | Exact SOL spent and token amount per curve buy from balance deltas gives a price by division (`lib/report/stages/swap-references.ts`), SOL-valued with CoinGecko SOL/USD | Bonding-curve candles, or curve price in token info |
| Token metadata and graduation | `GET /onchain/networks/solana/tokens/{mint}/info` | `coingecko_coin_id`, `launchpad_details {completed, completed_at, graduation_percentage, migrated_destination_pool_address}`, `categories`, `gt_score` | `launchpad_details` is absent from pool listings, only in token info (probe 2 §Q5) | DAS has no launchpad field (helius-probe §Q6) | `launchpad_details` on pool rows |
| Current price (share card, held-token value) | `GET /onchain/simple/networks/solana/token_price/{mints}` | USD strings; dead token returns its key with `null` | Invalid addresses are silently dropped, no warning. 10 addresses tested, the code sends 100 (docs max) (probe 2 §Q4) | Wallet API and DAS `price_info` cover part of the long tail, current only (helius-probe §Q6) | A `dropped` list in the response |
| Death date | Day OHLCV above, last candle with volume at or above `DEATH_VOLUME_USD` ($100); `lib/report/graveyard/constants.ts` | The only series that shows a collapse | `last_trade_timestamp` on token info disagreed with OHLCV: CLpXXH reported 2026-01-28, had volume candles to 2026-12-01 (probe §Dead-token check). A $0.02 candle is dust, so a threshold is our decision | None: Helius has no liquidity or death signal | One consistent `last_active_at` per token |
| Price denomination of dead tokens | Same day OHLCV (USD by default, SOL with `currency=token`) plus `GET /onchain/simple/networks/solana/token_price/{mints}` as the reference | OHLCV for a live token can be checked against its current `token_price` (probe 2 §Q2) | A dead token has no current `token_price` (`null`), and the OHLCV response carries no field we trust that says USD or SOL. With no reference the denomination could not be confirmed, so its counterfactuals came out unpriced (live run, 2026-12-02) | The wallet's own swaps give a reference: Helius wallet-side amounts times CoinGecko SOL/USD, divided by the token amount (`lib/report/stages/swap-references.ts`), voted against the nearest candle (`lib/report/pricing/price-series.ts`) | An explicit quote or denomination field on OHLCV and `token_price`, and a last known price for inactive tokens |
| Percentile sample | `GET /onchain/networks/solana/pools?sort=h24_volume_usd_desc&page=`, `/trending_pools?page=1`, `/new_pools?page=`, `/pools/{pool}/trades[?cursor=]` (reads `tx_from_address`), then wallet trades above | The only way to find wallets that did not paste themselves; no Helius credits spent on strangers (D-006) | We found no record of the `pools?sort=` listing in the probe docs (the sampler's own comment says its listing endpoints are unverified); credit cost per call unobservable | Per-wallet fetch would be 10 credits per 100 tx (per docs); we chose not to | Wallet-level aggregate stats for a set of wallets |
| Wallet names (SNS): `name.sns` typed on the landing, the wallet's primary name on the cover and card | Not applicable: no CoinGecko endpoint maps names to wallets or wallets to names | Not applicable | Not applicable | Plain Solana JSON-RPC on the same Helius key, server side only (`lib/solana/sns-rpc.ts`): `getMultipleAccounts` (base64) for the SNS registry, record and reverse-lookup accounts, plus `getTokenLargestAccounts` only for a tokenized name. A resolve is at most 4 calls and a primary-name read at most 5, cached 1 h (resolve) and 6 h (primary, including "none"), 240 lookups per IP per hour. Without a Helius key it uses the public mainnet RPC. Nothing about prices or trades comes from it; it changes no number (`lib/solana/sns.ts`, ported from the official `sns-sdk-kit` 1.0.1 and checked against it on 10 names) | Not a CoinGecko gap: name service is chain infrastructure. A `sns_name` label on wallet-level endpoints would save the lookup |

## 3. Where CoinGecko is the only source

Helius returned no price history, no candle, no liquidity, no death signal and no launchpad data in any probed response (helius-probe §Q1, §Q3, §Q6).

| Need | Endpoint | Why only CoinGecko |
|---|---|---|
| Long-tail token price over time | `onchain/networks/solana/tokens/{mint}/ohlcv/day` | Only series found for a mint with `coingecko_coin_id: null` (HOMELESS, GROKTIMUS; probe 2 §Q3) |
| SOL/USD | `coins/solana/market_chart/range` | Needed to value every SOL leg |
| Mint to coin id | `meta.base.coingecko_coin_id` in the OHLCV response (fixture `fixtures/coingecko/ohlcv-day-WIF-page1.json`); `coins/solana/contract/{mint}` would give the same answer (200 or 404, probe 2 §Q3) but is not called | Decides whether the listed-coin path applies; null for long-tail mints, `/coins/{mint}` returns 404 |
| Death date | day OHLCV, `include_inactive_source=true` | See table |
| Launchpad and graduation | `tokens/{mint}/info` | Graduation date and flag |
| Names and symbols on slides | `tokens/{mint}/info`, capped at 12 per report (`SYMBOL_LOOKUP_CAP`) | Used for the 5 headline slots |
| Names for mints with no CoinGecko listing (D-062) | On Analyst, `tokens/multi` is Enterprise-only, so names cost one `tokens/{mint}/info` call per mint (capped at 12 per report). OHLCV `meta.base` carries `name` and `symbol` (with a `$` prefix) but only for priced mints | Helius DAS `getAssetBatch` names up to 1,000 mints in one call (`content.metadata.symbol`, `token_info.symbol`; `null` for unknown mints). Native SOL and wSOL map to `SOL` with no call. Baked fixtures were named with 3 calls total |
| Market context and sample pools | `trending_pools`, `new_pools`, `pools`, `search/trending`, `coins/categories` (782 entries incl. `solana-meme-coins`, `pump-fun`) | Helius has no market context (per docs) |

### Calls per stage for a typical wallet (CoinGecko)

The first five rows are from the code; the "Measured" rows come from Run L18 (per-stage counts read from `byStage` in the job log lines of `scripts/measure-stages.ts`, committed verbatim in `docs/research/measurements/2026-12-02-run-l18-by-stage.jsonl`, one line per wallet). The stage cap is `MAX_PRICED_MINTS = 60` (`lib/report/stages/pipeline.ts`), history is capped at `maxPages: 3` per mint, price batch is 100 mints.

| Stage | Calls | Basis |
|---|---|---|
| price: SOL/USD | 1 | `coins/solana/market_chart/range`, window Jan 1 minus 8 days to now |
| price: current prices | `ceil(mints / 100)` | `token_price`, cached per mint |
| price: day history | 2 to 3 per mint, at most 180 | one page covers about 6 months; paging stops once a page reaches the window start, or when a page is empty (a token that traded for a few weeks costs a second, empty call) |
| metrics: symbols | at most 12 | `tokens/{mint}/info`, cached |
| Totals for one report | at most 1 + 1 + 180 + 12 | upper bound by code |
| Measured, Run L18, `FKey...`: price, SOL/USD | 1 | `coins/solana/market_chart/range` |
| Measured, Run L18, `FKey...`: price, current prices | 1 | `onchain/simple/networks/solana/token_price/{mints}` |
| Measured, Run L18, `FKey...`: price, day history (6 tokens) | 12 | `onchain/networks/solana/tokens/{mint}/ohlcv/day`, 2 pages per token |
| Measured, Run L18, `FKey...`: metrics, symbols | 3 | `onchain/networks/solana/tokens/{mint}/info` |
| **Measured, Run L18, `FKey...`: total** | **17** | 1 + 1 + 12 + 3 = 17, equals the baked meta (`fixtures/report/FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND.meta.json`, 17) |
| Measured, Run L18, `28K7...`: price, SOL/USD | 1 | `coins/solana/market_chart/range` |
| Measured, Run L18, `28K7...`: price, current prices | 1 | `token_price/{mints}` |
| Measured, Run L18, `28K7...`: price, day history (12 tokens) | 24 | `ohlcv/day`, 2 pages per token |
| Measured, Run L18, `28K7...`: metrics, symbols | 6 | `tokens/{mint}/info` |
| **Measured, Run L18, `28K7...`: total** | **32** | 1 + 1 + 24 + 6 = 32, equals the baked meta (32) |
| Wall times, earlier live run, `FKey...` | 9.5 s | Live run, 2026-12-02 00:50 to 01:01 UTC: classify 0.3 s, fetch-events 3.4 s, price 4.8 s, metrics 1.0 s |
| Wall times, earlier live run, `28K7...` | 18.6 s | classify 0.3 s, fetch-events 5.0 s, price 10.9 s, metrics 2.4 s |
| Measured, cache-hit second run of the same wallet | Not recorded. The 31-call run of `28K7...` came after a code fix and its cache state was not recorded, so it is not a cache-hit measurement | |

The app counts its own calls because no response carries a credit header (probe §Headers found). Whether one call costs one credit is unconfirmed until the dashboard delta is read (D-018).

## 4. Where Helius is the only source

| Need | Method | Measured coverage |
|---|---|---|
| Full transaction list | `getTransactionsForAddress` full, paged by calendar month in code (`lib/report/stages/helius-fetch.ts`), `HISTORY_TX_CAP = 5000` oldest first (D-013) | Quiet wallet: 78 tx in one 0.54 s call. Dense bot wallet: 1,000 signatures covered 2.7 days, so a year is 100+ calls (helius-probe §Q5), which is why the cap exists. Seen by CoinGecko wallet trades but not by Helius: 0 of 16 and 0 of 60 shared transactions (helius-probe §Q2) |
| pump.fun bonding-curve swaps | Same call; curve program logs | Helius saw 8 of 8 (`FKey...`) and 13 of 13 (`28K7...`) swaps; CoinGecko saw 8 of 8 and 5 of 13 (helius-probe §Q4) |
| Multi-hop aggregation | Full transaction deltas, Parsed Events `inner_swaps` for hop count | 60 of 60 Jupiter transactions parsed; Parsed Events counted 210 hops, CoinGecko 203 (helius-probe §Q2) |
| Wallet-side amounts | `preTokenBalances` and `postTokenBalances` | Matched CoinGecko exactly on 2 of 3 swaps, exposed a 0.761 SOL fee gap on the third |
| Failed swaps, transfers, airdrops | Same transactions, `meta.err`, transfers | 2 failed swaps, 20 incoming transfers, 21 non-swap transactions, 5 one-lamport dust transactions, all Helius-only (helius-probe §Q2) |
| Signer check | `accountKeys[].signer` | Only wallet-signed transactions go to the parser (D-014, `isSignedByWallet`) |
| Address pre-check | `getAccountInfo` | One call per report (`lib/report/stages/classify.ts`) |
| NFTs held now (the NFT screen) | DAS `getAssetsByOwner`, one call per report (`lib/clients/helius.ts`, `lib/report/nfts.ts`), render stage | CoinGecko offered no per-wallet NFT holdings endpoint that we found: the NFT endpoints we know of are per collection (floor, market data), not per wallet, and we did not test them for this. Not probed live yet (no key on the build machine at writing): `collection_metadata.name` and the `options` params come from the Helius docs. A full page (1,000 assets) is never counted: the screen skips |

Helius per-report calls, from the code: `getAccountInfo` 1; `getAssetsByOwner` 1 (render stage, best effort, inside the existing daily Helius budget, no new limit); `getTransactionsForAddress` `ceil(tx per month / 1000)` per calendar month that is not cached; Parsed Events `ceil(signed tx / 60)` per month.
- Live run (2026-12-02): `FKey...` made 16 Helius calls for 36 transactions, 29 events, 20 swaps and 14 trades. `28K7...` made 17 Helius calls for 87 transactions (11 failed swaps among them). Run L18 (2026-12-02, same command as the table above) split the Helius calls per stage. `FKey...` 16 = classify 1 (`getAccountInfo`) + fetch-events 12 (`getTransactionsForAddress`) + 3 (`parsed-events/transactions`). `28K7...` 17 = 1 + 12 + 4. Helius credits were still not read from a dashboard. Any credit figure in this document (for example 10 credits per 100 transactions in the percentile row) is an estimate from provider docs, not read from a dashboard.
- Parser savings (Parsed Events calls avoided by the signer filter, as signed tx count vs total tx count) were not recorded in the live run or in Run L18. The only related figures are the event counts above (29 events from 36 transactions on `FKey...`).

What Helius does not give (so CoinGecko stays core): no historical price or OHLCV, current price only and only for part of the long tail (CLAUDIA priced, an airdrop token null), no liquidity or reserve history, no death signal, no launchpad or graduation metadata, no cross-wallet sample. Parsed Events amounts are venue-reported, not wallet-side, and one pump.fun sell named a seller that did not match the wallet whose balance dropped (helius-probe §Q3). That is why the code uses it for labels only.

## 5. Feature requests, ranked

Ranked by how much each costs the app today.

1. Multi-mint or year-length historical prices for onchain tokens. Pain: about 183 day candles per call, so 2 calls per token for a year, up to 3 in our paging loop; no batch (`tokens/multi` is Enterprise, per docs). A wallet with 60 priced tokens costs up to 180 calls for pricing alone, and the percentile sampler budgets 6,000 token-death calls (top 25 tokens per wallet, one page each, cached) on top of up to 24,000 wallet-trade calls (`lib/report/percentile/sampler/plan.ts`). Sketch: `GET /onchain/networks/solana/ohlcv/day?mints=a,b,c&from=&to=` returning `{mint: [[ts,o,h,l,c,v], ...]}`, or `/tokens/{mint}/price?at=<unix>` for a point price.
   **Measured cost of request 1, and what it would save.** All figures are calls, not credits (D-018: credit cost per call is unconfirmed until the dashboard is read).
   - Measured per report (Run L18 (2026-12-02, 04:12 UTC, cold memory cache, `SMOKE_LIVE=1 MEASURE_OUT_DIR=<scratchpad>/lane18 pnpm tsx --conditions=react-server scripts/measure-stages.ts <address>`, one wallet per command), `byStage` in the job log line, committed in `docs/research/measurements/2026-12-02-run-l18-by-stage.jsonl`, spend 49 CoinGecko and 33 Helius calls in total): `FKey...` 17 CoinGecko calls = 1 SOL/USD + 1 current prices + 12 day-candle history + 3 symbol lookups. `28K7...` 32 = 1 + 1 + 24 + 6. Both match the baked totals (17 and 32).
   - Calls the batch endpoint would remove: the day-candle history calls, 12 and 24. It would not touch SOL/USD, current prices or symbol lookups (`tokens/{mint}/info` is request 10, not request 1).
   - Arithmetic, assuming one batch call returns every token of one report, so history drops to 1 call: saving = (history - 1) / total. `FKey...`: (12 - 1) / 17 = 11 / 17 = 64.7%. `28K7...`: (24 - 1) / 32 = 23 / 32 = 71.9%. Pooled over the two wallets: (11 + 23) / (17 + 32) = 34 / 49 = **69.4%**.
   - **Measured: a multi-mint year-length history endpoint would remove 34 of the 49 CoinGecko calls in these two cold reports, 69.4% (64.7% and 71.9% per wallet).** It replaces the old 47% to 91% estimate. Counting the 33 Helius calls of the same two runs, the share of all provider calls is 34 / 82 = 41.5%. Limits: two wallets, one cold run each, calls not credits (D-018), and a wallet with more tokens than one batch holds would need `ceil(tokens / batch size)` calls instead of 1.
   - Sampler, token-death stage: the plan budgets 6 calls per kept wallet after the shared per-mint cache, 6,000 for 1,000 kept wallets (`docs/research/sampler-measurements.md` §e and projection). The measured projection for 1,000 kept wallets is 20,858 calls in total (same file), so death-date calls are 6,000 / 20,858 = 28.8% of the sampler's calls. That is a plan figure, not a measurement: the death-call count per kept wallet was not measured (same file, §e).
   - Sampler, last overnight run: 1,816 calls on the sampler's ledger plus 31 on two retries = 1,847 CoinGecko calls, 217 wallets probed, 47 kept. The run was stopped early at 01:43:56 UTC and a per-stage split is not committed (`.claude/handoffs/2026-12-02-orchestrator-handoff.md`, "State at handoff").
   - Per-transaction evidence for request 2 (13 pump.fun swaps and the version-1 pattern): `docs/research/evidence/coverage.md` and the table in section 7. On `28K7...` 22 of 55 Helius swaps are missing from CoinGecko wallet trades (22 / 55 = 40.0%), all version 1; every transaction hash is in `docs/research/evidence/coverage-28K7hJ.json`.
2. Complete wallet trades: version-1 transactions, every hop, fee-inclusive wallet-side amounts, a route id. Pain: 5 of 13 swaps on `28K7...` (version-1 1 of 9), 7 of 210 hops absent, 0.761 SOL gap on an 80.7 SOL buy, 7.9% of tx hashes split across rows. This is the reason a second provider builds the trade list. Sketch: each row gains `route_id`, `wallet_in`, `wallet_out`, `fee_usd`; one row per `tx_hash` with a `legs[]` array.
3. A year-scale wallet-trades path and a retention signal. Pain: HTTP 400 above 30 days, at least 12 windows; empty window equals "outside retention". Sketch: allow `from`/`to` up to 366 days with cursor paging, and return `meta.indexed_from` per wallet.
4. Pre-graduation pump.fun candles. Pain: GROKTIMUS earliest candle is the graduation hour; bonding pool has 1 candle. Every curve buy has to be priced from our own swap or labelled "no price history".
5. A quote or denomination field on onchain OHLCV and `token_price`, and a last known price for inactive tokens. Pain: a dead token has no current `token_price`, so we could not confirm whether its OHLCV is USD (default) or SOL (`currency=token`), and its counterfactuals came out unpriced. We derive a USD reference from the wallet's own swaps (Helius amounts times SOL/USD) and vote it against the nearest candle within 2 days, accepting a swap price inside the candle's high-low range or a close within 25% (`lib/report/stages/swap-references.ts`, `lib/report/pricing/price-series.ts`). That works only for tokens the wallet itself traded, and it needs the second provider's amounts. Request: an explicit quote field on the OHLCV response and on `token_price`, and `token_price` (or a last known price with its date) for inactive tokens.
6. Credit and rate-limit response headers, and a per-endpoint credit table. Pain: none of 84 responses carried one; our budgets count calls and guess cost.
7. A consistent last-activity signal. Pain: `last_trade_timestamp` vs OHLCV disagreed for CLpXXH (2026-01-28 vs candles to 2026-12-01). Sketch: `last_volume_at` and `last_volume_usd` on token info, computed from the same series as OHLCV.
8. Time-scoped PnL and paginated balances. Pain: all-time only; 50 of 79 holdings.
9. Documentation fixes: `include_inactive_source` defaults to false and dead tokens 404 without it; `include_empty_intervals=true` returns the 6-month window ending at the last candle, not today (HOMELESS: 108 candles default, 183 with the flag, 175 of them zero volume); `token_price` silently drops invalid addresses; whether `token_price` above 10 addresses works as documented.
10. Mint to coin id in one batch call. Pain: today it arrives as a side effect of an OHLCV response or one `info` call per mint.
11. Wallet-level aggregates for a set of wallets, so a percentile does not need about 1,000 sampled wallets at up to 25 calls each.
12. A wallet NFT holdings endpoint. Pain: nothing from CoinGecko says what NFTs a wallet holds, so the NFT screen takes one Helius DAS call per report. Sketch: `GET /onchain/wallets/{address}/nfts` returning `{mint, collection_id, collection_name, compressed}` per item, with a collection floor price so the screen could show value from CoinGecko data.

## 6. Method and caveats

- Plan and keys: CoinGecko Analyst plan, one key. Helius key, plan tier not inspectable; whether `getTransactionsForAddress` works on the Free plan is unconfirmed.
- Dates: all probes ran 2026-12-01. History proven back to 2025-06-23 on one wallet; the true retention floor is not proven.
- Wallets: `m7VmSj...`, `GxDC9e...`, `FkaLnX...`, `8StkTM...` (bot or high-frequency traders, found through pool trades above $500), `Hq48...` (low volume), `FKeyMdbp...` and `28K7hJPL...` (pump.fun curve buyers). Whether the last two are human is not established. The 7.9% multi-hop share and the 4,030-trade sample come from bot-heavy wallets, so retail shares are untested.
- Comparison windows: `Hq48` 2026-11-02 to 2026-11-30, `GxDC` a 15-minute slice on 2026-01-29, `FKey` 2026-10-02 to 10-31, `28K7` 2026-10-06 to 11-05.
- Correction on record: the first probe's "0 bonding-curve rows in 4,030 wallet trades" came from bot wallets that never touched the curve. It measured those wallets, not CoinGecko coverage (D-009). We do not claim CoinGecko misses pump.fun.
- Not tested: CoinGecko cursor paging past page 2; rate limits at 500 RPM; `token_price` above 10 addresses; the `pools?sort=h24_volume_usd_desc` listing and the cursor parameter name in the sampler; cause of the version-1 misses; 21 of 60 GxDC transactions leave an unexplained residual in an intermediate mint; pump.fun sell `3JEjv6aa` names a different seller; Parsed Events pagination on large wallets; Wallet API price coverage beyond three mints; exact credit cost per endpoint.
- Live runs: two wallets only (`FKey...`, `28K7...`). The 2026-12-02 00:50 to 01:01 UTC run (one each plus one repeat of `28K7...`) did not record per-stage counts. Run L18 (2026-12-02, 04:12 UTC, cold cache) did, for CoinGecko and Helius calls. Helius credits were recorded only as an estimate at the documented rate for `getTransactionsForAddress` (120 per wallet: 12 pages at a flat 10 in signatures mode, `creditsForPage` in `lib/clients/helius.ts`); parsed-events credits are not observable and are not summed. Cache-hit calls and signer-filter savings were not recorded. Wall times are single runs, not averages.
- Provenance: every number here is quoted from a probe doc, the live run named above, or read from the code named beside it. The Helius credit figure is an estimate from docs.

## 7. Reproduce

One command compares CoinGecko and Helius coverage of the same wallets and saves the evidence:

```
set -a; source .env; set +a
pnpm compare:coverage FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND 28K7hJPL1KQx1ioTa2tUwA5Kzie9C5dCkFTDTuMYRV8K
```

- Script: `scripts/compare-coverage.ts` (unit tests in `tests/scripts/compare-coverage.test.ts`). It reuses `fetchWalletTransactions` and `normalizeTransactions`, so the Helius side is exactly the list the app builds. CoinGecko is `wallets/{address}/trades` in 29-day windows from 2026-01-01 to the end of the previous UTC day, cursor-paged. Joined on `tx_hash`. Hard caps: 150 CoinGecko and 40 Helius calls, stopping before the cap. Responses are cached in `data/cache/compare/` (gitignored), so a re-run the same UTC day costs no calls. Keys come from the environment and are never written anywhere.
- Evidence: `docs/research/evidence/coverage.md` (method, table, breakdowns) and `docs/research/evidence/coverage-FKeyMd.json`, `coverage-28K7hJ.json` (every join result by transaction hash).
- Measured 2026-12-02, window 2026-01-01 to 2026-12-01, calls spent: CoinGecko 24, Helius 31.

| | `FKeyMd...` | `28K7hJ...` |
|---|---|---|
| Helius swaps (not failed) | 15 | 55 |
| In both | 14 | 33 |
| Only in Helius | 1 (pump_fun, version 0) | 22 (16 pump_fun_amm, 6 pump_fun; all 22 are version 1) |
| Only in CoinGecko | 0 | 0 |
| CoinGecko transactions split in several rows | 0 | 0 |
| SOL amounts that differ by more than 0.1% | 14 of 14 (CoinGecko lower 9, higher 5) | 21 of 32 (CoinGecko lower 20, higher 1) |

What the numbers say about the gaps above:
- Confirmed: CoinGecko misses swaps that Helius sees. The misses on `28K7...` follow the transaction version Helius reports: version 1 swaps are in CoinGecko 3 of 25 times (12%); version 0 and legacy 30 of 30. On `FKey...` the one miss is a version 0 pump.fun swap, so the version is not the only cause.
- Confirmed: SOL amounts differ from the wallet's own balance change by up to 0.04 SOL per swap here, mostly lower on buys (pool side, no fees).
- Not reproduced: multi-hop splitting (0 split transactions in 47 CoinGecko transactions) and dropped hops. These two wallets are retail pump.fun traders with no Jupiter routes, so the 7.9% and 7-of-210 figures from bot wallets are neither confirmed nor contradicted. Run the script on a router-heavy wallet to measure them.
- Nothing is only in CoinGecko for these wallets, so Helius is a superset here, with the caveat that Helius swap detection also depends on our normalizer.
