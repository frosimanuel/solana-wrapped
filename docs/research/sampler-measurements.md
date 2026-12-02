# Percentile sampler: day-3 measurements (2026-12-02 UTC)

Measured live on the Analyst plan, key from `.env` (never printed). Every request below was one raw HTTP call
with no retries, counted before it was sent. Spend: **342 CoinGecko calls** of the 400 cap. All times UTC.
Raw per-phase JSON and the measurement scripts live in the session scratchpad, not in the repo; the numbers
below are copied from them.

Note on dates: the machine clock was 2026-12-02 00:56 UTC during the run, while the sampler's default
`--as-of` is 2026-12-01 (windows end 2026-12-01 23:59:59). All "newest" timestamps below are real time.

## 0. Dry run (zero network)

`pnpm tsx scripts/sample-wallets.ts` printed (max-case plan, 3 req/s):

| Stage | Max calls | Basis |
| --- | ---: | --- |
| Pool listings | 8 | top 5 pages, trending 1, new 2 |
| Pool trades | 120 | 40 pools x 3 pages |
| Bot probe | 3,000 | 1 call per candidate (survival assumed 33%) |
| Kept wallets | 24,000 | 1,000 x (25 cap - 1) |
| Token death | 6,000 | hard cap `TOKEN_CALL_CAP` 8,000 |
| SOL day candles | 2 | |
| Calibration slice | 100 | |
| **Total** | **33,230** | about 185 min at 3 rps |

Constants: `SAMPLE_CALL_CAP` 25, `TOKEN_CALL_CAP` 8,000, `SAMPLE_RPS` 3, discovery = `tx_from_address` of
`pools/{pool}/trades` over 40 pools (10 top, 10 mid = ranks 51-60, 10 trending, 10 new) x 3 pages.

## Dashboard windows (read the delta against these)

| Phase | Start | End | Calls | Endpoints |
| --- | --- | --- | ---: | --- |
| a. pool-trades depth | 2026-12-02 00:56:00Z | 00:56:20Z | 17 | 3 pool listings, 14 pool-trades |
| b. rate ramp | 00:56:35Z | 00:57:19Z | 225 | `simple/price` (cheap) |
| c+d+e. 100-call slice | 00:58:00Z | 00:59:33Z | **100** | 60 wallet-trades, 30 token ohlcv/day, 10 pool-trades |
| **Total** | 00:56:00Z | 00:59:33Z | **342** | |

The slice (c) is the calibration number: **exactly 100 calls in the sampler's real mix** between 00:58:00Z
and 00:59:33Z, no other traffic from this key in that window except what other agents of this session did
(unknown to this lane). Phases a and b ran before it; with the daily dashboard total, the delta over the whole
00:56-00:59 span should be 342 calls, and the slice alone 100.

## a. Pool-trades paging depth

Paths: `GET /onchain/networks/solana/pools/{pool}/trades`, then `?cursor=<meta.next_cursor>` unchanged.
Cursor: base64 string, about 350 characters, `meta` holds only `next_cursor`. A page is 300 rows newest first;
the last page of a young pool has fewer rows and `next_cursor: null`.

| Pool (kind) | Pages fetched | Rows per page | Distinct `tx_from_address` per page | Reach back after 5 pages | Distinct over all pages |
| --- | ---: | --- | --- | --- | ---: |
| SOL / USDC, Orca (top 1 by 24h volume) | 5 | 300 each | 155, 138, 105, 133, 123 | **24 min** (00:55:46 to 00:32:46) | 441 of 1,500 rows |
| SOL / USDC, PancakeSwap v3 (top listing page 3, rank 41) | 5 | 300 each | 133, 134, 131, 124, 120 | **16 min** (00:56:00 to 00:40:40) | 470 of 1,500 rows |
| DAFBEAR / SOL, PumpSwap (new graduated, created 00:54:38Z) | 1 | 73 | 56 | whole life of the pool (1.5 min), no cursor | 56 of 73 rows |

