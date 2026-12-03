# Orchestrator handoff, 2026-12-02 about 02:10 UTC

For the session that continues this project (Opus orchestrating, Sonnet workers). You have none of the previous
session's context; everything you need is in files. Read this file, then the read order below, then start lanes from
`docs/plans/next-lanes.md`. Do not re-derive decisions already in `docs/DECISIONS.md`. D-028 records this handoff.

## Update, Opus orchestrator session, Dec 3 about 15:50 UTC
Production runs `51f0d91` (Dec 2 ~14:32 UTC; Vercel success, honesty 17 PASS, `smoke:prod` 10/10, secret scan clean,
build scope not scanned). Local `main` is docs-only commits ahead; they are held until lane 11 stops recording on
production, then pushed after the usual Vercel, honesty and smoke checks. Lane 26 `finish-map-closeout` is done and
re-checked (`7df037e`, `e0aee0a`, `docs/research/breaker-tripped.md`). Lane 11 `video-record` was resumed after the
Dec 2 network outage and is the only lane running; its output is `docs/media/demo/final/solana-wrapped-demo.mp4`
(gitignored). Review it yourself: ffprobe under 180 s at 1920x1080, extracted frames, numbers against the live
reports, shot 8 shows "Link copied." without a manual scroll. Then: reruns on the commit to be submitted (lane 12
`final-scan`, honesty, smoke, full gates, secret scan with a local build so the build scope is covered). Cube-only
items, including the percentile top-up (D-036, possible again since the Dec 3 UTC rollover), stay in
`docs/WAITING-ON-CUBE.md`. `/verify` refuses until cube runs `gstack-checks trust`; run typecheck, test and lint
directly and say so. Next decision id: D-038.

## Update, Opus orchestrator session, Dec 2 04:10 UTC
Live at `1cec598` (gates on the export: 112 files, 1118 tests, 1116 passed, 2 expected fail; Vercel Ready; honesty 14
PASS). Landed since 03:18: lane 6 real bake of mihao, FKey and 28K (`bc7758e`; mihao is the landing example and
`DEMO_WALLETS` on Vercel Production is mihao, FKey, 28K), lane 13 what-if hierarchy (`ab5cc37`), lane 15 `{vsSol}`
precision plus `pnpm demo:rerender` (`daa851b`), lane 14 type scale (`1cec598`). Lanes 16 to 18 in
`docs/plans/next-lanes.md` are the next work. Local dev servers must set `DEMO_WALLETS` (mihao, FKey, 28K) or
`/w/<address>` starts a live job that spends credits.

## Update, Opus orchestrator session, Dec 2 03:18 UTC
Live at `bcee634` (gates on the export, Vercel Ready, honesty 13 PASS); docs at `4ff2f0e`. Lanes 1 to 5 of
`docs/plans/next-lanes.md` are done, plus the scout sell-anchor (D-030 2) and the first what-if polish. Running:
`whatif-polish-2` (compact SOL section, one-line rows at 375, no scroll, dev badge off, one rounded SOL difference for
slide, `{vsSol}` punchline and share card) and lane 6 `bake-demo-wallets` in **phase A only** (bot check, dry-run
bakes in the scratchpad). Phase B (the real bake) is resumed by the orchestrator after `whatif-polish-2` lands:
baked fixtures store rendered punchline text, so any change to punchline fields or rounding needs a re-bake.
STATUS "Now" has the details.

## Read order (30 minutes, in this order)
1. `docs/VISION.md`: cube's inputs, verbatim and dated. Highest authority. If any doc contradicts it, VISION wins.
2. `CLAUDE.md`: rules, stack, verified data-layer facts, commands.
3. `docs/DECISIONS.md`: D-001 to D-028. Read the titles, then the ones your lane touches.
4. `docs/STATUS.md`: Now, Next, Done, Agents log. Update it at the end of every turn that moved something.
5. `docs/plans/2026-12-02-finish-map.md`: everything to finish, with ticks and commit hashes.
6. `docs/research/state-review.md`: the opus review of the state at handoff, with where to expand and what a
   Sonnet-level orchestrator gets wrong here. If missing, the `state-review` lane did not finish; its brief is the
   last entry of the Agents log in STATUS, re-launch it.
