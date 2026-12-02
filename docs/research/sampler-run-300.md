# Sampler run to 300 wallets: kill-safety, cache replay, resumed live run

2026-12-02. Lane `sampler-run-300`.

## What changed (all tests first)
- Wallet log (`--wallet-log`) is append-only. It was truncated on every start (that is how the 217-wallet log fell to 7 lines). A wallet already in the log is not logged again on replay.
- The artifact and its `.log.json` are written atomically (temp file in the same directory, then rename; `lib/report/percentile/sampler/atomic-write.ts`). `runSampler` calls `onCheckpoint` every 10 kept wallets, and the CLI rewrites the artifact there and at exit.
- SIGINT and SIGTERM abort cleanly: the current wallet finishes, the artifact is written, stop reason `aborted`. A second signal force-quits.
- New `--offline`: rebuild from the cache only, no key, no ledger, no network. The first uncached request ends the run with stop reason `cache-miss`.
- Tests: `tests/scripts/sample-wallets-killsafe.test.ts` (6 tests). Four failed first for the right reasons (truncation, no checkpoint, no `--offline`). The "rerun replays with zero fetches" test with a counting fake fetch was already green: the disk cache was never the problem, the truncation and the end-only artifact write were.

## Cache replay
`--offline --target 300` over `data/cache/sampler` (about 2,326 files): 217 wallets probed, 48 kept, 0 network calls (offline mode has no fetch path at all; the daily ledger file did not move, 1816 before and after).

## Daily cap check
The ledger (`data/cache/sampler/calls-2026-12-02.json`) is keyed by UTC day and counts every HTTP attempt. Last night's run started at 2026-12-02T01:22:39Z (`run-300.start`), after 00:00 UTC, so the whole run is in today's file: 1816 calls at 02:03Z. Cap 8000 therefore leaves about 6,180 calls today. The 6000 fallback was not needed.

## Live run
- Started 2026-12-02T02:05:13Z, PID 43638 (pnpm wrapper; the node child is 43655), not under lockf.
- Command (from the repo root, key from `.env`, never printed):
  `set -a; source .env; set +a; SAMPLE_LIVE=1 SAMPLE_DAILY_CAP=8000 nohup pnpm exec tsx --conditions=react-server scripts/sample-wallets.ts --target 300 --max-calls 12000 --out data/cache/percentile-sample.local-300.json --wallet-log data/cache/sampler/wallets-300.jsonl > data/cache/sampler/run-300-resume.log 2>&1 &`
- Rate: 3 requests per second ceiling; observed about 1.5 per second. Replayed wallets cost 0 ledger calls (first 48 kept were replayed with the ledger flat). New wallets cost about 38 calls per kept wallet.
- Expected finish: the daily cap (8000) stops it at about 150 to 160 kept wallets around 03:15Z. Reaching 300 needs about 9,500 more calls, so the rest runs after 00:00 UTC on Dec 3 with the same command (cache and log resume; the ledger resets). Note `--max-calls` also counts replayed calls, so 12000 is enough for one more session.
- The artifact is `data/cache/percentile-sample.local-300.json` (checkpointed every 10 kept). It is NOT copied to `data/percentile-sample.json`.

## Check progress
- `tail -3 data/cache/sampler/run-300-resume.log`
- `cat data/cache/sampler/calls-$(date -u +%F).json` (calls today)
- `grep -c '"kept":true' data/cache/sampler/wallets-300.jsonl` (kept wallets)
- `pgrep -f "tsx.*sample-wallets"` (alive)

## Stop cleanly
`kill -TERM 43638 43655` (or `pkill -TERM -f "tsx.*sample-wallets"`). It finishes the current wallet and writes the artifact and log. Do not use `kill -9`.

## D-036: dust rule B4 and the rebuilt sample (lane 22, 2026-12-02)

The freeze review found that the "top N%" came from a sample full of dust wallets. B4 drops them.

**Rule B4.** A wallet is dropped when its average trade is under $1, where average trade is total USD volume divided by trades (`coingeckoTotals(rows).volumeUsd / tradesCount`). The threshold is `BOT_DUST_AVG_TRADE_USD = 1` in `lib/report/percentile/constants.ts`. B4 runs only on fully fetched rows, after B1, B2, B3 and the inactive check. It is not applied at the probe: the probe sees only the newest 30 days and could drop a wallet that the full year would keep.

**Rebuild.** Offline only: `scripts/sample-wallets.ts --offline --target 300` over `data/cache/sampler`. Zero network calls. The daily ledger `calls-2026-12-02.json` read `{"count":6202}` before and after.

| | Before | After |
|---|---|---|
| Kept wallets | 300 | 59 |
| Probed | 527 | 527 |
| Candidates | 900 | 900 |
| Dropped B1 / B2 / B3 | 155 / 51 / 12 | 155 / 51 / 12 |
| Dropped B4 (dust) | not a rule | 241 |
| Inactive | 9 | 9 |
| Truncated (read partially) | 5 | 1 |

Cross-check from `data/cache/sampler/wallets-300.jsonl` (527 lines, 300 kept): exactly 59 of the 300 have volume over trades of at least $1.

**The three clusters among the 241 dropped.** Average trade under $0.05: 107 wallets. From $0.05 to $0.20: 65. From $0.20 to $0.50: 68. One wallet sits at about $0.51. The full range is $0.02 to $0.51.

**What this does to the product.** 59 is under `MIN_SAMPLE_SIZE` (100), so `rankAgainstSample` returns `shown: false` ("sample too small"). The report has no percentile section, the deck has 6 slides, and the three baked fixtures carry no rank. No fake or reduced-confidence rank is shown.

**Top-up to 100 (cube runs this; it spends credits).** Start after 00:00 UTC on Dec 3 so the daily ledger is fresh. `--target` counts wallets kept after B4, so 100 is the goal:

```
set -a; source .env; set +a; SAMPLE_LIVE=1 SAMPLE_DAILY_CAP=8000 nohup pnpm exec tsx --conditions=react-server scripts/sample-wallets.ts --target 100 --max-calls 12000 --out data/cache/percentile-sample.local-100.json --wallet-log data/cache/sampler/wallets-300.jsonl > data/cache/sampler/run-100.log 2>&1 &
```

The cache and the wallet log resume, so the 527 probed wallets replay for free. Then copy the artifact to `data/percentile-sample.json` and run `pnpm demo:rerender` plus the percentile fixture refresh.

**Estimate, not a measurement.** The first run spent about 6,200 calls to probe 527 wallets (about 11.8 calls per probed wallet) and 59 of the 300 kept ones pass B4, which is about 105 calls per passing wallet. Reaching 100 needs 41 more passing wallets, so roughly 4,300 calls, about half of one daily cap of 8,000. Only 373 candidates (900 minus 527) are unprobed, and at the observed pass rate (59 of 527, about 11%) they would yield only about 42. That is barely enough, so the run may stop with reason `candidates-exhausted` below 100. If so, rerun with a larger `--candidates` value (for example 1500); the first 900 should replay from the cache, but that is not verified.
