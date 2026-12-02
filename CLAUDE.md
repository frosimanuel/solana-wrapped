# Solana Wrapped

Hackathon entry for **Long Tail: a CoinGecko API Hackathon on Solana** (CoinGecko API × Superteam Earn),
**Consumer Apps** track. Build window Dec 1 → **Dec 15 2026, 23:59 UTC**. Owner: cube.

A Spotify-Wrapped-style year in review for a Solana wallet. What sets it apart is the long tail:
counterfactuals ("you sold WIF 4 days before a 10x"), a token graveyard with real death dates, a real
percentile against a sampled wallet set, punchlines people screenshot, a share card, optional cNFT mint.

## Language
English for everything: replies, code, comments, commits, docs, subagent prompts and reports.
Judges read English. cube may write in Spanish; answer in English.

## Where knowledge lives (read in this order)
1. `docs/VISION.md` — cube's inputs, dated, close to verbatim. **Highest authority.** If anything below
   contradicts it, VISION wins and the other doc gets fixed.
2. Orchestrator outputs — this file, `docs/DECISIONS.md`, `docs/STATUS.md`, `docs/plans/`.
3. Subagent outputs — `docs/research/*`, code. Trusted only after the orchestrator verified them through
   an independent path.

`.claude/handoffs/` holds the orchestrator handoff between sessions (latest: `2026-12-02-orchestrator-handoff.md`):
read it first in a new session, then `docs/plans/next-lanes.md` for ready-to-launch briefs and
`docs/WAITING-ON-CUBE.md` for everything only cube can do (never ask in session; add the item there).

`CONTEXT.md` is the pre-repo research handoff (hackathon rules, endpoints, unknowns). Still accurate
unless `docs/research/` says otherwise.

## How we work here (orchestration)
- The main session is the **orchestrator**. It plans, briefs, answers subagents' questions, reviews and
  integrates. It does not grind through volume; its context is the scarce resource.
- **Subagents do the work**: research, scaffolding, API probes, implementation, GitHub operations.
  Sonnet by default, haiku for mechanical sweeps, opus only for a single critical-judgment pass.
  Spawn freely and in parallel; one bounded task per agent; one final report each.
- `plan-ceo-review` / `plan-eng-review` run **in a subagent**. The orchestrator answers the reviewer's
  questions on cube's behalf from `docs/VISION.md`, then reviews the resulting plan. A question VISION
  can't answer goes to cube, listed in `docs/STATUS.md › Waiting on cube`.
- GitHub operations (repo creation, PRs, issues) go to a subagent.
- **Long-running work** (sampling ~1,000 wallets for percentiles, OHLCV caching, big builds) runs on
  cube's **AWS dev server**, and only for plans that passed review. Until then, local and small.
- Every cube input is appended to `docs/VISION.md` **in the same turn**. Every decision goes to
  `docs/DECISIONS.md`. `docs/STATUS.md` is updated at the end of each turn that moved something.
- **A fix counts only when live:** `git status -sb` shows no "ahead", the Vercel deployment for that hash is Ready,
  and the production honesty check passes (`pnpm smoke:prod`, plus `scripts/check-prod-honesty.sh` once lane 2 of
  `docs/plans/next-lanes.md` writes it). Until then STATUS says "local only".

## Hard rules (hackathon)
- **Never commit API keys.** `.env` is gitignored; `.env.example` holds names only. A leaked key or
  fabricated results takes the entry out. Subagents load keys from `.env` and never print them.
- **CoinGecko data must be core.** Helius is complementary. Every Helius use is justified in
  `docs/research/why-both.md`: what CoinGecko couldn't give us and what we'd want from it. That analysis
  is a deliverable for the CoinGecko API team, not an afterthought.
- **Solana integration is required**: wallet connect plus a read-only paste-address mode so judges can
  try any wallet. cNFT mint is optional polish.
- **Only new work from Dec 1 2026.** Nothing reused from older projects beyond generic config.
- **Attribute data wherever it is shown**: "Powered by CoinGecko API" plus the CoinGecko logo, linked (D-015; one
  constant in `lib/content/attribution.ts`, never a literal). On every slide and card that shows data.
- The **README must let a judge run it end to end**: setup, `.env.example`, "How CoinGecko API is used",
  "How Solana is used". Demo video under 3 minutes.

## Stack (locked, D-007)
Next.js 16.x App Router, React 19.3, TypeScript strict, pnpm, Tailwind 4.3 + shadcn/ui (new-york), vitest 5,
zod. Solana: `@solana/kit` 8.4 + Wallet Standard (same set as the sibling `circus-solana` project). Deploy on Vercel.
Server-only CoinGecko and Helius clients behind a budget-counting fetch wrapper; cache behind one interface
(file adapter locally in `data/cache/`, Upstash Redis on Vercel, memory in tests), keyed by token and day so
repeated wallets and the percentile sample don't re-spend credits.

## Conventions
- Global rules apply (`~/.claude/rules`): `function` keyword and explicit return types on exports,
  `readonly` where data is immutable, shadcn components from `components/ui/`, mobile-first at 375px.
- No nested ternaries. Extract complex conditions into named booleans. Repetition beats a clever
  abstraction when it reads better.