7. `docs/plans/next-lanes.md`: ready-to-paste briefs in dependency order. Same caveat if missing.
8. `docs/WAITING-ON-CUBE.md`: everything only cube can do. Never ask cube in session; add the item there.
9. `docs/research/judge-review.md`: two scorecards (24/50 CoinGecko judge, 22/50 consumer judge, if frozen on
   Dec 2 01:30 UTC), ranked gaps, 13 unsupported claims, the disqualification check (section 5).
10. `docs/design/style.md`, `screens.md`, `ux-flows.md`, `motion.md`, `landing.md`, `card.md`, `a11y.md`: the look
    and the specs every front-end lane builds against.

## How the orchestrator works here (do exactly this)
- You plan, brief, answer lanes, verify and integrate. You never grind through volume yourself: your context is the
  scarce resource. One bounded task per lane, one final report each, lanes run in the background
  (`Agent` with `run_in_background: true`, a short `name`), several at once with disjoint file ownership.
- Models: Sonnet by default (`general-purpose` or `fast-worker`), haiku for mechanical sweeps, opus for one
  critical-judgment pass at a time, never fanned out. `api-prober` for budgeted live probes.
- Every brief has: Goal, Read first, Owned paths (disjoint; everything else read-only), Rules, Gates, Report
  format, Model. Copy the format from `docs/plans/next-lanes.md`. Paste the rules block verbatim every time:
  never commit API keys; load keys with `set -a; source .env; set +a` and never print, log or write them; never
  `cat .env`; never run `git checkout/restore/mv/stash/reset/rebase`; commit only owned paths with
  `git add <paths>`, never `-A`; never push; partial work commits as `wip(<lane>):` with what remains in the body;
  heavy commands (typecheck, full vitest, next build) under `lockf -k /tmp/orca-heavy.lock <cmd>` and in the
  background with output to a file; kill any dev server you start; English only; no em dashes in docs.
- Lanes commit their own paths. You verify through an independent path (`git log --stat`, `pnpm typecheck`,
  the targeted test command, `curl` against production), then `git push origin main`. The push deploys
  production through the Vercel Git connection (alias `https://solana-wrapped-rosy.vercel.app`, the only public
  URL). A failed Vercel build leaves the previous deployment live; check the Vercel dashboard or
  `SMOKE_LIVE=1 BASE_URL=https://solana-wrapped-rosy.vercel.app pnpm smoke:prod` after each push.
- A lane's report on its own scope is not verification. Ask it what it saw outside its scope, then check.
- Never read a lane's output file under `/private/tmp/...tasks/*.output`; results arrive as completion
  notifications. If a result is missing, `SendMessage` the lane and ask for its report.
- Every cube input goes into `docs/VISION.md` in the same turn (`### <date> — <title>`, `> quote`, `Context:`).
  Every decision goes into `docs/DECISIONS.md` (`## D-0xx · date · title`, **Decision.** **Why.** **Rules out.**).
  Anything only cube can do goes into `docs/WAITING-ON-CUBE.md` under the piece it unblocks.
- Orchestrator commits end with `Co-Authored-By: <your model name> <noreply@anthropic.com>` (the harness tells you the exact line);
  lanes use the line the harness gives them. PR descriptions end with
  `🤖 Generated with [Claude Code](https://claude.com/claude-code)`. There are no PRs so far; work lands on `main`.
- Typecheck and tests are separate gates. Report both with the `pwd` and branch of the same command. `cmd | tail`
  loses the exit code; use `pipestatus` or run the bare command.
- Never start, stop or resize EC2. Never add GitHub Actions workflows. Vercel Hobby and Upstash free only.

