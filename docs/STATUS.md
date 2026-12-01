# Status

Living tracker. The orchestrator updates it at the end of every turn that moved something.
Deadline: **Dec 15 2026, 23:59 UTC** (Superteam Earn submission). Today: Dec 1 (night).
Master plan: `docs/plans/2026-12-02-finish-map.md` (D-014). Freeze Dec 11, submit Dec 14.

## Now
Wave 3 lanes running locally (the AWS runtime did not answer; see Waiting on cube):
- [ ] `wiring-server` → real stages into `defaultStages`, one event model in `lib/events/types.ts`,
  `Report` with slide data, demo reports served from `fixtures/report/`, `pnpm demo:bake` (live-gated),
  end-to-end job test on fixtures.
- [ ] `ui-wiring` → poll loop on `/w/[address]`, honest loading lines per stage, error states per code,
  `?demo=1`, connect chip, share and download buttons, `app/layout.tsx` fonts + dark class.
- [ ] `og-card` → `app/s/[shareId]/opengraph-image.tsx` 1200×630 from `SharePayload`, Option A fonts with
  the numerals check (Option B fallback), attribution test, PNG rendered for the orchestrator to look at.
- [ ] `attribution-check` → raw fetch of the CoinGecko attribution guide, Builder Kit and the Earn listing →
  `docs/research/attribution-and-submission.md`.

## Next (from the finish map, in order)
- [ ] Verify wave 3 (own test runs, count diff, secret grep), commit per lane, `/code-review` on wiring
- [ ] Live smoke on two wallets (orchestrator, keys from `.env`), then `pnpm demo:bake` for `DEMO_WALLETS`
- [ ] GitHub repo (subagent, the moment cube says which account) → unblocks Vercel, AWS, `/verify`
- [ ] Skeleton deploy on Vercel + Upstash by **Dec 3**; measure Redis commands per job
- [ ] Sampler measurements Dec 3 (100-call slice), run Dec 5 to 7 (AWS or local-small), artifact Dec 8
- [ ] README for judges: outline Dec 2, draft Dec 7 with screenshots from the deployed app
- [ ] why-both v3 with real-run numbers; design doc amended for the 3-slide zero-activity deck (D-014)
- [ ] cNFT go/no-go Dec 10; demo video rehearsal Dec 12, record Dec 13; submit Dec 14
- [ ] gstack upgrade available (1.99.0.0 → 1.106.1.0); run `/gstack-upgrade` in an interactive session

## Waiting on cube
- **AWS:** start the dev server (EC2 `i-097a8a3a83507d0c3`, us-east-2) or say "start it"; the orchestrator
  never starts EC2 on its own. The Orca runtime at the server did not answer on Dec 1 night. Also the
  AWS MCP connector needs a fresh sign-in (claude.ai connector settings) if you want it used.
- **GitHub:** personal account or org? Public from day one? "Create it" unblocks Vercel, AWS checkout
  and `/verify`. Needed Dec 2.
- One or two of your own wallet addresses for the demo (public data). Placeholders: the two retail
  pump.fun wallets from the probe.
- CoinGecko dashboard: credit delta after the 123 probe calls on Dec 1, and the daily quota (Dec 4).
- Open the Earn submit form once (login) and paste the field list (Dec 3).
- Upstash free-tier limits as shown in your console; spending OK for Vercel Pro or paid Upstash only if
  free limits fail.
- D-013 / D-014 override if you disagree with any answer.

## Done
- 2026-12-01 · `CONTEXT.md` handoff; `CLAUDE.md`, `docs/VISION.md`, `docs/DECISIONS.md`, `docs/STATUS.md`
- 2026-12-01 · Repo scaffold; CoinGecko AI tooling verified; Helius research; CoinGecko probes 1 and 2;
  Helius probe; fixtures; specs; slide copy; punchlines; design spec; hosting limits
- 2026-12-01 · Next.js 16 scaffold (`de5cdd7`); MVP plan CEO + ENG cleared (`70235b6`, `372084b`);
  why-both v2; wallet connect (`2d40355`); VISION entry for the finish map (`b94981e`)
- 2026-12-01 · Wave 2 verified and committed: job pipeline `24a78f4`, Helius stages `e04d2ad`,
  graveyard/totals/percentile `43da529`, slides `fd140b8`, pricing `be43ebc`. Whole repo after the five:
  typecheck 0, test 48 files / 450 tests, lint 0 (`/Users/cube/casa/solana-wrapped`, `main`).
- 2026-12-01 · Finish map (626 lines) and demo video plan (`docs/demo/`, 4 files, 2:30 script); D-014.
- 2026-12-01 · `/verify` still cannot run: no `origin` remote. Gates run by hand.

## Agents log
| Date | Agent | Task | Output |
|---|---|---|---|
| 2026-12-01 | general-purpose ×5 | Wave 2 lanes | 5 commits, 5 reports, 450 tests total |
| 2026-12-01 | fast-worker `port-helius-tests` | Port old client tests to the new API | 7 → 7 tests, green |
| 2026-12-01 | general-purpose `finish-map` | Master plan | `docs/plans/2026-12-02-finish-map.md`, 11 contradictions listed |
| 2026-12-01 | general-purpose `demo-video` | Script, storyboard, recording plan, checklist | `docs/demo/`, 289 lines |
| 2026-12-01 | general-purpose ×4 | Wave 3: wiring-server, ui-wiring, og-card, attribution-check | running |
