# CoinGecko probe 2: standard endpoints and denomination (2026-12-01)

Scope: verify the standard (non-onchain) endpoints proposed in `docs/plans/2026-12-01-mvp-plan.md` section 10, and settle the denomination of onchain day OHLCV. Base `https://pro-api.coingecko.com/api/v3`, Analyst plan. Run on 2026-12-01 about 21:55 to 22:00 UTC. Credit cost per call is unknown (no header). Docs read from `docs.coingecko.com/reference/*.md` (no key) before calling.

## Verdicts

### Q1. SOL/USD daily series: **one call covers the year, daily points at 00:00 UTC**
- `GET /coins/solana/market_chart/range?vs_currency=usd&from=1767225600&to=1796162214` -> 200. Keys `prices`, `market_caps`, `total_volumes`, each 335 rows `[ms_timestamp, value]`.
- First point 2026-01-01T00:00Z (124.5210717), last 2026-12-01T00:00Z (72.4761695). Spacing 86,400 s on 334 of 334 gaps. No point for the current (partial) day although `to` was 21:56Z.
- Docs: auto granularity is 5-minutely for 1 day from now, hourly for 2 to 90 days, daily (00:00 UTC) above 90 days. `interval=daily|hourly` is listed (hourly: any 100 days; `5m`, `1m` Enterprise only). Values may be revised for 2 days.
- Tested: a 30-day window with no `interval` returned 721 points at 3,600 s spacing (hourly). Same window with `interval=daily` returned 31 points at 86,400 s. Year window with `interval=daily` returned a body whose `prices` equal the auto call exactly (335 points).
- `GET /coins/solana/history?date=15-06-2026&localization=false` -> 200. Top keys `id, symbol, name, image{thumb,small}, market_data, public_interest_stats{alexa_rank,bing_matches}`. `market_data` has only `current_price`, `market_cap`, `total_volume`, each an object of 62 currency keys. `current_price.usd` = 71.21816957667109, identical to the `market_chart/range` point for 2026-06-15T00:00Z.
- Cross-check today: `simple/price` solana 73.12, onchain `token_price` wSOL 73.46288, last daily point (Dec 1 00:00Z) 72.476.

### Q2. Listed token USD series: **`coingecko_coin_id` is on both onchain token endpoints; the market_chart year is one daily call; onchain day candles are USD**
- `GET /onchain/networks/solana/tokens/EKpQGS...zcjm/info` -> 200. `data.type` `token`; attributes include `coingecko_coin_id: "dogwifcoin"`, `gt_score`, `categories`, `holders`, `mint_authority`, `freeze_authority`, `is_honeypot`, `description`, socials (27 keys).
- `GET /onchain/networks/solana/tokens/EKpQGS...zcjm` -> 200. 13 attributes incl. `coingecko_coin_id: "dogwifcoin"`, `price_usd`, `fdv_usd`, `total_reserve_in_usd`, `volume_usd`, `market_cap_usd`; `relationships.top_pools` lists 3 pool ids.
- `GET /coins/dogwifcoin/market_chart/range?vs_currency=usd&from=1767225600&to=1796162214` -> 200. 335 points, 2026-01-01 (0.2698931) to 2026-12-01 (0.1404063), 86,400 s spacing (same shape as Q1).
- Extra: `GET /coins/solana/contract/EKpQGS...zcjm` -> 200, 97 KB full coin object, `id: "dogwifcoin"`, keys include `platforms`, `detail_platforms`, `categories`.

**Denomination table (Q2).** Candles: fixtures `ohlcv-day-WIF-page1/page2.json` (token-level `tokens/{mint}/ohlcv/day`, no `currency` param, 365 candles 2025-12-02 to 2026-12-01). CG = `market_chart` dogwifcoin price at 00:00Z of the day.

