# CoinGecko Pro probe, Solana on-chain endpoints

Probed 2026-12-01 with the Analyst key; 84 calls total (budget 120). Every call returned HTTP 200 except one deliberate 400. Raw responses (JSON + headers) are in the session scratchpad `cg-probe/NN-<name>.{json,headers}`. Reusable script: `scripts/probe-coingecko.sh`.

## Verdict per unknown

| # | Unknown | Verdict | Evidence |
|---|---|---|---|
| 1 | How far back do Solana wallet trades go? Does Jan 2026 come back? | **Yes, Jan 2026 comes back, and at least back to 2025-06-23.** The true floor is not proven: it is either a hard cutoff or the wallet's own first activity. | `GET /onchain/networks/solana/wallets/{addr}/trades?from&to&per_page=300`. Wallet `m7VmSj...`: Jan 2026 = 300 trades + `next_cursor` (earliest page ts 2026-01-29); Dec 2025 = 300 + cursor; Nov 2025 = 300 + cursor; Oct 2025 = 0; Aug 2025 = 0. Wallet `GxDC9e...`: Jan 2026 = 300 + cursor; Oct 2025 = 300 + cursor; Jun 2025 = 109 trades, earliest 2025-06-23T14:38Z, no cursor; May, Mar, Jan 2025 and Jun 2024 = 0. Wallets `FkaLnX...` (data Apr-Nov 2026, none Jan-Mar 2026 or Dec 2025) and `8StkTM...` (Jan 2026 yes, Oct 2025 and Jun 2025 empty) look like inactivity, not a limit. 526 days of history is proven reachable. An empty window returns `{"data":[],"meta":{"next_cursor":null}}` with HTTP 200, so empty is indistinguishable from "outside retention" without a second wallet. `from`/`to` are NOT required: `?per_page=5` alone returned 200 (latest trades). A window over 30 days returns **400** `{"status":{"error_code":400,"error_message":"Invalid range: window cannot exceed 30 days."}}`. Pages are newest first. |
| 2 | DEX coverage | **Broad, but no pump.fun bonding-curve trades and multi-hop swaps arrive as separate legs.** | 4,030 trades sampled across 16 responses. DEX list below. `pumpswap` appears (146 trades, post-graduation AMM); `pump-fun` (bonding curve) never appears in wallet trades, though the `pump-fun` dex does exist as a pool (new_pools, pool trades). Meteora is the biggest source (meteora 1,195 + meteora-damm-v2 163). Multi-hop: each pool hop is its own row sharing `tx_hash`; 277 of 3,513 distinct tx hashes (7.9%) had 2 to 5 rows. The row `id` ends `_<index>_<unix ts>`, so legs are distinguishable. No Jupiter label exists: only the underlying pool dex is reported. SOL appears as wrapped SOL `So111...112` in 2,246 rows, USDC `EPjFWd...` in 2,729 rows, native `1111...` in 0 rows. Each row is a single pool swap with `from_token`/`to_token` and `kind` buy/sell relative to the pool's base token. `include_anomalous=true` on a 16-trade wallet window returned 16 vs 16, all `is_anomalous:false`; 0 of 4,030 sampled trades were anomalous, so the filter effect is untested. |
| 3 | Credit weight per endpoint | **Not observable from the API.** No credit or rate-limit header exists. cube must read the dashboard. | See Headers section. 84 calls were made; check the dashboard delta and map it to this call mix: 41 wallet-trades calls (incl. 1 deliberate 400 and 1 without from/to), 1 PnL, 1 balances, 1 transfers, 2 pool listings (trending, top) + 1 new_pools, 4 pool-trades/pool-info on non-wallet pools + 4 on pump.fun pools, 21 token/ohlcv calls, 13 dead-token candidate calls, 1 simple token_price (counts from file names, approximate). No 429 seen at ~0.3 s spacing. |
| 4 | Do pre-graduation pump.fun tokens have OHLCV? | **No, not for graduated tokens.** | GROKTIMUS `569Mcff...pump` graduated 2026-11-29T22:22:07Z. `tokens/{addr}/ohlcv/hour?limit=1000` = 44 candles, earliest 2026-11-29T22:00Z (the graduation hour); `ohlcv/day` = 3 candles. Its bonding pool `2vMbS9...` (dex `pump-fun`, created_at = graduation time, reserve 0.0) has 1 hourly candle (22:00Z) and `pools/{pool}/trades` = empty. `launchpad_details` is populated (`graduation_percentage 100`, `completed true`, `completed_at`, `migrated_destination_pool_address`). Un-graduated pump.fun pools are indexed live: a pool created 17:27Z had trades and 1 minute candle, and token info showed `graduation_percentage 0.0, completed false`. HOODGAS `Dg9AUp...pump` (new pumpswap pool, `launchpad_details: null`): 1 day candle, 1 hour candle. |
| 5 | New wallet endpoints rough edges | **Works, with these edges.** | (a) Balances: `total_holdings` 79, `balances` array 50, no `meta`/cursor, so truncated. (b) PnL is all-time only: no time-scoping params in the response, `total_tokens` 39 equal to `token_stats` length, buy/sell counts in the millions (this wallet is a bot), `unrealized_pnl_usd` null for USDC. (c) Transfers: 100 rows per page with `meta.next_cursor`; includes native SOL fee-style transfers (token `1111...`, e.g. 0.000006 SOL). (d) Empty windows return 200 with empty data. (e) `last_trade_timestamp` on a token can disagree with its OHLCV: `CLpXXH...pump` reported last trade 2026-01-28 but had day candles with volume through 2026-12-01. (f) `tokens/{addr}/ohlcv/day?limit=365` returned only 183 candles. |

