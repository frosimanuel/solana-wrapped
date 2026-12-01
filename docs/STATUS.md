# Status

Living tracker. The orchestrator updates it at the end of every turn that moved something.
Deadline: **Dec 15 2026, 23:59 UTC** (Superteam Earn submission). Today: Dec 1.

## Now
Four lanes running in parallel since the evening of Dec 1 (cube's go, D-008):
- [ ] `helius-probe` (api-prober) → `docs/research/helius-probe-2026-12-01.md`, `scripts/probe-helius.sh`.
  Includes the CoinGecko-vs-Helius comparison on the same 30-day window for `Hq48…` and `GxDC…`, and the
  hunt for a retail pump.fun wallet. Budget 150 Helius + 30 CoinGecko calls.
- [ ] `scaffold` (general-purpose) → Next.js 16 skeleton per plan §5.1 with tested cache adapters, budgeted
  fetch, typed clients, `<Attribution />`, Report zod schema, address parser. Gates: typecheck, test, lint.
- [ ] `fixtures` (fast-worker) → `fixtures/coingecko/*.json` + `fixtures/README.md` from the probe raw JSON,
  secret-grepped.
- [ ] `plan-review` (general-purpose) → `plan-ceo-review` then `plan-eng-review` on the MVP plan. Reviewer
  questions come back to the orchestrator, who answers from VISION (pre-answers in the brief).

## Next
- [ ] Review each lane through an independent path (own grep, count diff, fixture parse) before trusting it
- [ ] Fold the Helius probe into `docs/research/why-both.md` (comparison table) and D-006 "Open"
- [ ] Type the Helius client options from the probe; first real stage (Stage 1 fetch + Stage 2 normalize)
- [ ] Wallet connect lane (Wallet Standard package set, Phantom test in browser)
- [ ] Apply plan-review amendments; then unblock the AWS sampler (D-005)
- [ ] GitHub repo (subagent, when cube asks)

## Waiting on cube
- One or two of your own Solana wallet addresses for testing (public data, fine to paste). The probe used
  bot wallets only; a retail wallet with pump.fun bonding-curve buys is the missing test case.
- CoinGecko dashboard: credit delta after the 84 probe calls on 2026-12-01 (the API exposes no credit
  headers). The call mix is in the probe report, Verdict 3.
- GitHub target: personal account `frosimanuel` or an org? Public from day one (judges must run it)?
- AWS dev server access details, when we get to reviewed plans

## Done
- 2026-12-01 · `CONTEXT.md` handoff from the scratchpad session
- 2026-12-01 · `CLAUDE.md`, `docs/VISION.md`, `docs/DECISIONS.md`, `docs/STATUS.md`
- 2026-12-01 · Repo scaffold: `.gitignore`, `.env.example`, `README.md` skeleton, `LICENSE`, `.claude/`
  (settings, agents `fast-worker` / `deep-reasoner` / `api-prober`, rule `data-provenance`)
- 2026-12-01 · CoinGecko AI tooling: `.mcp.json` + `scripts/mcp-coingecko.sh` verified (tools `execute`,
  `search_docs`), `coingecko` skill installed → `docs/research/coingecko-ai-tooling.md`
- 2026-12-01 · Helius API research → `docs/research/helius-api.md` (Enhanced Transactions deprecated; use
  `getTransactionsForAddress` + Parsed Events)
- 2026-12-01 · CoinGecko probe, 84 calls → `docs/research/coingecko-probe-2026-12-01.md` +
  `scripts/probe-coingecko.sh`. All five CONTEXT.md unknowns answered (see D-006)
- 2026-12-01 · D-006: CoinGecko ↔ Helius split recorded
- 2026-12-01 · `docs/research/why-both.md` v1 (feature map, CoinGecko gaps with probe evidence, Helius gaps per docs, 11 API requests)
- 2026-12-01 · Initial commit on `main`
- 2026-12-01 · MVP plan draft `docs/plans/2026-12-01-mvp-plan.md` (9 sections, day-by-day to Dec 15) with
  orchestrator review notes in §10. Ready for `plan-ceo-review`.
- 2026-12-01 · Helius key confirmed in `.env` (by length only). cube's go logged in VISION. D-007 stack
  locked (Next.js 16.x set), D-008 build in parallel with reviews. CLAUDE.md Stack section updated.

## Agents log
| Date | Agent | Task | Output |
|---|---|---|---|
| 2026-12-01 | web-fetch | Builder Kit read | Partial: base URL, env var `COINGECKO_API_KEY`, submission checklist. MCP/skill details not on that site. |
| 2026-12-01 | fast-worker | Repo scaffold | `.gitignore`, `.env.example`, `README.md`, `LICENSE`, `.claude/*`, `git init -b main`. Orchestrator fixed `.mcp.json` ignore line. |
| 2026-12-01 | general-purpose | CoinGecko AI tooling research | `docs/research/coingecko-ai-tooling.md`; MCP wrapper verified by orchestrator via JSON-RPC handshake. |
| 2026-12-01 | general-purpose | Helius API research | `docs/research/helius-api.md`, 122 lines, docs only (no key yet). |
| 2026-12-01 | api-prober | CoinGecko probe, budget 120 calls | 84 calls, `docs/research/coingecko-probe-2026-12-01.md` (116 lines), `scripts/probe-coingecko.sh`. Raw JSON in session scratchpad. |
| 2026-12-01 | fast-worker | `why-both.md` draft | `docs/research/why-both.md`, 130 lines, reviewed by orchestrator (one heading made factual). Flagged: CONTEXT percentile estimate of ~70k calls is optimistic for dense wallets. |
| 2026-12-01 | general-purpose | MVP plan draft | `docs/plans/2026-12-01-mvp-plan.md`, 360 lines, read in full by the orchestrator. Three riskiest assumptions: Helius unprobed, SOL candle denomination, percentile bot filter. Orchestrator added §10. |
| 2026-12-01 | api-prober `helius-probe` | Helius probe + CoinGecko comparison | running |
| 2026-12-01 | general-purpose `scaffold` | Next.js 16 skeleton with tested core pieces | running |
| 2026-12-01 | fast-worker `fixtures` | Secret-free CoinGecko fixtures from probe JSON | running |
| 2026-12-01 | general-purpose `plan-review` | CEO + eng plan reviews, questions routed to orchestrator | running |
