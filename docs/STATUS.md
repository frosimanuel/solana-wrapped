# Status

Living tracker. The orchestrator updates it at the end of every turn that moved something.
Deadline: **Dec 15 2026, 23:59 UTC** (Superteam Earn submission). Today: Dec 2 (01:00 UTC).
Master plan: `docs/plans/2026-12-02-finish-map.md` (D-014). Freeze Dec 11, submit Dec 14.

## Now
Wave 4 landed and wave 5 is running (Dec 2, 00:30 to 01:30 UTC, cube: never under ten agents). Production is live and
open at **https://solana-wrapped-rosy.vercel.app** (Vercel project linked to the GitHub repo, Upstash Redis free plan,
redis mode confirmed: start, six steps, report, share and OG image all 200 anonymously; `scripts/smoke-prod.ts` 8 of 8).
Per-deployment and team URLs are behind Vercel login on purpose; judges use the alias. The look is decided (D-020,
`docs/design/style.md`) and the front end is being rebuilt against it: specs first (`design-screens` opus, `design-ux`,
`design-motion`, `design-copy-audit`), parts and tokens second (`style-tokens`), per-screen builders third. In parallel:
`security-fixes` (D-022), `test-top10` (audit items as new files), `docs-sync` (path scrub, CLAUDE.md fact, README,
finish-map ticks), `demo-script`, `cnft-spike`, `live-smoke` and `sampler-measure` still running from wave 4.
Orchestrator pushes `main` after each verified landing; the push deploys production through the Git connection.

## Next (from the finish map, in order)
- [ ] `live-smoke` lands: fill the four `TODO(live-run)` slots in `docs/research/why-both.md`; commit the two baked
      reports in `fixtures/report/`; then the D-021 SOL per-buy fix and the D-019 fallback removal (both touch
      `lib/report/**`, which `live-smoke` owns until it reports)
- [ ] `style-tokens` lands → per-screen builders (landing, loading, slides, share page + OG card on `lib/design/tokens.ts`)
      with the screenshot loop as the exit gate; README screenshots from `docs/media/screens/`
- [ ] `security-fixes` lands → redeploy (push), set `DAILY_HELIUS_CALL_BUDGET` on Vercel, re-run `pnpm smoke:prod`
- [ ] Sampler: `sampler-measure` report → decide run size and day (local-small or AWS), artifact by Dec 8
- [ ] cNFT go/no-go from `docs/research/cnft-spike.md` (Dec 10 at the latest)
- [ ] Demo video: rehearsal Dec 12, record Dec 13 (`docs/plans/demo-video.md`); submit Dec 14
- [ ] gstack upgrade available (1.99.0.0 → 1.106.1.0); run `/gstack-upgrade` in an interactive session

## Waiting on cube
- **Vercel Hobby terms** for a hackathon entry (finish map F.5): confirm it is fine, or say "go Pro" before Dec 9.
- **Spend alerts** on the CoinGecko and Helius dashboards (the security review's condition 2); and the **CoinGecko
  dashboard credit delta** for the Dec 1 and 2 runs (D-018: we say "calls" until the dashboard confirms one credit per call).
- **Vercel Firewall rate-limit rule** on `/api/*` if the free plan allows it (review condition 4); otherwise the app's
  own limiter is the only gate.
- **Key rotation** after Dec 22 (public repo, D-022).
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

### Agents log · wave 4 and 5 (Dec 2)
| Lane | Result | Commit |
|---|---|---|
| github-create | public repo, scan clean (D-017) | `6830b12` docs |
| vercel-deploy | production alias live, Upstash free, smoke:prod 8/8, env names set | `8c8cdbc` |
| followups | `WALLET_TOO_LARGE`, extras re-export, D-018 provenance + tips gate, slide table + test; found the SOL aggregate (D-021) and the dead fallback (D-019) | `90970d5` `fcccb2d` `85e9a4a` `b3a7fdc` |
| readme-verify | four markers kept with reasons, five wrong claims fixed | `28f5774` |
| why-both-v3 | 13-row need table, ranked requests, 4 `TODO(live-run)` slots, 9 doc/code contradictions listed | `3d5adb7` |
| wrapped-landscape | 10 + 10 lists, nearest competitors, X/Reddit unreachable (secondhand) | `c1f8612` |
| security-review | 2 high, 4 medium, 7 low, keys clean, conditionally safe | `c260316` |
| test-audit | 73 files / 640 tests exit 0, top 10 with exact tests | `252211c` |
| orchestrator | VISION entries, style file (D-020), D-019 to D-022 | `fc159b7` `8b496d8` |
