# Status

Living tracker. The orchestrator updates it at the end of every turn that moved something.
Deadline: **Dec 15 2026, 23:59 UTC** (Superteam Earn submission). Today: Dec 1 (late night).
Master plan: `docs/plans/2026-12-02-finish-map.md` (D-014). Freeze Dec 11, submit Dec 14.

## Now
Wave 3 is committed and the `/code-review` findings on it are fixed (`2ac0a78`, `9a29501`, `0652efa`,
D-016). The app builds and runs end to end on fixtures. The public repo exists:
https://github.com/frosimanuel/solana-wrapped (D-017), `main` tracks `origin/main`. Wave 4 running since Dec 2
00:20 UTC, five lanes in parallel with disjoint file ownership: `live-smoke` (two real wallets, fixes, demo bake,
owns `lib/report/**` minus job/percentile, `lib/clients/**`, `lib/events/**`, `app/api/**`, `fixtures/**`),
`vercel-deploy` (link, env names, Upstash attempt, prod deploy of committed HEAD, `scripts/smoke-prod.ts`,
`docs/research/deploy.md`), `sampler-measure` (day-3 measurements ≤ 400 calls, local-small readiness, no run),
`followups` (D-018, `WALLET_TOO_LARGE` code, slide labels, extras schema, fallback investigation),
`readme-verify` (`TODO(verify)` markers). Orchestrator pushes `main` when the wave lands.

## Next (from the finish map, in order)
- [ ] Live smoke on two wallets (orchestrator, keys from `.env`), then `pnpm demo:bake` for `DEMO_WALLETS`
      and commit `fixtures/report/<address>.json` (required: the key stops on Dec 31)
- [ ] Skeleton deploy on Vercel + Upstash by **Dec 3**; measure Redis commands per job
- [ ] Sampler measurements Dec 3 (100-call slice), run Dec 5 to 7 (AWS or local-small), artifact Dec 8
- [ ] Decide the CoinGecko-only fallback (no Helius key): wire it or drop the banner and the flag
- [ ] README: screenshots from the deployed app (Dec 7); resolve the remaining `TODO(verify)` and
      `TODO(submit)` markers; the "if you had held SOL" definition, tip detection (always 0) and the
      one-credit-per-call assumption need a decision before the numbers go on a slide
- [ ] why-both v3 with real-run numbers (parser saving on real wallets, not only the 16-tx fixture)
- [ ] cNFT go/no-go Dec 10; demo video rehearsal Dec 12, record Dec 13; submit Dec 14
- [ ] Small follow-ups: a dedicated error code for a per-job call-budget overflow (today it surfaces as
      `STAGE_FAILED`); copy doc lacks the per-slide `label` list; `docs/design/slides.md` lines 3-6 and its
      open question about the copy doc are stale; `lib/slides/extras.ts` still duplicates the extras schema
- [ ] gstack upgrade available (1.99.0.0 → 1.106.1.0); run `/gstack-upgrade` in an interactive session

## Waiting on cube
- **AWS:** start the dev server (EC2 `i-097a8a3a83507d0c3`, us-east-2) or say "start it"; the orchestrator
  never starts EC2 on its own. The Orca runtime at the server did not answer on Dec 1 night. Also the
  AWS MCP connector needs a fresh sign-in (claude.ai connector settings) if you want it used.
- One or two of your own wallet addresses for the demo (public data). Placeholders: the two retail
  pump.fun wallets from the probe.
- CoinGecko dashboard: credit delta after the 123 probe calls on Dec 1, and the daily quota (Dec 4).
- Open the Earn submit form once (login) and paste the field list (Dec 3).
- Upstash free-tier limits as shown in your console; spending OK for Vercel Pro or paid Upstash only if
  free limits fail.
- D-013 / D-014 / D-015 override if you disagree with any answer (D-015 changed the attribution text).

## Done
- 2026-12-01 · `CONTEXT.md` handoff; `CLAUDE.md`, `docs/VISION.md`, `docs/DECISIONS.md`, `docs/STATUS.md`
- 2026-12-01 · Repo scaffold; CoinGecko AI tooling verified; Helius research; CoinGecko probes 1 and 2;
  Helius probe; fixtures; specs; slide copy; punchlines; design spec; hosting limits
- 2026-12-01 · Next.js 16 scaffold (`de5cdd7`); MVP plan CEO + ENG cleared (`70235b6`, `372084b`);
  why-both v2; wallet connect (`2d40355`); VISION entry for the finish map (`b94981e`)