## State at handoff
- Local `main` = `origin/main` after the push that followed this file (check `git status -sb`). Production was
  last deployed from `edd78a3` plus env; the push deploys the paper/ink look, the 7-slide deck (wip), the new
  card, landing and README. Verify with `pnpm smoke:prod` (10 checks) and the judge-review section 5 check.
- `pnpm typecheck`: exit 1, 17 errors, all in `tests/lib/slides/view-model.test.ts` (old slide keys, old data
  fields, a `fallbackMode` reference at line 125). Everything else typechecks. This is the first thing to fix.
- Full `pnpm test`: nobody got a complete run tonight; the `lockf` queue sat behind the sampler. Known red tests
  (from lane reports, re-run to confirm): `tests/lib/content/select.test.ts` (3, old pool-to-slide mapping),
  `tests/lib/content/parse-punchlines.test.ts` (2, one likely stale, one untriaged),
  `tests/components/slides/states.test.tsx` (1, Retry-After button copy), `tests/lib/slides/view-model.test.ts`
  (rewrite), `tests/app/pages/pages.test.tsx` (landing test looks for `/wallet address/i` and a "try the demo"
  link that no longer exist; share-page tests may need the new copy), `tests/lib/report/report-extras.test.ts:40`
  (hidden percentile expects `null`, gets `false`), `tests/components/slides/deck.test.tsx` (unchecked),
  `tests/lib/slides/copy-doc.test.ts` (docs not rewritten). The last clean full run was `e6e292e`: 85 files,
  765 tests, 1 expected fail. The gate after the fixes is the per-file count diff against that, not "green".
