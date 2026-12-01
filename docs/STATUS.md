# Status

Living tracker. The orchestrator updates it at the end of every turn that moved something.
Deadline: **Dec 15 2026, 23:59 UTC** (Superteam Earn submission). Today: Dec 1 (evening).

## Now
Wave 2 lanes running in parallel since Dec 1 evening (cube: "lets go full force"):
- [ ] `job-pipeline` → Redis adapter (Upstash REST), `setIfAbsent`/`increment`, job model with 30 s lease,
  diagnostics, limiter + breaker, share routes, sanitizer, typed error codes.
- [ ] `helius-stage` → typed Helius client, Stage 0 classify, Stage 1 fetch (per-month cache, `HISTORY_TX_CAP`
  5000 oldest first per D-013), Stage 2 normalize, `fixtures/helius/` with provenance.
- [ ] `pricing-engine` → `market_chart/range` SOL/USD, OHLCV paging + cache, lookup, moving-average ledger,
  counterfactual (peak-volume guard per D-013), coverage. Oracle: spec worked examples.
- [ ] `graveyard-metrics` → death date, status, totals/streaks, mid-rank percentile + placeholder sample,
  sampler CLI dry-run only (D-005), `metrics-keys.ts` registry from punchlines.md.
- [ ] `slides-ui` → dark theme, fonts, StoryShell + 12 slides + states, punchline engine from the markdown,
  `?demo=1` mock deck, share page shell.

## Next
- [ ] Verify each lane through an independent path (own test run, count diff, secret grep); commit per lane
- [ ] Wiring lane: stages → job pipeline → slides; poll loop on `/w/[address]`; connect chip on the report page
- [ ] OG card lane (`next/og`, 1200×630, Option A fonts; fall back to Option B if numerals render unevenly)
- [ ] README for judges (setup, `.env.example`, How CoinGecko API is used, How Solana is used), `pnpm demo:bake`
- [ ] Skeleton deploy on Vercel + Upstash by **Dec 3** (step route, Redis, one OG image)
- [ ] Builder Kit attribution wording check (Dec 2)
- [ ] AWS percentile sampler: plan passed CEO and Eng review; waits on AWS access (D-005, cutoff Dec 3)
- [ ] GitHub repo (subagent, when cube asks)
- [ ] gstack upgrade available (1.99.0.0 → 1.106.1.0); run `/gstack-upgrade` in an interactive session

## Waiting on cube
- One or two of your own Solana wallet addresses for testing (public data). Retail pump.fun wallets found by
  the probe: `FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND`, `28K7hJPL1KQx1ioTa2tUwA5Kzie9C5dCkFTDTuMYRV8K`.
- CoinGecko dashboard: credit delta after the probes (84 + 32 + 7 calls on 2026-12-01) and the daily quota.
- GitHub target: personal account or an org? Public from day one?
- AWS dev server access by Dec 3 (else the sampler runs smaller, locally).
- Upstash free-tier exact command and request-size limits (plan risk 15).
- Eng review Q1/Q2 answered by the orchestrator as recommended (D-013). Override if you disagree.

## Done
- 2026-12-01 · `CONTEXT.md` handoff; `CLAUDE.md`, `docs/VISION.md`, `docs/DECISIONS.md`, `docs/STATUS.md`
- 2026-12-01 · Repo scaffold (`.gitignore`, `.env.example`, `README.md` skeleton, `LICENSE`, `.claude/`)
- 2026-12-01 · CoinGecko AI tooling verified (`.mcp.json`, `coingecko` skill) → `docs/research/coingecko-ai-tooling.md`
- 2026-12-01 · Helius API research → `docs/research/helius-api.md`
- 2026-12-01 · CoinGecko probe 1 (84 calls) → `docs/research/coingecko-probe-2026-12-01.md`; D-006 split
- 2026-12-01 · MVP plan draft; D-007 stack locked; D-008 build in parallel with reviews
- 2026-12-01 · Wave 1: Helius probe (68 Helius + 7 CG calls) → `docs/research/helius-probe-2026-12-01.md`,
  `scripts/probe-helius.sh`; CoinGecko probe 2 (32 calls) → `docs/research/coingecko-probe-2-2026-12-01.md`;
  hosting limits; fixtures (13 files, secret-checked) → `fixtures/coingecko/`; specs (pricing/PnL,
  graveyard/totals/percentile); slide copy; punchlines; design spec. Commits `74c2eb2`, `e8c8052`, `83c237b`.