| Day | CG price | Candle open | Candle close | CG / open | CG / close | SOL/USD that day |
|---|---|---|---|---|---|---|
| 2026-01-15 | 0.41017 | 0.410452 | 0.386556 | 0.999 | 1.061 | 146.51 |
| 2026-03-15 | 0.16641 | 0.166584 | 0.170281 | 0.999 | 0.977 | 88.22 |
| 2026-06-15 | 0.16453 | 0.163886 | 0.167731 | 1.004 | 0.981 | 71.22 |
| 2026-09-15 | 0.18750 | 0.187836 | 0.177896 | 0.998 | 1.054 | 102.51 |
| 2026-11-15 | 0.12936 | 0.128895 | 0.133358 | 1.004 | 0.970 | 70.24 |

CG / open is 0.998 to 1.004 on all 5 days; against close it is 0.970 to 1.061 (close is end-of-day, CG point is start-of-day). A SOL-denominated candle would give ratios of about 70 to 146. CG price at 00:00Z of day D+1 divided by close of day D: 0.996, 1.000, 1.000, 1.001, 1.002. Result: the candles are USD.

### Q3. Long-tail token with no coin id: **`coingecko_coin_id` is null; `/coins/...` returns 404**
- `tokens/BNs4XQ...pump/info` (HOMELESS) -> 200, `coingecko_coin_id: null`, `categories ["Pump Fun"]`, `gt_score` 45.19.
- `tokens/569Mcf...pump/info` (GROKTIMUS) -> 200, `coingecko_coin_id: null`, `categories ["Pump Fun"]`, `gt_score` 75.06.
- `GET /coins/{mint}` for both -> 404 `{"error":"coin not found"}` (26 bytes). `GET /coins/solana/contract/{HOMELESS mint}` -> 404, same body.
- HOMELESS token-level OHLCV without `include_inactive_source=true` -> 404 `{"status":{"timestamp":...,"error_code":404,"error_message":"Not found"}}` (96 bytes), both with and without `include_empty_intervals`. With `include_inactive_source=true`: 200, 108 candles (see Q6).

### Q4. Current prices in batch: **invalid addresses silently dropped; a dead token returns its key with null; docs max is 100 addresses**
- `GET /onchain/simple/networks/solana/token_price/{10 comma-separated}` -> 200 with 10 requested (WIF, wSOL, HOMELESS, GROKTIMUS, USDC, BONK, JUP, Fartcoin, `not_a_valid_mint`, `1111111111111111111111111`). Shape `data{id, type:"simple_token_price", attributes{token_prices{mint: "price string"}}}`.
- 8 keys returned; the 2 invalid strings are absent, no error, no warning. HOMELESS (no active pool) is present with value `null`. Prices are USD strings with up to about 65 digits (wSOL "73.46288", WIF "0.13805056890293443...").
- Docs: "Supports up to 100 contract addresses per request (Analyst plan or above)"; prices in USD; unknown addresses ignored; `include_inactive_source=true` widens to pools active in the last year. Above 10 addresses not tested here.
- `GET /simple/price?ids=solana,dogwifcoin&vs_currencies=usd&include_24hr_change=true` -> 200: `{"solana":{"usd":73.12,"usd_24h_change":2.505...},"dogwifcoin":{"usd":0.138142,"usd_24h_change":0.287...}}`.

