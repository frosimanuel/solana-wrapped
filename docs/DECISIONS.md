# Decisions

Short records, newest last. Each one: what, why, what it rules out. Reversals get a new entry that points
back; nothing is edited away.

## D-001 · 2026-12-01 · Standalone repo in `~/casa/solana-wrapped`, English throughout
**What.** This folder is the project repo. Not a subfolder of another project. All text in English.
**Why.** Hackathon rules want clearly new work from Dec 1; a clean repo makes that visible. Judges read
English. Setup conventions are borrowed from `~/casa/gary/old_code` (agents, rules, gitignore shape),
not code.
**Rules out.** Reusing circus-solana or gary code beyond generic config.

## D-002 · 2026-12-01 · CoinGecko + Helius together, with a "why both" analysis as a deliverable
**What.** Use CoinGecko for everything it can give (pricing, OHLCV history, token metadata, pool state,
wallet trades/PnL where coverage holds) and Helius for the Solana transaction truth CoinGecko can't
(complete per-wallet history, parsed swaps across all programs, airdrops, LP, transfers). Document each
Helius use in `docs/research/why-both.md` as feedback for the CoinGecko API team.
**Why.** cube's call: the most complete product, and the analysis itself can score. CoinGecko remains
core, which satisfies the rule.
**Rules out.** The earlier "CoinGecko-only vs Helius fallback" fork from `CONTEXT.md`. It's both, by design.
**Open.** The exact split waits on the probe results (`docs/research/coingecko-probe-*.md`,
`docs/research/helius-api.md`).

## D-003 · 2026-12-01 · Orchestrator + subagents working model
**What.** Main session (Fable) orchestrates: plans, briefs, answers, reviews, integrates. Subagents
execute. `plan-ceo-review` runs in a subagent with the orchestrator answering its questions from
`docs/VISION.md`. GitHub ops in a subagent. Tracking files: `docs/VISION.md`, `docs/DECISIONS.md`,
`docs/STATUS.md`.
**Why.** cube's instruction; keeps the orchestrator's context lean and the work parallel.
**Rules out.** The orchestrator doing volume work itself.

## D-004 · 2026-12-01 · Stack proposed, not locked
**What.** Proposal: Next.js 15 App Router, TypeScript strict, pnpm, Tailwind v4 + shadcn/ui, vitest,
`@solana/kit` + Wallet Standard, Vercel. Locked only after plan review.
**Why.** Known-good on this machine (`circus-solana`, `gary/old_code`); fastest path to a polished
consumer UI with OG share images.
**Rules out.** Nothing yet.

## D-005 · 2026-12-01 · AWS dev server only for reviewed plans
**What.** Long-running tasks (wallet sampling, OHLCV caching, heavy builds) run on cube's AWS dev
server, but only once the plan that needs them passed review. Until then everything stays local and small.
**Why.** cube's instruction: keep the MacBook free, don't burn remote resources on unreviewed work.

## D-006 · 2026-12-01 · The split: Helius is the transaction truth, CoinGecko is the price truth
**What.** Closes the open item in D-002.
- **Helius** (`getTransactionsForAddress` + Parsed Events) produces the wallet's complete 2026 activity:
  every swap as one event per transaction (aggregator routes included), pump.fun bonding-curve buys,
  airdrops, transfers, NFT/cNFT activity.
- **CoinGecko** produces every price and every market fact: per-token OHLCV with `before_timestamp`
  paging (cached per token and day), current prices, token metadata and `launchpad_details`, death date
  (last candle with volume above a threshold), pool and trending context, and the wallet sample for the
  percentile (pool trades → `tx_from_address` → wallet trades, no Helius credits spent on strangers).
- CoinGecko wallet trades / PnL / balances stay in as a **cross-check** surface and as the fallback when
  no Helius key is configured, with the coverage caveat shown.
**Why.** Probe facts (`docs/research/coingecko-probe-2026-12-01.md`): wallet trades carry 0 pump.fun
bonding-curve rows in 4,030 sampled, split multi-hop swaps into one row per pool with no aggregator
label, cap windows at 30 days, truncate balances at 50 and scope PnL to all-time. Helius research
(`docs/research/helius-api.md`): Enhanced Transactions is deprecated, `getTransactionsForAddress` gives
1,000 tx per call with time filters at 10 credits per 100 tx, but Helius has no historical prices, no
OHLCV, no liquidity history and no death signal. Each side covers the other's gap exactly.
**Rules out.** Building the trade list from CoinGecko wallet trades alone (would miss the long tail the
product is about). Using Helius prices (current only, top ~10k tokens) for anything historical.
**Open.** Helius facts are from docs, not probed; the Helius probe runs once `HELIUS_API_KEY` is in `.env`.
Credit cost per CoinGecko endpoint is unknown until cube reads the dashboard delta.

## D-007 · 2026-12-01 · Stack locked (closes D-004)
**What.** Next.js 16.x App Router, React 19.3, TypeScript strict, pnpm, Tailwind 4.3 + shadcn/ui
(new-york), vitest 5, zod for schemas, `server-only` for API clients, `@solana/kit` 8.4 + Wallet Standard
for connect, Vercel for hosting. Cache behind one interface: file adapter locally (`data/cache/`,
gitignored), Upstash Redis via the Vercel Marketplace in production, memory adapter for tests.
**Why.** The same package set runs on this machine in `circus-solana` (Next 16.4.1, React 19.3.0,
Tailwind 4.3.3, vitest 5.0.3, `@solana/kit` 8.4.0), so install and config risk is known. Nothing in the
plan needs a Next 15-only API. Plan §5.3 argues the cache choice; Upstash free-tier limits are checked
before day 3, with the memory adapter plus a committed SOL-candle seed as the fallback.
**Rules out.** Next.js 15, `@solana/wallet-adapter-react` (CONTEXT mention; CLAUDE.md and D-004 win),
Vercel Blob as the cache.

## D-008 · 2026-12-01 · Build starts now, in parallel with the plan reviews
**What.** On cube's go ("start building and comparing and going with everything") the scaffold, the
Helius probe with the CoinGecko comparison, the fixtures and the plan reviews run as parallel lanes.
Review amendments are applied on top of the skeleton. The percentile sampler on AWS stays gated by
D-005: it starts only after the plan passes review.
**Why.** The skeleton, cache, clients and fixtures are low-regret whatever the reviews change; waiting
would cost a day of a 15-day window. The sampler is the one piece that spends remote resources and
tens of thousands of calls, so it keeps the gate.
**Rules out.** Serial plan → review → build. Any AWS job before review.