- Plus one `trading_period=30d` first page per pool (3 calls): identical to the default first page (same newest
  300 rows). `trading_period` only changes how deep the cursor can go; it does not make a page reach further
  back. The docs say the default is "last 300 trades from the past 24 hours" and that `cursor`, `per_page` and
  `trading_period` need Analyst or above.
- So 3 pages on a busy pool reach back **5 to 15 minutes**: the sample is "wallets trading right now", biased
  to the most active traders (an address that trades many times appears once after dedupe, but frequent
  traders are over-represented in pool pages).
- Discovery yield: 14 pool-trades calls produced **880 distinct addresses** (62.9 per call, about **6,300 per
  100 pool-trades calls** after dedupe across those calls). The 10 first pages of pools ranked 2 to 11 in the
  slice gave 24, 21, 20, 20, 21, 92, 143, 111, 171, 107 distinct (730 over 10 calls, 73 per call). The
  top-volume pools repeat the same arbitrage bots (20 distinct per 300 rows), the mid-rank pools give 100 to 170.
  Plan assumption was 25 per call (3,000 candidates over 120 calls), so discovery is cheaper than planned.
  Cross-pool dedupe will reduce this as pools accumulate.
- The 3 listing calls cost 3 of the 17. `pools?sort=h24_volume_usd_desc&page=N` and `new_pools?page=1` worked as
  `api-live.ts` assumed (200). `new_pools` page 1 mix: 15 `pump-fun` bonding-curve pools, 2 `pumpswap`, 1
  `meteora-damm-v2`, 1 `meteora-dbc`, 1 `letsbonk-fun`: **most new pools are un-graduated bonding curves** whose
  wallets CoinGecko wallet trades may cover only partially (CLAUDE.md data-layer facts).

## b. Rate-limit ramp

Endpoint: `GET /simple/price?ids=bitcoin&vs_currencies=usd`. Requests were fired on a fixed schedule without
waiting for the previous reply. Window shortened from 20 s to 15 s per step to stay under the 400-call cap.

| Rate | Window (UTC) | Sent | HTTP 200 | Other statuses | Latency p50 / p95 / max |
| --- | --- | ---: | ---: | --- | --- |
| 2 req/s | 00:56:35 to 00:56:49Z | 30 | 30 | none | 30 / 52 / 363 ms |
| 5 req/s | 00:56:49 to 00:57:04Z | 75 | 75 | none | 29 / 50 / 224 ms |
| 8 req/s | 00:57:04 to 00:57:19Z | 120 | 120 | none | 30 / 57 / 219 ms |

No 429 up to 8 req/s sustained for 15 s. Response headers (one full set recorded): no `x-ratelimit-*`,
`retry-after`, or credit header. Present: `cache-control: max-age=30, public, must-revalidate, s-maxage=20`,
`cf-cache-status: MISS`, `x-request-id`, `x-runtime`, `x-data-source: 2.0`, `access-control-expose-headers:
link, per-page, total`. This confirms CLAUDE.md ("no rate-limit headers"). The 8 req/s test is a 15 s burst on
a cacheable endpoint, not proof that heavy endpoints (wallet trades) tolerate 8 req/s for hours; 3 req/s stays
the safe default, 5 req/s is a candidate if the wall clock matters.

## c. 100-call credit slice (the dashboard comparison)

Window **2026-12-02 00:58:00Z to 00:59:33Z**, **100 calls, all HTTP 200, zero retries**:

| Endpoint | Calls | Detail |
| --- | ---: | --- |
| `pools/{pool}/trades` (first page) | 10 | pools ranked 2 to 11 by 24h volume, 300 rows each, all with a cursor |
| `wallets/{w}/trades` | 60 | 20 wallets x windows W1 (2026-11-02..12-01), W6 (2026-06-xx), W12 (2026-01-01..05) |
| `tokens/{mint}/ohlcv/day` | 30 | `limit=365&include_inactive_source=true`, plus variants described in (e) |

