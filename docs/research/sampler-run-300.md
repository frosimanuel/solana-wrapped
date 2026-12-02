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
