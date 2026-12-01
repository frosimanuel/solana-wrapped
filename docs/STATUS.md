# Status

Living tracker. The orchestrator updates it at the end of every turn that moved something.
Deadline: **Dec 15 2026, 23:59 UTC** (Superteam Earn submission). Today: Dec 1.

## Now
- [ ] `plan-ceo-review` then `plan-eng-review` via subagents on `docs/plans/2026-12-01-mvp-plan.md`, when
  cube asks. Orchestrator answers the reviewers from VISION; open product calls listed in plan §9 and §10.
- [ ] Helius probe once `HELIUS_API_KEY` is in `.env`: `getTransactionsForAddress` depth, Parsed Events on
  pump.fun / Meteora / Jupiter swaps, free-plan access, credits per call → `docs/research/helius-probe-*.md`

## Next
- [ ] Lock the stack (D-004 follow-up; orchestrator recommends Next.js 16.x, plan §5.8)
- [ ] Scaffold the app
- [ ] GitHub repo (subagent, when cube asks)

## Waiting on cube
- Helius API key → add to `.env` as `HELIUS_API_KEY` (never paste it in chat)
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