- Lanes that finished tonight and what they left (details in STATUS › Agents log wave 6):
  - counterfactual-engine: `afd7a41`, `92e5a8a`, `e25bbc1`. Per-buy SOL hold, `kind: missed|dodged`,
    `fallbackMode` gone, both fixtures re-baked (28K7: 3 dodged rows, SOL −111.20; FKey: 2 dodged, +0.28).
    Open: `view-model` ignores `kind: "dodged"` rows; TARD "3.6x" unverified.
  - slide-model-7: `d3f749a` wip. 7 slides built; red tests above; `docs/design/slides.md` and
    `docs/content/slides-copy.md` not rewritten; 90-character template test missing; duplicate-symbol suffix uses
    the first 4 mint chars (should be the last 4).
  - motion-primitives: `d56f498`. `lib/motion/` with CSS, count-up hook, tests. Deck not yet wired to it.
  - wallet-flow: `3eab028`. One navigation per connect, Phantom/Solflare deep links (verified formats), test-network
    notice, account switch. Real-phone checks are cube's (WAITING-ON-CUBE › Real-phone checks).
  - demo-percentile-guard: `731b76e`. `hideUnrealPercentile` in `lib/report/demo.ts`; same rule lives inline in
    `lib/report/stages/assemble.ts:85,103`; consider one shared function. `fixtures/report/demo-report.json`
    (synthetic, percentile 88) still exists; `?demo=1` is now dev-only.
  - smoke-fix: `78286d4`. `pnpm smoke:prod` 10/10 against production on the demo wallet.
  - card-reskin: `a5c4c40` wip. Card on inverted tokens, moment picker (D-027), `hideAmounts`, share page,
    retention copy, Geist deleted, `docs/media/cards/*.png`. Open: share-page screenshots and loop, eslint, the
    usage comment in `scripts/render-card.ts` (needs `--conditions=react-server`). Satori ignores `tnum`.
  - landing-page: `030f24c` wip. Landing on the spec, loop empty, screenshots saved. Open: `FORM_FIT` selector
    workaround in `components/landing/Landing.tsx` until `LandingForm.tsx` adopts the parts; `pages.test.tsx`.
  - a11y-parts: `12763d6` wip. Contrast table in `docs/design/a11y.md`; two token changes proposed (accent
    `#F84B00`, inverted meta `#84807A`), gated on `it.fails` tests; reduced-motion block; input focus outline.
  - gap-evidence: `4cf838e`. `pnpm compare:coverage`; evidence in `docs/research/evidence/`; why-both section 7.
    Finding: version-1 swaps appear in CoinGecko 3 of 25 times on 28K7; 0 multi-hop splits on these two wallets.
  - wallet-scout: `7384d66` wip. No shortlist yet; pagination bug fixed; cache under `data/cache/scout/`.
    Resume command is in its doc; about 3 wallets to run, then fill the shortlist; check labels on an explorer.
  - readme-refresh: `3c1ca54` wip. Claims audit applied; test counts pending the full run; Helius Free plan
    exists (1M credits, Parsed Events included) but endpoint availability on Free is not confirmed.
  - cost-model `52594bd`, submission-draft `da5b013`, judge-review `70a74f4`, why-both-live `c91c77e`,
    deploy-env `aa32bb5`, finish-map `de106d8`, style-tokens `e6e292e`: done.
  - sampler-run-300: stopped early at 01:43:56 UTC. 217 wallets probed, 47 kept, 170 rejected, 1,816 CoinGecko calls by
    the sampler's own ledger (plus 31 on two retries), 0 Helius calls. Pace was about 19 kept wallets per 10 minutes, so
    300 kept is about 2.5 hours. The artifact `data/cache/percentile-sample.local-300.json` is a 0-wallet file (the
    sampler only writes at run end; the `--max-calls` retries produced empty samples and truncated
    `data/cache/sampler/wallets-300.jsonl` to 7 lines). The 2,326 cache files are intact. `data/percentile-sample.json`
    is still the 20-wallet placeholder; nothing was swapped. Resume command (env names only):
    `set -a && source .env && set +a && SAMPLE_LIVE=1 SAMPLE_DAILY_CAP=8000 pnpm tsx scripts/sample-wallets.ts --target 300
    --max-calls 12000 --out data/cache/percentile-sample.local-300.json --wallet-log data/cache/sampler/wallets-300.jsonl
    >> data/cache/sampler/run-300.log 2>&1`. Run it without `lockf`. Watch the first minutes: if already-probed wallets
    are not replayed free from the cache, that is a resume bug in `lib/report/percentile/sampler/`. Lane 5 waits on it.
  - state-review (opus): `d7a35e2`. Top findings: production (still `edd78a3` until the push) served
    `{"placeholder":true,"hidden":false}` for both baked wallets and the landing still linked `DemoWaLLet…`; the
    committed baked fixtures carry the 20-wallet placeholder percentile and rely on `hideUnrealPercentile` at request
    time in production, so verify on the live JSON after the deploy (lane 2); `fixtures/report/demo-report.json:65`
    (synthetic, dev-only) claims `sampleSize: 1000`; "Try the demo" is hardcoded to FKey in `lib/slides/demo.ts:15`,
    separate from `DEMO_WALLETS`; one pulse remains at `components/slides/states.tsx:57`; five commits are `wip(`.
    Doc inconsistencies are listed in section (e) as file:line; lane 7 fixes them.
  - Uncommitted files in the tree belong to a lane that did not finish (D-028): re-launch from its brief, never
    delete or revert. At the push that followed this file, the tree was clean.

## First hour of the new session
Follow `docs/plans/next-lanes.md` (written by the opus `state-review` lane, commit `d7a35e2`); its table says when each
lane starts. Start now: lane 1 `gates-head` (sonnet) and lane 7 `docs-reconcile` (haiku). Lane 2 `prod-honesty` starts
when the push that followed this file is Ready on Vercel. Lanes 3 to 6 wait on the in-flight lanes listed at the top of
that file; lanes 8 to 12 are dated (Dec 7, 11, 12, 13, 14). Read `docs/research/state-review.md` sections (c) and (f)
before launching anything. Notes for lane 1 from the old session: the three hero lines the view-model test should pin
are the TARD cross-reference, the FKey same-day deaths and the SOL scoreboard; `lib/slides/view-model.ts` must read
`kind: "dodged"` rows; baked fixtures keep counterfactual rows under `extras.counterfactuals` (3 on 28K7, 2 on FKey),
not as a `sections[]` entry, so check which one the view-model reads before calling the slide empty. Also for lane 1 or 3:
`app/globals.css:118-134` still has the old `.enter` class (migrate to `.m-settle`), and the three pulses live at
`components/ui/progress.tsx:24`, `components/ui/skeleton.tsx:5` and `components/slides/states.tsx:55-57`
(replacements in `docs/design/motion.md` section 10).