- 2026-12-01 · Wave 2 verified and committed: job pipeline `24a78f4`, Helius stages `e04d2ad`,
  graveyard/totals/percentile `43da529`, slides `fd140b8`, pricing `be43ebc` (450 tests).
- 2026-12-01 · Finish map (626 lines) and demo video plan (`docs/demo/`, 4 files, 2:30 script); D-014
  (`571584b`).
- 2026-12-01 · Wave 3 verified and committed: attribution D-015 + official logo `678b9db`, server wiring
  `37b6f88`, OG/Twitter image `0ea261e`, UI wiring, docs sync and README draft. Whole repo after wave 3:
  typecheck 0, test 66 files / 586 tests, lint 0, `pnpm build` exit 0
  (`/Users/cube/casa/solana-wrapped`, `main`). Secret grep: no key-shaped strings.
- 2026-12-01 · `/code-review` (high) on `571584b..2ac0a78`: 7 findings (swallowed pricing errors, 30 s lease
  under a 40 s step, client/server progress keys, unguarded font load on the OG route, unvalidated cached report
  re-written on every GET, nested ternaries, per-step credits). Fixed in `2ac0a78`, `9a29501`, `0652efa`;
  D-016. Final tree: typecheck 0, test 70 files / 605 tests, lint 0, `pnpm build` exit 0, both card routes
  trace the 8 font and logo files (`/Users/cube/casa/solana-wrapped`, `main`). Test delta 586 → 605 reconciled
  per file (+3 site-url, +1 progress keys, +11 wiring fixes, +4 card); no suite lost tests.
- 2026-12-01 · `/verify` could not run before the remote existed; gates ran by hand through `87f126b`.
- 2026-12-01 · GitHub repo created and `main` pushed (`87f126b`): https://github.com/frosimanuel/solana-wrapped,
  public, personal account, six topics, no workflows. Full-history secret scan before the push: only
  `.env.example` among sensitive file names, 38 key-shaped hits all synthetic or variable references, `.mcp.json`
  and the MCP wrapper hold no key. Verified by the orchestrator with `git remote -v`, `git status -sb`
  (`## main...origin/main`) and `gh repo view` (D-017). `/verify` is unblocked.

## Agents log
| Date | Agent | Task | Output |
|---|---|---|---|
| 2026-12-01 | general-purpose ×5 | Wave 2 lanes | 5 commits, 5 reports, 450 tests total |
| 2026-12-01 | fast-worker `port-helius-tests` | Port old client tests to the new API | 7 → 7 tests, green |
| 2026-12-01 | general-purpose `finish-map` | Master plan | `docs/plans/2026-12-02-finish-map.md`, 11 contradictions listed |
| 2026-12-01 | general-purpose `demo-video` | Script, storyboard, recording plan, checklist | `docs/demo/`, 289 lines |
| 2026-12-01 | general-purpose `wiring-server` | Real stages, demo reports, bake, route contract | 9 new test files, 588 tests at its end |
| 2026-12-01 | general-purpose `ui-wiring` | Poll loop, landing, share, connect chip, layout | lint 0, smoke build left to orchestrator |
| 2026-12-01 | general-purpose `og-card` | OG/Twitter image, card model, fonts, PNG review | 33 tests, 3 PNGs reviewed |
| 2026-12-01 | general-purpose `attribution-check` | Raw fetch of guide, Builder Kit, listing | `docs/research/attribution-and-submission.md` |
| 2026-12-01 | general-purpose `readme-draft` | Judge-facing README | `README.md` 233 lines, TODO markers kept |
| 2026-12-01 | general-purpose `brand-kit` | Official logo files, rules | `public/brand/`, `docs/research/coingecko-brand-kit.md` |
| 2026-12-01 | fast-worker `docs-sync` | D-014/D-015 wording in copy, design, demo docs | 5 files, 0 old literals left |
| 2026-12-01 | general-purpose `wiring-server` (resumed) | Review findings 1, 2, 5, 6, 7, RED first | `0652efa`, +11 tests |
| 2026-12-01 | general-purpose `og-card` (resumed) | Review finding 4, tracing includes | `9a29501`, +4 tests |
| 2026-12-01 | general-purpose `github-create` | History secret scan, public repo, push, topics | https://github.com/frosimanuel/solana-wrapped, 0 files changed |
