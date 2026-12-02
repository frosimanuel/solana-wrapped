# Wallet scout (partial, still no shortlist)

Status: **wip**. The script and ranking are built and tested; the first live run found no pipeline candidates because
of a bug in the transaction-count check (fixed afterward, not yet re-run). No wallet has been scored, so there is no
shortlist and no recommendation. Nothing here claims a wallet shows any moment.

## Method (scripts/scout-wallets.ts)
1. Discovery: `trending_pools` plus ranks 51-60 of the 24h-volume listing (top pools repeat the same arbitrage bots,
   see sampler-measurements.md), first page of each pool trades, through the sampler's `collectCandidates`.
2. Bot filter: the sampler's `classifyWallet` (B1/B2/B3) on the newest 30-day CoinGecko wallet-trades page, 1 call each.
3. Cheap rank: Helius `getTransactionsForAddress` with `transactionDetails: signatures`, blockTime from 2026-01-01,
   limit 1000, 1 call per wallet. Bands: 20-200 preferred, 201-400 allowed, above 400 skipped, under 20 thin.
4. For ranked wallets the real pipeline (`runLivePipeline`) runs locally, and `scoreMoments` checks: missed with
   ratio >= 3 within 30 days, any dodged, graveyard >= 3 dead tokens, best trade >= 2x, bad trade >= $25 loss.
   `findCover` stops the run when 3 wallets together cover all five moments.
All requests go through one counting, disk-cached (`data/cache/scout/http/`, gitignored), 2 rps fetch with hard caps
(300 CoinGecko, 80 Helius). Keys and Helius URLs are never written.

## Calls spent in the first run
CoinGecko 78 of 300 (8 discovery, 70 bot probes). Helius 8 of 80 (signature counts). Cache is on disk, so the 8 Helius
and 78 CoinGecko responses re-spend nothing on a rerun.

## What happened
210 candidates from 16 pools; 70 probed; 17 passed the bot filter; 8 got a Helius count. 2026 signature counts were
24, 49, 87, 130, 171, 304, 624, 778. The script treated any response carrying a `paginationToken` as "1,000 or more",
but Helius returns a token even on short pages (24 rows plus a token), so all 8 were wrongly skipped. Fixed:
only a full 1,000-row page counts as above the line. Correct reading: 24 (thin), 49, 87, 130, 171 (preferred),
304 (allowed); 624 and 778 skipped. Addresses were not logged in this run; they are recoverable from the cache by
rerunning, which costs 0 for the cached calls.

## Next step
```
cd /Users/cube/casa/solana-wrapped && set -a && source .env && set +a && \
SCOUT_LIVE=1 pnpm exec tsx --conditions=react-server scripts/scout-wallets.ts
```
(no `lockf`: it queues behind the sampler for the whole run). This reuses the cache, then runs the pipeline on the
preferred wallets within the remaining budget (about 222 CoinGecko, 72 Helius; roughly 3 wallets). Results append to
`data/cache/scout/results.jsonl` with moments and figures; then fill the shortlist here. Strangers' wallets: show short
addresses only, and check each on an explorer for exchange/bot/celebrity labels before baking.

## Second run (lane wallet-scout-2): budget spent, no shortlist
Run with `--cg-cap 80 --helius-cap 80` (new flags, caps now per run). Spent **CoinGecko 70 of 80, Helius 1 of 80**; 16 cache hits
(the 8 Helius counts and discovery). Fewer than the 30 CoinGecko calls one pipeline run needs remained, so the script stopped
before scoring any wallet. No wallet has a counterfactual of kind "missed" checked, no label check was made, and nothing here
recommends a wallet.

Why the budget went: the bot probe URL carried `now` to the second, so the 70 probe responses from run 1 never matched the cache
and were bought again. Fixed: probe windows now start at the UTC day floor (`dayFloor`, tested), so a rerun on the same UTC day
re-spends nothing. Run 2 itself was on a different `now`, so its 70 responses are cached under a URL that cannot be rebuilt;
the next run pays the 70 probes once more (use `--cg-cap` of at least 150), and from then on they are cached. The script now also writes
`data/cache/scout/ranked.json` (address and 2026 signature count) right after ranking, so the addresses are no longer lost.

Counts seen in run 2 (short addresses only): Gdax...X8x1=87, 5Lkz...ur3f=49, FjYg...eW9C=130, HfzG...YgMS=24 (thin),
Ehg6...Pfj9=171, one more in band; a ninth wallet was counted from the cache. These are candidates only.

## Resume (recommended next run)
```
cd /Users/cube/casa/solana-wrapped && set -a && source .env && set +a && \
SCOUT_LIVE=1 pnpm exec tsx --conditions=react-server scripts/scout-wallets.ts --cg-cap 220 --helius-cap 80
```
Expect about 70 CoinGecko for probes plus about 60 per scored wallet (2 wallets in this cap). Then per shortlisted wallet:
confirm one "missed" row against cached CoinGecko OHLCV and check one public explorer label page (record "no label" or the label).

## Third run (lane wallet-scout-2, resume): caps spent, still no shortlist
Run with `--cg-cap 220 --helius-cap 80`. Spent **CoinGecko 195 of 220, Helius 32 of 80** (script's own final line; cache hits 14).
Discovery 210 candidates from 16 pools, 70 probed, 17 kept as non-bots, 6 counted, 4 within 400 signatures
(`data/cache/scout/ranked.json`). The script stopped on "budget cap (not enough left for another wallet)" after scoring 2:

| Address | 2026 txs | Swaps | Moments | Figure (from `data/cache/scout/results.jsonl`) |
|---|---|---|---|---|
| FjYgjTBBcMmAjJg7KXKG2ame4wQYBAXdghjefHereW9C | 130 | 56 ($122 volume, 9 active days) | best | GPU 2.8x, +$2, held 0 days |
| HfzGPZXFHfu1qfp73yAhiyY5J4Ah2UR9WoLXPSRpYgMS | 24 | 1 ($779, 6 active days) | dodged | NKT sold 2026-07-04, fell 58%, $174 saved |

Neither has a "missed" moment, neither reports a graveyard of 3, and no explorer label check was made. **No wallet qualifies; nothing is recommended.**
Not yet scored (in band): Ehg6Dn1bsENcGgTQdcfe3fw69ESrprvFCixwFMG5Pfj9 (171 txs), 5WgHt6RUPix8MFEMgefFQat4pUHb4HLR6u7L1ri5i8nb (304 txs).
A scored wallet costs 120 CoinGecko calls (FjYg) down to 5 (HfzG); the 70 probes are now cached for this UTC day only.

Next run (needs about 150+ CoinGecko; use a new cap decided by the orchestrator):
```
cd /Users/cube/casa/solana-wrapped && set -a && source .env && set +a && \
SCOUT_LIVE=1 pnpm exec tsx --conditions=react-server scripts/scout-wallets.ts --cg-cap 220 --helius-cap 80
```
