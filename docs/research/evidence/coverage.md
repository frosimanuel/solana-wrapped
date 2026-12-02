# Coverage: CoinGecko wallet trades vs Helius swap list

Generated 2026-12-02 by `scripts/compare-coverage.ts` (`pnpm compare:coverage <wallet...>`). Nothing here is hand-edited.

## Method

- CoinGecko: `onchain/networks/solana/wallets/{address}/trades`, `per_page=300`, 29-day windows (the API rejects more than 30 days) from 2026-01-01T00:00:00Z to the end of the previous UTC day, following `meta.next_cursor`. Rows deduped by `id`.
- Helius: the pipeline's own stages. `fetchWalletTransactions` (`getTransactionsForAddress`, full details, plus `POST /v1/parsed-events/transactions` labels) then `normalizeTransactions`. A Helius swap is a normalized `swap` event that did not fail. Version is the `version` field of the full transaction.
- Join key: transaction signature = CoinGecko `tx_hash`. A CoinGecko transaction can have several rows (one per pool hop).
- Amount comparison: for swaps present on both sides with a SOL leg, the wallet's SOL according to Helius (balance deltas or summary) against CoinGecko's net SOL over all hop rows (SOL out minus SOL in for a buy). Different means more than 0.1% apart.
- Calls are counted by the budgeted fetch wrapper (retries included). Re-runs read `data/cache/compare/` and cost no calls; the call rows show the cumulative cost of filling the cache.

## Results

| Measure | `FKeyMd...` | `28K7hJ...` |
|---|---|---|
| Helius swaps (not failed) | 15 | 55 |
| CoinGecko rows | 14 | 33 |
| CoinGecko distinct transactions | 14 | 33 |
| Swaps in both | 14 | 33 |
| Swaps only in Helius | 1 (6.7% of Helius swaps) | 22 (40.0% of Helius swaps) |
| Transactions only in CoinGecko | 0 | 0 |
| CoinGecko transactions split in several rows | 0 (0.0%; 0 rows) | 0 (0.0%; 0 rows) |
| CoinGecko rows with a SOL leg shown as wSOL (So111...112) | 14 rows in 14 transactions | 33 rows in 33 transactions |
| SOL amounts compared (both, SOL leg) | 14 | 32 |
| SOL amounts that differ | 14 (CoinGecko lower 9, higher 5; sum 0.2436 SOL, max 0.0395 SOL) | 21 (CoinGecko lower 20, higher 1; sum 0.1879 SOL, max 0.0282 SOL) |
| Helius transactions fetched | 36 | 87 |
| CoinGecko calls (cumulative) | 12 | 12 |
| Helius calls (cumulative; credits est.) | 15 (120 credits, 3 parsed-events) | 16 (120 credits, 4 parsed-events) |

Total spent across the wallets listed: CoinGecko 24 of 150, Helius 31 of 40.

## FKeyMd... breakdown

Wallet `FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND`, window 2026-01-01T00:00:00.000Z to 2026-12-01T23:59:59.000Z.

| Helius protocol | Helius swaps | Also in CoinGecko |
|---|---|---|
| pump_fun | 15 | 14 (93.3%) |

| Transaction version (Helius) | Helius swaps | Also in CoinGecko |
|---|---|---|
| 0 | 15 | 14 (93.3%) |

## 28K7hJ... breakdown

Wallet `28K7hJPL1KQx1ioTa2tUwA5Kzie9C5dCkFTDTuMYRV8K`, window 2026-01-01T00:00:00.000Z to 2026-12-01T23:59:59.000Z.

| Helius protocol | Helius swaps | Also in CoinGecko |
|---|---|---|
| pump_fun | 12 | 6 (50.0%) |
| pump_fun_amm | 43 | 27 (62.8%) |

| Transaction version (Helius) | Helius swaps | Also in CoinGecko |
|---|---|---|
| 0 | 28 | 28 (100.0%) |
| 1 | 25 | 3 (12.0%) |
| legacy | 2 | 2 (100.0%) |