### Q5. Market context: **all five endpoints work; none of the pool listings carries `launchpad_details`**
- `GET /search/trending` -> 200, 71 KB. Top keys `coins` (15), `rwas` (7), `nfts` (7), `categories` (6). Coin item: `id, coin_id, name, symbol, market_cap_rank, thumb/small/large, slug, price_btc, score, data{price, price_btc, price_change_percentage_24h{per-currency}, market_cap, total_volume, sparkline, content}`. Trending coins today include solana (rank 7), bitcoin, official-trump. Category item: `id (number), name, top_3_coins_images, market_cap_1h_change, slug, coins_count, data{market_cap, total_volume, ...}`.
- `GET /onchain/networks/solana/trending_pools?page=1` -> 200, 20 pools, no `meta`/`links`. Attributes: `address, name, pool_created_at, base/quote_token_price_usd, base/quote_token_price_native_currency, fdv_usd, market_cap_usd, price_change_percentage{m5..h24}, transactions{m5..h24 {buys,sells,buyers,sellers,unique_traders}}, volume_usd{m5..h24}, reserve_in_usd`; `relationships` `base_token, quote_token, dex`. Dex ids in this page: pumpswap 15, meteora 2, raydium 2, orca 1. First row TRUMP / USDC.
- `GET /onchain/networks/solana/new_pools?page=1` -> 200, 20 pools, same attribute set. Dex ids: pump-fun 15, stonkfun 3, meteora-dbc 1, meteora-damm-v2 1. Newest `pool_created_at` 2026-12-01T21:57:14Z. `launchpad_details` is absent from all 40 pool rows (it exists on token info, first probe); the dex is only in `relationships.dex.data.id`.
- `GET /coins/categories` -> 200, 782 entries, keys `id (string), name, market_cap, market_cap_change_24h, content, top_3_coins_id, top_3_coins, volume_24h, updated_at`. Solana meme category exists: id `solana-meme-coins`, name "Solana Meme", market_cap 1.94e9. Also `pump-fun` "Pump.fun Ecosystem" (805M), `pump-fun-creator`, `token-2022` "Solana Token-2022", `solana-ecosystem`.
- `GET /coins/markets?vs_currency=usd&category=solana-meme-coins&per_page=20` -> 200, 20 rows ordered by market cap rank: pudgy-penguins (125), official-trump (139), bonk (156), dogwifcoin (196), useless-3, fartcoin, ... Row keys: `id, symbol, name, image, current_price, market_cap, market_cap_rank, fully_diluted_valuation, total_volume, high_24h, low_24h, price_change_24h, price_change_percentage_24h, market_cap_change_24h, market_cap_change_percentage_24h, circulating_supply, total_supply, max_supply, ath, ath_change_percentage, ath_date, atl, atl_change_percentage, atl_date, roi, last_updated`.

### Q6. Day OHLCV params: **`currency` defaults to usd; `include_empty_intervals` exists and zero-fills; `limit` above 183 changes nothing**
Pool `EP2ib6dYdEeqD8MfE2ezHCxX3kP3K2eLKkirfPm5eyMx` (WIF/SOL raydium), `pools/{pool}/ohlcv/day`, all 200, 183 candles 2026-06-02 to 2026-12-01 each:
- Docs list `aggregate` (day: `1` only), `before_timestamp`, `limit` (max 1000, default 100), `currency` (`usd`|`token`, default `usd`), `token` (`base`|`quote`|address, inverts), `include_empty_intervals` (default false), "max 6-month range per call".
- `limit=365` and `limit=1000`: both 183 candles; the lists match except 1 float last-digit difference (2026-11-30 volume 231244.39582675678 vs ...675).
- `include_empty_intervals=true` on WIF: list identical to default (WIF has no empty days in the window).
- `currency=usd`: list identical to the default call. `currency=token`: values in quote token (SOL), `meta` unchanged.
- Zero-fill proven on HOMELESS: `tokens/BNs4XQ...pump/ohlcv/day?limit=365&include_inactive_source=true` -> 108 candles over 437 days (2025-09-14 to 2026-11-24), 0 zero-volume rows. Same + `include_empty_intervals=true` -> 183 rows (2026-05-26 to 2026-11-24, the 6-month cap ending at the last candle, not today), 175 with volume 0.0, OHLC all equal to the previous close (2.3344677e-06 on the first filled rows).
- `tokens/{WIF}/ohlcv/day?limit=5&currency=token` -> 200, 5 candles; the param works at token level.

**Denomination table (Q6)**, pool EP2ib6, day open, default vs `currency=token`:

| Day | open (default) | open (`currency=token`) | default / token | CG SOL/USD at 00:00Z | CG WIF / default open |
|---|---|---|---|---|---|
| 2026-06-15 | 0.16389 | 0.0023054 | 71.09 | 71.22 | 1.004 |
| 2026-09-15 | 0.18784 | 0.0018289 | 102.70 | 102.51 | 0.998 |
| 2026-11-15 | 0.12889 | 0.0018439 | 69.90 | 70.24 | 1.004 |