The 20 wallets are every 44th address of the 880 from (a) plus the slice's own pool pages (an unweighted pick
of the discovered set). This is the mix cube compares with the dashboard credit delta. Plan weights per
endpoint are unknown until that read: if every call costs 1 credit the delta is 100.

## d. 25-call cap hit rate

First wallets-trades page for W1 (the bot probe), plus W6 and W12 pages, 20 wallets, 60 calls (inside slice c):

| Result | Wallets |
| --- | ---: |
| Dropped at probe: B1 (full page spanning under 24 h) | 7 |
| Dropped at probe: B2 (40+ distinct mints in a day) | 3 |
| Kept at probe | 11 (55%) |
| W1 page 1 had a `next_cursor` | 14 of 20 (5 of the 11 kept) |

Per kept wallet, estimated calls under the spec's order (probe + page 1 of W2..W12 = 12, plus extra cursor
pages from the rows-per-hour of a full page, 720 h per window / page span in hours): 17, 12, 12, **25+**
(996m3u: W1 about 5 pages, W6 about 14 pages), 13, 12, 12, 13, 13, 12, 12; mean **13.9 calls**, 1 of 11
(**9%**) hits the cap. Small sample, only 3 of 12 windows per wallet were fetched, so unfetched windows are
assumed to behave like fetched ones; read it as 5 to 20%. The plan's 24 calls per kept wallet is a max-case.
6 of the 11 kept wallets have their first activity on 2026-11-12 or 13 and 119 to 300 rows: possibly one
cohort of related wallets, which B1 to B3 do not catch. Worth a dedupe or cluster check before the real run.

## e. Token-death call count

6 of the 25 distinct mints looked inactive (newest candle more than 30 days before 2026-12-01; the slice drew
mints from the 3 older-window pages of 4 wallets, a biased pick). For 5 of them, three calls each variant:

| Mint (prefix) | Default call | with `include_empty_intervals=true` | Page 2 needed? |
| --- | --- | --- | --- |
| DnnUGD | 1 candle (2026-06-15), volume above $100 | 1 candle, same | no |
| HMSPnn | 7 candles to 2026-07-12, last day over $100 = 07-02 | 11 candles (4 zero-volume fillers) | no |
| Bm5hU3 | 8 candles to 2026-07-28, none over $100 | 25 candles (17 filler) | page 2 returned 0 candles, both variants |
| 5WrhAd | 129 candles to 2026-12-01, last over $100 = 2026-10-21 | 170 candles (41 filler) | no |
| 3eN8Zj | 1 candle (2026-06-13) | 1 candle | no |

- A day-candle page holds up to about 183 candles. An inactive token returns only candles up to its own last
  trade (not up to today); `include_empty_intervals` zero-fills gaps **inside** that span, never to the
  present. Neither flag changes the call count: **1 call per mint**, 2 only when the first page is full
  (183 candles) and holds no candle over $100 (not seen in 30 calls; Bm5hU3's page 2 was a wasted call because
  the first page was short: the rule should request page 2 only when the page is full).
- 30 of 30 ohlcv calls returned 200 with `include_inactive_source=true`; active tokens return 129 to 183
  candles, newest is the partial current day (2026-12-02).
- Token-death calls per kept wallet are not measured here (cache saturation needs a real run); the plan
  assumes 6 per kept wallet after the shared per-mint cache.

## Projection at 3 req/s

Formula: discovery (listings 8 + candidates / distinct-per-call) + probes (1 per candidate) + extra pages per
kept wallet + token death (6 per kept wallet, plan) + 2 SOL calls. Candidates = kept / survival.

| Kept wallets | Scenario | Candidates | Discovery | Probes | Wallet pages | Token death | **Total calls** | **Hours at 3 rps** |
| ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 300 | measured (55% survival, 13 extra pages, 63 per call) | 546 | 17 | 546 | 3,900 | 1,800 | **6,265** | **0.58** |
| 300 | plan max-case (33%, 23 extra, 30 per call) | 910 | 39 | 910 | 6,900 | 1,800 | 9,651 | 0.89 |
| 500 | measured | 910 | 23 | 910 | 6,500 | 3,000 | **10,435** | **0.97** |
| 500 | plan max-case | 1,516 | 59 | 1,516 | 11,500 | 3,000 | 16,077 | 1.49 |
| 1,000 | measured | 1,819 | 37 | 1,819 | 13,000 | 6,000 | **20,858** | **1.93** |
| 1,000 | plan max-case | 3,031 | 110 | 3,031 | 23,000 | 6,000 | 32,143 | 2.98 |

