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

## Fourth run (lane scout-widen): seller-first discovery, no wallet meets the 3x "missed" line
Caps for the lane: CoinGecko 600, Helius 200. Spent (script's own final lines, 4 invocations): **CoinGecko 352, Helius 187**
(38/36 scoring the 2 unscored wallets, 300/146 the seller-first run, 11/2 and 3/3 two cache-backed rescores that added `missedAny`).

### Step 1: the 2 unscored in-band wallets
| Address | 2026 txs | Result |
|---|---|---|
| Ehg6Dn1bsENcGgTQdcfe3fw69ESrprvFCixwFMG5Pfj9 | 171 | 13 swaps, $703 volume, 5 active days. Moments: bad (FAUCET -$29). Cost 30 CoinGecko. |
| 5WgHt6RUPix8MFEMgefFQat4pUHb4HLR6u7L1ri5i8nb | 304 | 0 swaps priced. No moments. Cost 5 CoinGecko. |

### Step 2: what changed in discovery (`--discovery tokens`, now the default; `--discovery pools` is the old path)
Pool-trade seeding only finds whoever traded a pool today. The new path starts from the token and goes to its sellers:
1. Pool listings (trending, new 1-2, 24h volume pages 2-4: 6 calls) give 110 distinct base tokens, 2026-created pools first.
2. One day-OHLCV call per token, with the URL the pipeline itself uses, so the scoring run reuses it from the disk cache. A token is a seed when
   its 2026 peak is at least 5x the lowest low before the peak. 15 tokens checked, 12 qualified (peaks 7x to thousands of x, 44% to 96% off peak).
3. `tokens/{mint}/top_traders?traders=50&sort=total_sell_usd_desc` (1 call per seed token; endpoint is Analyst+, Beta, tokens after 2023-09,
   documented at docs.coingecko.com/reference/top-token-traders-token-address). A trader is a candidate when: no label, at most 20 trades on that
   token, $25 to $50,000 sold, exited (balance under 20% of sold value) and the token's peak is at least 3x their average sell price.
4. Wallets are ranked by how many seed tokens they exited early, then by peak over sell price (`data/cache/scout/sellers.json`), then Helius-counted.
This replaced 70 blind bot probes (70 CoinGecko) with 15 OHLCV + 12 trader calls (27 CoinGecko) and yielded 32 candidates, 7 in the tx band.
Scoring cost per wallet this run: 5 to 132 CoinGecko (the 365-tx wallet cost 132; the one-swap wallets 5 to 9).

### Scored this run (full addresses are in `data/cache/scout/results.jsonl`)
| Address | 2026 txs | Swaps / volume | Moments | Figures |
|---|---|---|---|---|
| 9B2jqR8T5NmnJBm5qQutaEWiyKF2TNsYTPPDYmaU6wjw | 62 | 1 / $13.8k | best | PUMPCHAN 7.4x, +$6,724, held 4 days |
| D7GNSmonAPpWDpcTkptDNZPMWMF64WJsRKj834eoPUao | 61 | 1 / $14.0k | none | |
| Fk42...bQo8 | 57 | 1 / $14.0k | best | PUMPCHAN 5.4x, +$7,997 |
| 9jZc...Gee3 | 48 | 1 / $12.6k | best | PUMPCHAN 4.6x, +$4,959 |
| G5L1CEjT49GfxW3zx4ZzQ96GNFaeEYHbLChBNKiNvDMS | 131 | 14 / $6.6k | best, bad | geeg 4.5x +$341; BENI -$50 |
| 44S7K1ptfUWKPQ5PbU1ZT1B48Q8E16V38t3Ud5RADa45 | 365 | 100 / $12.2k, 30 active days | dodged, graveyard, bad | 14 dead tokens (Root, HOME, Nobody, BLUEHOUSE, Faucet); Nobody sold 2026-08-19, stopped trading, $153 saved; TUTU -$114. Best miss at any ratio: 7g2x...2SpV sold 2026-08-19, 1.8x within 1 day, $76 |
| HXG18XHKJCQ3NkeQAXq5CVhQs8NyTdFdHXDWbaJ2ju3c | 390 | 21 / $894 | dodged | FTR sold 2026-10-16, fell 99%, $27 saved |

### Verdict against the current criteria
**No wallet qualifies under `MISSED_MIN_RATIO = 3` within 30 days.** Across the 9 wallets scored in this lane (plus the 2 from run 3), 0 reach 3x. The only "missed" at any ratio
among the three rescored with the new `missedAny` field is 44S7 (1.8x, $76); G5L1 and HXG1 have none. The three PUMPCHAN wallets each have one swap and
near-identical volume ($12.6k to $14.0k) on the same token, which looks like one actor or a cluster: not a believable demo of a person, and not independent.
Caveats: the sample is 11 wallets and 3 `missedAny` readings, so this shows the 3x line is rare, not that it is impossible. The engine itself only needs
1.2x and $50 (`lib/report/pricing/constants.ts`), so a miss shows up in the product at far lower ratios.

### Proposed looser criterion
Missed: ratio at least 1.5x within 30 days and at least $50 missed (engine floor), replacing 3x. Under it, 44S7 (missed 1.8x, dodged, graveyard of 14, bad)
plus any "best" wallet (G5L1: 4.5x) cover all five moments with two wallets. 44S7 is the lead demo candidate: 100 swaps over 30 active days, a real
graveyard. Needed before baking: an explorer label check (not done for any wallet), and confirm the 1.8x miss against cached OHLCV for 7g2x...2SpV.
Not yet decided by the orchestrator; the code still uses 3x.

### Resume
```
cd /Users/cube/casa/solana-wrapped && set -a && source .env && set +a && \
SCOUT_LIVE=1 pnpm exec tsx --conditions=react-server scripts/scout-wallets.ts --cg-cap 400 --helius-cap 150 --trader-tokens 30 --seed-tokens 100
```
Today's listing and OHLCV responses are cached (UTC day); a different day rebuys them. More Helius budget is the binding limit (about 15 per scored wallet).
`--rescore` re-scores wallets already in results.jsonl (cache-backed, about 1 to 10 CoinGecko each) and `--only <prefix,prefix>` narrows it.

## Fifth run (lane scout-sell-anchor, 2026-12-02): sell-anchored rule, engine-confirmed qualifiers

### The rule (D-030 (2)), measured the way the engine measures it
Per sell, via the real `computeCounterfactuals` (stub ledger, closes from OHLCV):
- The sell must be at least `MIN_PARTIAL_DAYS` (7) days before asOf (2026-12-02).
- Window = daily closes from sell day+1 to +30 (`CF_WINDOW_DAYS`), capped at asOf. Closes only, never highs; days under `DEATH_VOLUME_USD` volume do not count.
- Ratio = window max close / that sell's own price (not a wallet average, not the day low).
- Scout line on top of the engine: ratio >= 3 and missed USD >= 50. A peak before the sell, or 31+ days after, does not count.
- Evidence kept per sell in `data/cache/scout/anchored.json`: mint, symbol, sell day, sell price, units, USD, peak close day, peak close, ratio, window days.

### Discovery
Stage A offline (zero calls) over the sampler cache (527 probed wallets, 300 kept), sell-day candle low as a generous proxy price. Stage B reads the real price, units and USD from CoinGecko wallet trades. Stage C runs the real pipeline on the top 5 by missed USD.

### Calls
First run: CoinGecko 133, Helius 0. Confirm run: CoinGecko 369, Helius 150 (cap hit), cache hits 172. Cumulative about 502 CoinGecko and 150 Helius, under the 1,500 / 150 caps.

### Qualifiers (top 5 by total missed USD; best sell shown)
| Wallet | Token | Sell day | Sell price | Peak close (day) | Ratio | Missed USD | Engine |
|---|---|---|---|---|---|---|---|
| DM5CjwMf...94fWq | SI | 2026-09-30 | 0.000447 | 0.004108 (10-01) | 9.19x | 9,991 | confirmed 9.16x, $9,986, 183 swaps |
| ESzv76Md...Wu5 | SIDOOR | 2026-11-22 | 0.000256 | 0.001009 (11-29) | 3.94x | 5,361 | confirmed 3.93x, 158 swaps |
| 5FZfE9Zp...ftiJ | mihao | 2026-11-10 | 0.001435 | 0.018180 (11-15) | 12.67x | 9,704 | confirmed 12.2x, $9,672, 133 swaps |
| 3DW8rAgF...mm | LARPCHECK | 2026-10-12 | 0.000211 | 0.001294 (10-18) | 6.14x | 1,565 | not run: Helius cap (STAGE_FAILED) |
| BaJxG5X7...5or | WASTED | 2026-11-05 | 0.000686 | 0.005575 (11-14) | 8.12x | 6,803 | not run: Helius cap (STAGE_FAILED) |

DM5C has 32 qualifying sells across 11 mints, which looks like a bot; check an explorer label before it leads anything.

### Fk42KRyr...GbQo8
Engine run failed on the Helius cap (STAGE_FAILED), so there is no engine result today. Its 2026-11-26 sells are under 7 days old; re-check on Dec 3 UTC (needs about 40 to 50 Helius calls).

### Recommendation
Lead demo wallet: 5FZf...ftiJ (mihao, 12.2x on closes, $9,672 missed, engine-confirmed, only 3 qualifying sells so it reads as a person). Re-verify before baking.

## Fk42 re-check (D-030), 2026-12-03
Fk42 now shows through the real engine with the 7-day gate on: PUMPCHAN sold 2026-11-26, peak 2026-11-30, 16.4x on
closes, $2,941 missed (a second sell the same day: 14.4x, $736), 4 days after the sale. Bot check passes (4.2 swaps per
active day, 0 sub-minute round trips). It is a one-token wallet with an airdrop-driven PnL, so mihao stays the richer
report. Calls: CoinGecko 8, Helius 15. Details and caveats in `docs/research/fk42-recheck.md`.
