# Fk42 engine re-check (D-030), 2026-12-03

Wallet `Fk42KRyrdwMWxbjgTNnpfEZgcYT1SbBAqfP21SbGbQo8`. D-030 asked for a re-check through the real engine once its
2026-11-26 sells were 7 days old. Lane 27. Nothing in code, fixtures or the gates was changed.

## Setup
- Repo `/Users/cube/casa/solana-wrapped`, branch `main`, HEAD `22fe70b` at run time, clean tree.
- Gates untouched: `MIN_PARTIAL_DAYS` 7, `CF_WINDOW_DAYS` 30, `MISSED_MIN_RATIO` 3x, daily closes only.
- Run: the same stages `pnpm demo:bake` and `pnpm smoke` use (`startJob` / `stepJob` over `createStages()`, `DEFAULT_LIMITS`),
  driven by a scratch script outside the repo (`.../scratchpad/fk42/run.ts`, not committed). Command shape:
  `set -a; source .env; set +a; SMOKE_LIVE=1 SMOKE_ADDRESS=<wallet> SMOKE_OUT=<scratch dir> lockf -k /tmp/orca-heavy.lock npx tsx --conditions=react-server <scratch>/run.ts`.
  Output went to the scratch dir only, never `fixtures/`.
- Cache: the script layered a read-only fall-through to `data/cache/` (file cache) under a throwaway memory cache, skipping
  job, report, inflight and breaker keys. **It reused nothing**: 0 disk hits (the key shapes for this wallet and today's
  day-keyed OHLCV did not match anything on disk), so every number below is from live calls.
- Report generated 2026-12-03T15:19:49Z (that is asOf for the 7-day gate).

## Calls (pipeline counters, `diagnostics.calls`)
- CoinGecko **8** of 400: `coins/solana/market_chart/range` 1, `token_price/{mints}` 1, `tokens/{mint}/ohlcv/day` 5, `tokens/{mint}/info` 1.
- Helius **15** of 150: `getAccountInfo` 1, `getTransactionsForAddress` 12, `parsed-events/transactions` 2 (120 Helius credits).
- No provider-side count other than the pipeline's own was available; the two providers expose no credit headers.

## 1. Does the what-if slide's missed sell show? Yes.
The engine report holds two `missed` counterfactuals, both on the same token and sell day:

| Token | Sell date | Peak (daily close) | Days after the sale | Ratio | Missed |
|---|---|---|---|---|---|
| PUMPCHAN `Fo2HAwr7ZAUM2bSZ7MWSi16e3aWGpbw5MsUDYCttpump` | 2026-11-26 | 2026-11-30 | 4 | 14.41x | $736 |
| PUMPCHAN (second sell, same day) | 2026-11-26 | 2026-11-30 | 4 | **16.40x** | **$2,941** |

The headline (section `counterfactual`, `metrics["counterfactual.*"]`) is the larger one: 16.4x, $2,941 missed, sold at
6.1% of the peak, 4 days. Punchline picked: "You sold PUMPCHAN 4 days before its peak. You could almost see it from there."
This matches the earlier gate-lifted audit (14.41x and 16.40x), so the 7-day gate drops nothing here. The two sells are
7.4 days old at asOf (02:06Z and 05:17Z on Nov 26 against 15:19Z on Dec 3); the gate would have dropped them if the run
had been before about 05:17Z on Dec 3. The other sells (Nov 29 onward) are under 7 days old and below 3x anyway.
Total missed across both: $3,677 (the slide headline uses the larger one, $2,941).

## 2. Bot check (from the wallet's own events, 63 events, 21 swaps)
Same two numbers lane 6 asked for, computed from the normalized events dump.
- Trades per active day: **21 swaps over 5 active days = 4.2 per day** (busiest day 7, Nov 26). One token traded the whole
  year (PUMPCHAN, protocol `pump_fun_amm`).
- Sub-minute round trips: **0 of 12** sell-after-buy pairs (buy to the next sell of the same mint). Shortest gap 120 s,
  then 1,567 s, 13,007 s and up to about 2.8 days. 5 of 20 consecutive swap gaps are under 60 s, but those are same-direction
  clusters (two buys 12 s apart, two sells 50 s apart), not buy-then-sell.
- Reads as: **not automated** on these two tests (low volume, irregular hours, no fast flips, one token). It reads as a
  person trading one pump.fun token by hand. Caveat: 5 active days and 21 swaps is thin evidence either way.

## 3. Verdict against mihao `5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ`
Facts only; the choice is cube's.
- Missed sell: Fk42 16.4x / $2,941 / 4 days (sold Nov 26) against mihao 12.2x / $9,672 / 5 days (sold Nov 10). Fk42's ratio is
  higher, mihao's dollar amount is 3.3x larger.
- Rest of the report: Fk42 prices 1 of 4 tokens (3 `no-price-history`), 20 swaps in the totals, 5 active days, no graveyard, no
  dodged moment, no percentile bars, and a realized PnL of $6,093 that is almost equal to its airdrop receipts ($6,079 over
  6 airdrop events), so the "best trade" and "best moment" are airdrop-driven. Mihao's baked report has 133 tokens, 62
  active days, 640 swaps, 2 graveyard entries, many dodged sells and 60 tokens priced.
- Freshness: Fk42 is still trading (swaps on Dec 3 at 04:42Z and 12:26Z), so its report moves between runs; mihao is baked and fixed.
- Bot read: Fk42 passes (above). Mihao's "reads as a person" came from 3 qualifying sells in the scout; its events are not
  in the committed fixture, so this lane did not recompute the two bot numbers for it (its fixture shows 640 swaps over 62
  active days, about 10 per day).
- Net: as a featured wallet Fk42 is **equal on the what-if slide (a higher ratio, a smaller dollar figure) and worse on
  everything else on the report** (one token, 5 days, almost no other sections). It is a better headline ratio, not a better wallet.

## What this does not prove
- It does not prove the wallet is human; two tests on 21 swaps cannot rule out a script. No explorer label was checked.
- Not a bake: nothing was written to `fixtures/`, `DEMO_WALLETS` is unchanged, and the numbers move with asOf (the gate and
  the next daily candle).
- The two missed rows share a token and a day; whether the slide should merge them is a product question, not checked here.
- The sells' own USD amounts come from the engine's pricing; no independent check against an explorer was run.
- Event counts come from Helius `getTransactionsForAddress` plus the parser; the known pump.fun coverage gaps in `CLAUDE.md`
  apply (Fk42's swaps all report `pump_fun_amm`, so the bonding-curve gap is not expected to bite, but it was not tested).
