# Wallet scout (partial, no shortlist yet)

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