- Spec-first, tests-first. Every change adds or extends tests. `pnpm typecheck` and `pnpm test` are
  **separate gates**; report both with the `pwd` and branch of the same command.
- Numbers shown to users carry provenance: which endpoint, which cost-basis method, which window.
  "Real percentile" means we can show the sample and the method.
- Plain language in product copy. No jargon the consumer-track judge would have to look up.

## Data layer facts (verified by the 2026-12-01 probe; details in docs/research/)
- Base `https://pro-api.coingecko.com/api/v3`, header `x-cg-pro-api-key`. Analyst plan. No credit or
  rate-limit headers exist; credit cost is only visible on the dashboard.
- Wallet trades: `from`/`to` optional, window over 30 days → HTTP 400, 300 rows/page, cursor in
  `meta.next_cursor`, newest first. Empty window = HTTP 200 with `data: []` (same as "before retention").
  History proven back to 2025-06-23 on one wallet.
- Wallet trades cover pump.fun bonding-curve swaps only **partially** (Helius probe 2026-12-01: 8 of 8 on
  one retail wallet, 5 of 13 on another, the missing ones correlate with the transaction version Helius
  reports as 1), drop some Jupiter hops (7 of 210), report buy amounts pool-side without fees, and split
  multi-hop swaps into one row per pool hop sharing `tx_hash`, no aggregator label. SOL shows as wSOL
  `So111…112`. This is why Helius builds the trade list (D-006, D-009).
- Wallet PnL is all-time only; balances are a truncated snapshot (50 of 79, no cursor).
- No price-at-timestamp endpoint. Use token OHLCV (`day|hour|minute`); `day` returns ~183 candles per call
  whatever `limit` says, so a year is 2 calls with `before_timestamp`. Days without trades are omitted,
  not zero-filled. Cache per token and day.
- Graduated pump.fun tokens have no pre-graduation OHLCV (earliest candle = graduation hour);
  `launchpad_details` carries `completed_at` and the migrated pool.
- Dead token death date = last candle with volume above a threshold, not `reserve_in_usd` and not
  `last_trade_timestamp` (both disagreed with OHLCV in the probe).
- Onchain OHLCV candles are **USD by default** (probe 2: WIF day open matches `market_chart` within 0.4% on
  five dates); `currency=token` returns the SOL-quoted series. `include_empty_intervals=true` zero-fills gaps
  (OHLC = previous close, volume 0). Dead tokens need `include_inactive_source=true` or the endpoint 404s.
- SOL/USD for the whole year: one call to `coins/solana/market_chart/range` (daily points at 00:00Z when the
  range exceeds 90 days). The mint-to-coin-id lookup is `meta.base.coingecko_coin_id` on the OHLCV response (`lib/clients/coingecko.ts`);
  `coins/solana/contract/{mint}` (200 or 404) would give the same answer but is not called. Long-tail mints have `coingecko_coin_id: null` and nothing under `coins/*`.
- `tokens/multi` is Enterprise-only; no batch OHLCV. `simple/.../token_price` silently drops invalid addresses
  and returns `null` (not dropped) for a dead token.
- Helius (probed 2026-12-01): `getTransactionsForAddress` works (`limit` ≤ 1000, `transactionDetails` only
  `signatures` or `full`, `maxSupportedTransactionVersion: 1`, blockTime filters, `paginationToken`; a full
  1,000-tx page ≈ 1 s and 9.6 MB). The non-deprecated parser is `POST /v1/parsed-events/transactions`
  (60 signatures per call worked, `inner_swaps` for Jupiter hops, `protocol` labels `pump_fun`,
  `pump_fun_amm`, `jupiter`). No rate-limit or credit headers; JSON-RPC errors arrive as HTTP 200. DAS
  `getAsset` carries a current `price_info` (within ~4% of CoinGecko), nothing historical.

## CoinGecko tooling in this repo
- `.mcp.json` (committed, secret-free) starts two servers: `coingecko` through `scripts/mcp-coingecko.sh`,
  which reads the key from `.env` at launch and reuses the npx-cached `@coingecko/coingecko-mcp`, and
  `coingecko-docs` at `https://docs.coingecko.com/mcp`. Verified 2026-12-01: the server exposes `execute`
  (runs SDK calls) and `search_docs`.
- The `coingecko` agent skill is installed globally (`npx skills add coingecko/skills -g -y`). Use it for
  any question about endpoints, params, plans or errors before guessing.
- Details and the unverified bits: `docs/research/coingecko-ai-tooling.md`.

## Commands
`pnpm dev` · `pnpm build` · `pnpm typecheck` · `pnpm test` (vitest, `server-only` aliased to a stub) ·
`pnpm test:watch` · `pnpm lint` · `pnpm smoke` (live, needs `SMOKE_LIVE=1` and `SMOKE_ADDRESS`).
`pnpm demo:bake` (real bake of the demo wallets, spends credits) · `pnpm demo:rerender` (re-renders the baked
punchline text offline, zero calls: use it after a copy, template or rounding change instead of a re-bake).
Probes: `scripts/probe-coingecko.sh <wallet…>` and `scripts/probe-helius.sh <outdir> <wallet…>`; both read
their key from the environment (`set -a; source .env; set +a`) and never print it. Heavy commands go through
`lockf -k /tmp/orca-heavy.lock <cmd>` (machine-wide queue).