## Example trade object (wallet trades, pumpswap leg)

```json
{
 "id": "solana_475550875_33cNN3...SeXCcYQ_<index>_<ts>",
 "type": "trade",
 "attributes": {
  "pool_address": "2uF4Xh61rDwxnG9woyxsVQP7zuA6kLFpb3NvnRQeoiSd",
  "pool_dex": "pumpswap",
  "block_number": 475550875,
  "block_timestamp": "2026-11-29T23:55:29Z",
  "tx_hash": "33cNN3BdoZySQuF5CxTXnNoP1vbjqZioxnrgAFiMA1RJVyQdjV5iKd61cQN7RUQx8kaAsQd9Q8hL1o6RqSeXCcYQ",
  "tx_from_address": "FkaLnX17cXZGyeu3kZGdHCNdFMJJzBrPPYVvd18B3MZp",
  "kind": "buy",
  "from_token_address": "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
  "to_token_address": "pumpCmXqMfrsAkQ5r49WcJnRayYRqmXz6ae8H7H9Dfn",
  "from_token_amount": "806.088469",
  "to_token_amount": "302259.185688",
  "price_from_in_usd": "1.0009684907102452...",
  "price_to_in_usd": "0.0026644073945328...",
  "price_from_in_currency_token": "0.0140056400966573",
  "price_to_in_currency_token": "0.0000372806250996186",
  "volume_in_usd": "806.8691581938622776...",
  "is_anomalous": false
 }
}
```

(The `id` suffix is abbreviated here; the full id is in the saved JSON. Pool-level trades (`pools/{pool}/trades`) have the same fields minus `pool_address` and `pool_dex`.) Prices are long decimal strings; amounts are already decimal-adjusted. Response top level: `data[]`, `meta.next_cursor` (base64).

## DEX names seen in wallet trades (4,030 trades)

meteora 1,195; raydium-clmm 876; orca 696; raydium 460; pancakeswap-v3-solana 325; meteora-damm-v2 163; pumpswap 146; byreal 86; defituna 80; zerofi 2; saros-amm 1.

Seen as pool dex ids elsewhere (new_pools, token pools, not in wallet trades): `pump-fun` (bonding curve), `meteora-dbc`, `hadron`.

Multi-leg distribution (rows per `tx_hash`): 1 row = 3,236 txs; 2 = 102; 3 = 125; 4 = 35; 5 = 15. Note the sample is dominated by bot wallets that arbitrage, so real multi-hop share for a retail wallet is untested.

## OHLCV depth