These ignore cache hits (shared mints, repeated wallets) and the 5-20% cap-hit uncertainty. Wall time is
rate-limited at 3 req/s; measured latency is about 30 ms for a cached endpoint, wallet trades will be slower.

## Local-small run (not started)

Readiness: resumable (every request cached on disk, keyed, atomic files), one JSON line per probed wallet,
`--max-calls`, `--target` (kept wallets), a persistent per-UTC-day call ledger (stop rule). Cache and ledger
live under `data/cache/sampler/` (gitignored). A restart repeats nothing from the cache; the ledger keeps the
day's count across restarts.

Stop rule: the run ends when the first of these happens, and the log says which in `stopReason`:
`kept-target` (reached `--target`), `max-calls` (`--max-calls`, this process), `daily-cap` (`SAMPLE_DAILY_CAP`
real HTTP requests today by UTC date, retries included), `candidates-exhausted`. Set `SAMPLE_DAILY_CAP` to the
unknown daily quota minus other use, leaving the judging-week headroom (the app's own breaker defaults to 5,000
per day with 1,000 held back; see `.env.example`). The ledger counts only this sampler's calls.

Command (300 kept wallets, about 6,300 calls, about 35 min; swap `300` for `500` or `1000`). Pick the daily cap
from cube's dashboard read; the value below assumes 4,000 per day, so a 300-wallet run takes two UTC days and
resumes by running the same command again:

```bash
cd <repo-root> && set -a && source .env && set +a && \
SAMPLE_LIVE=1 SAMPLE_DAILY_CAP=4000 lockf -k /tmp/orca-heavy.lock \
  pnpm tsx scripts/sample-wallets.ts --target 300 --max-calls 12000 \
  --out data/cache/percentile-sample.local-300.json \
  --wallet-log data/cache/sampler/wallets-300.jsonl \
  >> data/cache/sampler/run-300.log 2>&1
```

Run it in the background (the Bash tool backgrounds at about 120 s) and poll `data/cache/sampler/run-300.log`.
Do not point `--out` at `data/percentile-sample.json` until a run passed the exit gate in the finish map (K).

## Dashboard-read instructions for cube

1. Open the CoinGecko API dashboard usage view for the key in `.env`, set the view to by-day (UTC) or
   hourly if offered, and note the usage total for 2026-12-02 before and after if you can; otherwise use the
   total below.
2. This lane's total for 2026-12-02 UTC is **342 calls** (00:56:00Z to 00:59:33Z); no other lane's calls are
   counted here (live-smoke, deploy and the orchestrator may have spent more that day).
3. The calibration slice is the 100 calls between **00:58:00Z and 00:59:33Z** (60 wallet-trades, 30 token
   ohlcv/day, 10 pool-trades). If the dashboard shows hourly buckets, the 00:00-01:00Z bucket should contain
   all 342 plus anything else from that hour; subtract phase b (225 `simple/price`) to isolate a and c.
4. Report back: credits per call type if the dashboard splits by endpoint, and the daily quota. Credits per
   call of 1 means 100 calls = 100 credits; a different ratio changes the projection table above linearly.

## Differences from CLAUDE.md data-layer facts

- None contradicted. Confirmed: no rate-limit or credit headers, `limit=365` returns at most about 183 day
  candles, empty window and wallet pages as described.
- Additions: pool trades default to the newest 300 trades (pages 4 minutes deep on a hot pool);
  `include_empty_intervals` zero-fills only inside a token's own trading span; 8 req/s for 15 s produced no
  429; most `new_pools` rows are un-graduated pump.fun bonding curves.