- 2026-12-01 · Next.js 16 scaffold committed (`de5cdd7`): typecheck 0, test 9 files / 51 tests, lint 0.
- 2026-12-01 · Plan CEO review: approved, hold scope, 14 Outside Voice findings applied → D-009..D-012
  (`70235b6`). Eng review (run by hand from the gstack SKILL.md): 15 issues, 1 critical gap (cache
  interface lacked `setIfAbsent`/`incr`) fixed in the plan, Q1/Q2 answered → D-013.
- 2026-12-01 · `docs/research/why-both.md` v2 (188 lines): two-wallet comparison, probed gaps on both sides,
  14 API requests with evidence, probe-2 "CoinGecko is core" facts.
- 2026-12-01 · Wallet connect (Wallet Standard, read-only): 8 tests; lane gates typecheck 0, test 59, lint 0,
  build 0.
- 2026-12-01 · `/verify` could not run: `gstack-checks detect` needs `origin/main` and the repo has no remote.
  Gates run by hand instead.

## Agents log
| Date | Agent | Task | Output |
|---|---|---|---|
| 2026-12-01 | web-fetch | Builder Kit read | Partial: base URL, env var `COINGECKO_API_KEY`, submission checklist. |
| 2026-12-01 | fast-worker | Repo scaffold | `.gitignore`, `.env.example`, `README.md`, `LICENSE`, `.claude/*`, `git init -b main`. |
| 2026-12-01 | general-purpose | CoinGecko AI tooling research | `docs/research/coingecko-ai-tooling.md`; MCP verified by orchestrator. |
| 2026-12-01 | general-purpose | Helius API research | `docs/research/helius-api.md`, docs only. |
| 2026-12-01 | api-prober | CoinGecko probe 1 | 84 calls, probe report + `scripts/probe-coingecko.sh`. |
| 2026-12-01 | fast-worker | `why-both.md` v1 | 130 lines. |
| 2026-12-01 | general-purpose | MVP plan draft | 360 lines; orchestrator §10. |
| 2026-12-01 | api-prober `helius-probe` | Helius probe + CG comparison | 68 Helius + 7 CG calls; report 107 lines; retail pump.fun wallets found. |
| 2026-12-01 | api-prober `cg-probe-2` | Standard endpoints | 32 calls; report 88 lines; USD candles, `market_chart/range`. |
| 2026-12-01 | general-purpose `scaffold` | Next.js 16 skeleton | 9 test files / 51 tests; shadcn style fixed by hand to new-york. |
| 2026-12-01 | fast-worker `fixtures` | CoinGecko fixtures | 13 files + README, secret grep 0. |
| 2026-12-01 | general-purpose ×3 | Specs: pricing/PnL; graveyard/totals/percentile; copy + punchlines; design | 5 docs, D-012. |
| 2026-12-01 | general-purpose `plan-review` | CEO review, then eng review by hand | CEO approved hold-scope; eng 15 issues fixed in plan, Q1/Q2 → D-013. |
| 2026-12-01 | fast-worker `why-both-update` | Fold both probes into why-both | 130 → 188 lines; stale claims removed. |
| 2026-12-01 | general-purpose `wallet-connect` | Wallet Standard connect | 3 runtime + 3 dev packages; 8 tests; 4 gates green. |
| 2026-12-01 | general-purpose ×5 | Wave 2: job-pipeline, helius-stage, pricing-engine, graveyard-metrics, slides-ui | running |