| Token | Endpoint and params | Candles | Earliest | Latest | Notes |
|---|---|---|---|---|---|
| WIF `EKpQGS...` | `tokens/{a}/ohlcv/day?limit=365` | 183 | 2026-06-02 | 2026-12-01 | `limit=1000` gives the same 183. |
| WIF | same + `before_timestamp=1780272000` (2026-06-01) | 182 | 2025-12-02 | 2026-06-01 | Paging back works, about 6 months per call. |
| WIF | same + `before_timestamp=1767225600` (2026-01-01) | 184 | 2025-07-02 | 2026-01-01 | |
| GROKTIMUS `569Mcf...pump` (graduated 2026-11-29) | `ohlcv/day?limit=365` | 3 | 2026-11-29 | 2026-12-01 | |
| GROKTIMUS | `ohlcv/hour?limit=1000` | 44 | 2026-11-29T22:00Z | 2026-12-01T17:00Z | Starts at graduation. |
| GROKTIMUS bonding pool `2vMbS9...` | `pools/{p}/ohlcv/hour` and `/minute` | 1 each | 2026-11-29T22:00Z | same | No pre-graduation history; pool trades empty. |
| HOODGAS `Dg9AUp...pump` | day / hour | 1 / 1 | 2026-12-01 | 2026-12-01 | Brand new pool. |
| Fartcoin `9BB6NF...pump` | day limit 365 | 183 | 2026-06-02 | 2026-12-01 | Same cap as WIF. `include_inactive_source=true` gave identical output. |
| HOMELESS `BNs4XQ...pump` | day limit 365 + inactive | 108 | 2025-09-14 | 2026-11-24 | 108 candles spanning 14 months: **days without trades are skipped, not zero-filled**. |
| CLpXXH...pump | day limit 365 + inactive | 112 | 2026-01-28 | 2026-12-01 | + `before_timestamp=1780272000`: 77 candles, 2026-01-28 to 2026-05-29. |

OHLCV row shape: `[unix_ts, open, high, low, close, volume_usd]`; meta carries `base`/`quote` with `coingecko_coin_id`. Quote is the pool's quote token (SOL in these calls), so prices are denominated in SOL unless a `currency=usd` parameter is used (not tested here, the values for GROKTIMUS 0.00063 match the USD price of 0.000636 from `token_price`, so these candles look USD-denominated; WIF's first fetched price was not cross-checked).

## Dead-token check

Token HOMELESS `BNs4XQRzJcMC1pqhKKjfsJrmFXHXoWhaGo2D1DJGpump` (pump.fun graduate, `completed_at` 2025-09-14), found via an old wallet trade:
- `tokens/{a}?include_inactive_source=true`: `last_trade_timestamp` 2026-11-24T17:40:37Z, `volume_usd.h24` 0.0, `total_reserve_in_usd` 3,007.98 (still non-zero), `launchpad_details.completed` true.
- Last candle with volume > 0 in `ohlcv/day`: 2026-11-24, volume 0.0202 USD, close 1.576e-06. Candles after that date do not exist (sparse series).
- Reading: reserve is $3k yet the last real volume is dust on 2026-11-24, consistent with the CONTEXT.md rule "derive death from the last candle with volume > 0, not from reserve". This token is "dead" only to the degree of dust-level volume (a $0.02 candle), so a volume threshold will be needed.
- Contradiction case: CLpXXH (`last_trade_timestamp` 2026-01-28, reserve $1,975) still had candles with volume to 2026-12-01 (last day volume 0.216). `last_trade_timestamp` and the OHLCV pool are not the same source.
- Of 8 tokens taken from old wallet trades and checked via token info, 6 were still trading actively (Fartcoin, pippin, ELON, arc, jellyjelly, Coinomi); only HOMELESS and CLpXXH looked inactive on `last_trade_timestamp`, and CLpXXH turned out to still have candles.

## Other shape notes

- `GET /onchain/simple/networks/solana/token_price/{addrs}` (10 addresses): `data.attributes.token_prices` = object keyed by address with USD price strings. 9 of 10 keys returned; the invalid address (`1111...`, 39 chars) was silently omitted, no error.
- `wallets/{a}/pnl?networks=solana`: `data.attributes` keys `wallet_address, total_realized_pnl_usd, total_unrealized_pnl_usd, total_tokens, networks[], token_stats[]`; each token stat has `average_buy_price_usd, average_sell_price_usd, total_buy_count, total_sell_count, total_buy_token_amount, total_sell_token_amount, total_buy_usd, total_sell_usd, realized_pnl_usd, unrealized_pnl_usd`. No time params.
- `wallets/{a}/balances?networks=solana`: `data.attributes` keys `total_value_usd, total_holdings, networks[], balances[]` (50 of 79); each balance has `coingecko_coin_id, balance_raw, balance, price_usd, value_usd, h24_price_change_percentage, total_reserve_in_usd`.
- `wallets/{a}/transfers`: 100 rows, `meta.next_cursor`; fields `direction, token_address, amount_raw, amount, block_timestamp, from_address, to_address, name, symbol, decimals`.
- Wallet trade rows include `pool_address` and `pool_dex` (pool-level trade rows do not).