Default = USD; `token` = SOL (ratio is the SOL/USD price). In `currency=token` the volume column is also in SOL (2026-12-01: 2,380 vs 174,441 USD, ratio 73.3). The first-probe fixture rows equal this pool's default rows on 181 of 183 days (the two differing: 2026-12-01 live candle, 2026-11-30 float noise).

### Q7. Multi-pool token: **20 pools returned in one page; `top_pools[0]` is the Raydium WIF/SOL pool; token-level OHLCV exists and matches that pool**
- `GET /onchain/networks/solana/tokens/EKpQGS...zcjm/pools` -> 200, 20 rows, no `meta`/`links` (`page` param not tested).
- `top_pools[0]` (token endpoint `relationships`) = `EP2ib6dYdEeqD8MfE2ezHCxX3kP3K2eLKkirfPm5eyMx` ($WIF / SOL, raydium, reserve $4,016,427, 24h volume $182,027, created 2023-11-20). The next two `top_pools` ids are `D6NdKrKN...` (orca, reserve $100,824) and `6YxMPqMW...` (raydium "wifout / $WIF", reserve $21,155). The `/pools` list opens with the same three in the same order.
- `/pools` order is not monotone in reserve or 24h volume after row 3 (row 5 reserve $2,443 sits above rows with $7,403 and $13,184). Rows include pools where WIF is the quote token (e.g. "ONE / $WIF" pump-fun, "Bonk / $WIF" orca) and 3 pump-fun pools created 2026-11-11 to 2026-12-01.
- Token-level `/tokens/{mint}/ohlcv/day` exists (docs: "most liquid pool of the token"). Its rows equal pool EP2ib6's rows (Q6), 181 of 183.

## Consequences for the plan (facts only)
- SOL/USD for the year: 1 call, `market_chart/range`, 335 points, daily at 00:00Z, ends at the last completed 00:00Z (no partial-day point). `interval=daily` not required above 90 days; required below 90 days to get daily instead of hourly.
- Amendment 1 holds: SOL USD series from the standard API, 200 under the Pro key. The wSOL onchain candles were not needed.
- Amendment 2: `coingecko_coin_id` is on `tokens/{mint}`, `tokens/{mint}/info` and in OHLCV `meta`. `market_chart/range` for a listed coin is 1 call per year, 335 daily points, value at 00:00Z. Onchain day OHLCV candles are USD by default, so the "unverified quote currency" in the amendment is resolved: USD (open of day D matches CG price at 00:00Z of D within 0.4% on 5 days).
- Mint-only tokens: `coingecko_coin_id` null and `/coins/{mint}` and `/coins/solana/contract/{mint}` are 404; onchain OHLCV is the only price series found for them.
- Onchain day OHLCV: 183 candles per call regardless of `limit`; `include_empty_intervals=true` returns the 183-day window zero-filled with previous close; a dead token needs `include_inactive_source=true` or the token endpoint is 404.
- Batch prices: up to 100 mints per call per docs (10 tested); a dead token's key is present with null, invalid strings are absent.
- Token-level OHLCV follows the top pool (EP2ib6 for WIF); other pools need pool-level calls.
- `launchpad_details` must come from token info, not from `new_pools`/`trending_pools` rows.

Calls made: 32 (budget 45). By question: Q1 5 (01, 02, 30, 31, 32), Q2 4 (03, 04, 05, 10), Q3 5 (06, 07, 08, 09, 11), Q4 2 (12, 13), Q5 5 (14 to 18), Q6 9 (20 to 28, incl. 2 HOMELESS 404s), Q7 2 (19, 29). Numbers match `_calls.log`.
Raw files: `/private/tmp/claude-501/-Users-cube-casa-solana-wrapped/53d10ebd-0f95-4564-9be3-96468b6b997f/scratchpad/cg-probe-2/` (`01-` to `32-*.json`, `_calls.log`).