## Pitfalls learned tonight (each cost real time)
- `lockf -k /tmp/orca-heavy.lock` is machine-wide; a long sampler run starves every other heavy command. Run the
  sampler without the lock, or at a time no gate runs. Check holders with `lsof /tmp/orca-heavy.lock`.
- Headless Chrome clamps `--window-size` below 500px wide; use CDP device emulation (helper existed in the old
  session's scratchpad; rewrite it: `Emulation.setDeviceMetricsOverride` 375x812, deviceScaleFactor 2).
- `pnpm test --reporter=json --outputFile=<path>` gives per-file counts; zsh `pipestatus` keeps exit codes.
- `server-only` modules need `pnpm exec tsx --conditions=react-server` for scripts; tests alias it to a stub.
- Satori needs static TTFs and ignores `font-feature-settings`; `fonts: []` throws.
- `vercel link` writes `.env.local` with an OIDC token; delete it. Upstash is `vercel integration add
  upstash/upstash-kv --no-env-pull --no-claim --json`.
- The default smoke address is a baked demo wallet: `start` returns a deterministic `demoJobId`, no job exists.
- Lanes report full-suite failures that belong to other lanes' mid-edit files; always ask for the file list.
- Helius returns `paginationToken` even on short pages; only a full 1,000-row page means "more".
- The AWS Orca runtime did not answer; the orchestrator never starts EC2 (cube's call, WAITING-ON-CUBE).
- The sampler writes its artifact only when a run ends; killing it loses the sample. Rerunning with a small
  `--max-calls` to force a write produced a 0-wallet artifact and truncated the wallet log. Let a run finish, or give the
  sampler a checkpoint before relying on a kill.
- `.claude/*` is gitignored; `.claude/handoffs/` is now an exception so this file travels with the repo.
- Baked fixtures (`fixtures/report/*.json`) store rendered punchline text (`punchlines.*.text`). A change to
  `slideFields` in `lib/slides/view-model.ts`, to templates or to rounding does not reach the examples until they
  are re-baked. Since `daa851b`, `pnpm demo:rerender` re-renders that text offline (zero calls, deterministic);
  a full `pnpm demo:bake` is only for changes to the data itself.

## Update, Opus orchestrator session, Dec 2 ~04:20 UTC
- **Live at `7d2fc15`.** Gates on an export: tsc 0; vitest 0, 113 files, 1147 tests (1145 passed, 2 expected failures);
  eslint 0. Vercel success, honesty 14 PASS, smoke:prod 10/10. The FKey demo job on production serves the new copy.
- Lanes 16, 17 and 18 are done and live. No lane is running.
- The per-stage measurement behind the 69.4% figure is committed in
  `docs/research/measurements/2026-12-02-run-l18-by-stage.jsonl`. `credits.helius` in that record is a
  docs-rate estimate for `getTransactionsForAddress` only (12 pages x 10); parsed-events credits are not summed.
- For lane 19 `style-exit-gate`, two open items:
  - lane 16 did not run the style.md "five default-shadcn things" pass on its screenshots;
  - the inverted-slide logo plate differs from style.md (the build puts the white-wordmark lockup bare on ink, and on an
    ink plate on paper).
- Next work is no longer date-gated (D-034, VISION 13:25 UTC): waves A (9, 12 pre-scan, 19), B (8, 10), C (11), see
  `docs/STATUS.md` Next. The optional Fk42 re-check can run after Dec 3 UTC. Cube-only items are in
  `docs/WAITING-ON-CUBE.md`.
- Pitfall: a lane's own gate counts include whatever other lanes left uncommitted in the shared tree. Only the export
  count is authoritative; record that one.