## Headers found

All 84 `.headers` files hold only generic headers: `date, content-type, x-frame-options, x-xss-protection, x-content-type-options, x-permitted-cross-domain-policies, referrer-policy, access-control-*, vary, etag, cache-control, x-request-id, x-runtime, content-security-policy, cross-origin-*, permissions-policy, cf-cache-status, server (cloudflare), cf-ray`. `access-control-expose-headers: link, per-page, total` appears but those headers were not returned on these responses.

**There is no `x-ratelimit-*`, `x-cg-*`, `retry-after` or credit header.** Credit cost per endpoint must be read from the dashboard (cube). `x-runtime` was 1.4 s on a 300-row wallet trades call. No 429 at 0.3 s spacing (about 3 req/s).

## Test wallet addresses (public, taken from SOL/USDC and GROKTIMUS pool trades > $500)

| Wallet | Profile | Notes |
|---|---|---|
| `FkaLnX17cXZGyeu3kZGdHCNdFMJJzBrPPYVvd18B3MZp` | Bot (300 trades in 15 minutes) | Data in Nov, Jun, Apr, May 2026; none in Jan-Mar 2026 or Dec 2025. |
| `m7VmSjdSN6isudY6PVRa7GuZbG8rPBpB2X2DGHR5awz` | High-volume bot, 2.5M buys all-time, $1.4M balance | Data Nov 2025 to Nov 2026; none Oct 2025 and earlier. Used for PnL, balances, transfers. |
| `GxDC9e7SP9mzhDo4re5HbpLa2RW7gB9DtmThx4i4pXSq` | Active trader | Data back to 2025-06-23. |
| `Hq48KhQV8qCL8YFHBL2eqgKTH1WvLXJCMpDJaTtfcR3e` | Memecoin trader (pump token pool) | Only 16 trades in the last 30 days, none in Jan or Jun 2026 windows. |
| `8StkTM9BXnsWwWcbihCL8pUn9xBePvjQfXHqTkNjuyGD` | Active trader | Jan 2026 yes; Oct 2025 and Jun 2025 empty. |
| `Jd97uyw9wb6PxV2jawAjS7aU6XUMHbcfn4En8xRP7Mg`, `CQw2BBd1Sk66a4A52vg3ZYfUPNYfXgSPVtM4wNXNpPzf` | Pool-trade wallets | Mar and Jun 2025 windows empty. |

None of these is a retail wallet, so they do not represent a typical user's trade mix.

## Implications for the CoinGecko and Helius split (facts only)

- Wallet trades returned data for Jan 2026 (3 of 5 wallets queried) and down to 2025-06-23 (1 wallet). Empty windows return HTTP 200 with `data: []`, so empty cannot be told apart from "before retention".
- Wallet trades are limited to 30-day windows (400 above), 300 rows per page with a cursor. A dense bot wallet fills 300 rows in 15 minutes; a year for such a wallet needs many cursor pages (not measured).
- pump.fun bonding-curve swaps are absent from the 4,030 wallet trades sampled. `pumpswap` (post-graduation) is present. Pre-graduation OHLCV is absent for a graduated token (earliest candle = graduation hour; the bonding pool has 1 candle and no trades).
- Multi-hop swaps arrive as one row per pool hop, no aggregator name. 7.9% of tx hashes had more than one row, in a bot-heavy sample.
- Token day OHLCV returns at most about 183 candles per call (about 6 months) and needs `before_timestamp` paging for a full year (2 calls). Days with no trades are omitted, not zero-filled.
- Balances are a truncated snapshot (50 of 79 holdings, no cursor). PnL is all-time only. Transfers have cursor paging and include native SOL micro-transfers.
- `last_trade_timestamp` and OHLCV disagreed on one token (CLpXXH).
- No credit/rate-limit headers exist; the credit weight per endpoint is not visible from the API.
- Not tested: a retail-style wallet with pump.fun bonding-curve buys, `include_anomalous=true` on a wallet that has anomalies, Jupiter-routed swaps of 3 or more pools in one tx for a non-bot wallet, rate-limit behaviour at 500 RPM, Dec 1-2026-wide behaviour of cursor paging past page 2.

