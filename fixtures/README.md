# Fixtures

Real CoinGecko Pro (Analyst plan) responses captured on 2026-12-01 by the probe described in
`docs/research/coingecko-probe-2026-12-01.md`. Values are untouched; the only edit is row trimming
(listed below). JSON structure (`data`, `meta`, `attributes`, `relationships`) is intact, so a zod schema
written against the real API parses these files. Header dumps are not included.

Base URL is `https://pro-api.coingecko.com/api/v3`. Source files live in the probe dir
`cg-probe/` (session scratchpad, not in the repo).

## Files (`fixtures/coingecko/`)

The probe wrapper did not record the query string of each call. Params below are what the probe report and the
response contents support; entries marked "inferred" are not recorded verbatim.

| File | Endpoint path | Query params | Date | Source file | Rows kept / original |
|---|---|---|---|---|---|
| `wallet-trades-Hq48-30d.json` | `/onchain/networks/solana/wallets/{wallet}/trades` (wallet `Hq48Kh...R3e`) | `from`/`to` (30-day window ending 2026-12-01, inferred), `per_page=300` | 2026-12-01 | `20-wHq_recent.json` | 16 / 16 |
| `wallet-trades-bot-page1-trimmed.json` | same path (bot wallet `FkaLnX...3MZp`) | `from`/`to` Nov 2026 window (inferred; rows span 2026-11-29 to 2026-11-30), `per_page=300` | 2026-12-01 | `05-w1_nov.json` | 12 / 300, `meta.next_cursor` kept |
| `wallet-trades-empty.json` | same path (wallet `FkaLnX...3MZp`) | `from`/`to` Jan 2026 window (inferred), `per_page=300` | 2026-12-01 | `07-w1_jan.json` | 0 / 0, HTTP 200 |
| `wallet-trades-error-400-window.json` | same path | window over 30 days (exact values not recorded) | 2026-12-01 | `43-w_over30d.json` | HTTP 400 body |
| `wallet-pnl.json` | `/onchain/networks/solana/wallets/{wallet}/pnl` (wallet `m7VmSj...5awz`) | `networks=solana` | 2026-12-01 | `46-pnl.json` | 39 `token_stats` / 39 (not trimmed) |
| `wallet-balances.json` | `/onchain/networks/solana/wallets/{wallet}/balances` (wallet `m7VmSj...5awz`) | `networks=solana` | 2026-12-01 | `47-balances.json` | 10 `balances` / 50 (`total_holdings` 79 kept as returned) |
| `token-info-graduated.json` | `/onchain/networks/solana/tokens/{token}` (GROKTIMUS `569Mcf...pump`, `launchpad_details` populated) | `include_inactive_source=true` (inferred from probe script) | 2026-12-01 | `55-token_grok.json` | 1 / 1 |
| `pool-trades-page.json` | `/onchain/networks/solana/pools/{pool}/trades` (GROKTIMUS / wSOL pool, address not recorded in the file) | none recorded (default page, 300 rows) | 2026-12-01 | `04-pool_trades_pumpish.json` | 20 / 300, `meta.next_cursor` kept |
| `multi-hop-swap-rows.json` | rows of the wallet trades endpoint (wallet `GxDC9e...4Xq`) | `from`/`to` window ending 2026-01-01 (inferred), `per_page=300`; wrapped as `{ "data": [...] }` | 2026-12-01 | `29-wGxDC_2026-01-01.json` | 3 rows sharing one `tx_hash` (`QkzDaXLG9H...`), 3 pumpswap/pumpswap/meteora-damm-v2 legs |
| `ohlcv-day-WIF-page1.json` | `/onchain/networks/solana/tokens/{token}/ohlcv/day` (WIF `EKpQGS...`) | `limit=365` | 2026-12-01 | `50-ohlcv_day_wif.json` | 183 / 183 candles (2026-06-02 to 2026-12-01) |
| `ohlcv-day-WIF-page2.json` | same path (WIF) | `limit=365`, `before_timestamp=1780272000` (2026-06-01) | 2026-12-01 | `58-ohlcv_day_wif_before_jun1.json` | 182 / 182 candles (2025-12-02 to 2026-06-01) |
| `ohlcv-day-dead-HOMELESS.json` | same path (HOMELESS `BNs4XQ...pump`) | `limit=365`, `include_inactive_source=true` (per probe report; file 83 params not recorded verbatim) | 2026-12-01 | `83-dead_homeless_ohlcv_day.json` | 108 / 108 candles; last volume candle 2026-11-24 |
| `token-price-multi.json` | `/onchain/simple/networks/solana/token_price/{addresses}` | 10 comma-separated addresses; 9 returned, invalid one silently dropped | 2026-12-01 | `84-simple_token_price.json` | 9 prices / 9 |

## Known shape facts

- Wallet trades are newest first, 300 rows per page, cursor in `meta.next_cursor` (base64, `null` on the last page).
- Empty window is HTTP 200 with `{"data":[],"meta":{"next_cursor":null}}`; a window over 30 days is HTTP 400
  `{"status":{"error_code":400,"error_message":"Invalid range: window cannot exceed 30 days."}}`.
- SOL appears as wrapped SOL `So11111111111111111111111111111111111111112` (`So111...112`), never native `1111...`.
- Multi-hop swaps arrive as one row per pool hop sharing `tx_hash`; the row `id` ends `_<index>_<unix ts>`; no aggregator label.
- Wallet trade rows carry `pool_address` and `pool_dex`; pool-level trade rows do not. Prices and amounts are decimal strings.
- Wallet trades never contain pump.fun bonding-curve swaps; `pumpswap` (post-graduation) does appear.
- OHLCV candles are sparse (days without trades are omitted) and `day` returns about 183 candles per call.
- `balances` is a truncated snapshot (50 of 79, no cursor). PnL is all-time only.
- No credit or rate-limit headers exist on any response.
- `data.id` on OHLCV and token-price responses is a per-response UUID, not a credential; verified distinct from both API keys on 2026-12-01.

## Secret check

Grep for key patterns run on 2026-12-01 over the whole source dir before copying and over `fixtures/coingecko/` after.
Key patterns (exact): `grep -rEn 'CG-[A-Za-z0-9]{15,}|x-cg-pro-api-key' fixtures/coingecko/` -> 0 matches in `fixtures/coingecko/`.
(This README is excluded because it quotes the pattern.)
The UUID pattern `[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}` does match the 4 OHLCV/token-price
fixtures, one `data.id` each; reviewed and cleared by the orchestrator on 2026-12-01 as response object ids,
not credentials. It also matched every `.headers` file (`x-request-id`), none copied.