## Addendum: standard endpoints (probe 2)

Appended 2026-12-01 from `docs/research/coingecko-probe-2-2026-12-01.md` (details there). Base `https://pro-api.coingecko.com/api/v3`. Cost per call: unknown for all rows.

| Path | Params used | What it gives |
|---|---|---|
| `/coins/{id}/market_chart/range` | `vs_currency=usd`, `from`, `to` (unix s), optional `interval=daily\|hourly` | `prices`, `market_caps`, `total_volumes` as `[ms, value]`. Over 90 days: daily at 00:00Z (335 points for 2026-01-01 to now); 2 to 90 days: hourly unless `interval=daily`. Tested for `solana` and `dogwifcoin`. |
| `/coins/{id}/history` | `date=DD-MM-YYYY`, `localization=false` | One day's `market_data.current_price/market_cap/total_volume` in 62 currencies, plus `image`, `public_interest_stats`. SOL 2026-06-15 = 71.218 USD, equal to the market_chart point. |
| `/coins/solana/contract/{mint}` | none | Full coin object (97 KB) with `id` for a listed mint; 404 `{"error":"coin not found"}` for an unlisted mint. |
| `/coins/{id}` | id = a mint string | 404 `{"error":"coin not found"}` for long-tail mints. |
| `/onchain/networks/solana/tokens/{mint}` | none | `coingecko_coin_id`, `price_usd`, `fdv_usd`, `total_reserve_in_usd`, `volume_usd`, `market_cap_usd`; `relationships.top_pools` (3 ids). |
| `/onchain/networks/solana/tokens/{mint}/info` | none | `coingecko_coin_id`, `gt_score`, `categories`, `holders`, `mint_authority`, `freeze_authority`, `is_honeypot`, socials, `description`. |
| `/onchain/networks/solana/tokens/{mint}/pools` | none | 20 pools in one response, no `meta`/`links`; first = top pool; includes pools where the token is the quote. |
| `/onchain/networks/solana/tokens/{mint}/ohlcv/day` | `limit`, `currency=usd\|token`, `include_empty_intervals`, `include_inactive_source` | Top-pool candles. Default USD. 183 candles per call. `include_empty_intervals=true` zero-fills (volume 0, OHLC = previous close). Dead token: 404 without `include_inactive_source=true`. |
| `/onchain/networks/solana/pools/{pool}/ohlcv/day` | `aggregate=1`, `limit` (max 1000), `currency`, `token`, `before_timestamp`, `include_empty_intervals` | Same candle shape per pool; USD default, `currency=token` gives SOL for a WIF/SOL pool. |
| `/onchain/simple/networks/solana/token_price/{mints}` | comma list; docs: up to 100 | `data.attributes.token_prices{mint: USD string}`; invalid strings omitted; dead token present with `null`. |
| `/simple/price` | `ids`, `vs_currencies=usd`, `include_24hr_change=true` | `{id:{usd, usd_24h_change}}`. |
| `/search/trending` | none | `coins` (15), `rwas` (7), `nfts` (7), `categories` (6) trending in 24h, with price, market cap rank and sparkline data. |
| `/onchain/networks/solana/trending_pools` | `page=1` | 20 pools with price changes, buys/sells/unique traders and volume per window (m5 to h24), reserve, dex in `relationships`. No `launchpad_details`. |
| `/onchain/networks/solana/new_pools` | `page=1` | 20 newest pools, same fields; dex ids seen: pump-fun, stonkfun, meteora-dbc, meteora-damm-v2. No `launchpad_details`. |
| `/coins/categories` | none | 782 categories with `id`, `name`, `market_cap`, `volume_24h`, `top_3_coins_id`; `solana-meme-coins` and `pump-fun` exist. |
| `/coins/markets` | `vs_currency=usd`, `category=solana-meme-coins`, `per_page=20` | 20 coins with price, market cap, rank, ATH/ATL and dates, 24h change. |
