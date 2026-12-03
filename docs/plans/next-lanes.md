# Next lanes, from 2026-12-02 02:05 UTC

Written by `state-review` (see `docs/research/state-review.md`). Twelve subagent briefs in dependency order, ready to
paste. Owned paths are disjoint across all twelve. Anything a lane needs from cube points at
`docs/WAITING-ON-CUBE.md`; lanes never ask cube directly.

Lanes still in flight at handover (do not double-assign their files): `wallet-scout` (`scripts/scout-wallets.ts`,
`tests/scripts/scout-wallets.test.ts`), `sampler-run-300`, `why-both-live` (`docs/research/why-both.md`),
`readme-refresh` (`README.md`), `slide-model-7`, `card-reskin`, `a11y-parts`. Wait for each one's commit before
starting the lane below that owns the same file.

**Update 03:00 UTC Dec 2 (Opus orchestrator).** `f7fcf33` is live (gates on export, Vercel Ready, honesty exit 0). The
sampler finished at N = 300 (`data/cache/percentile-sample.local-300.json`); the missed audit reported (D-030). Running:
- `percentile-swap` (lane 5, extended): real 300-wallet artifact, provenance and caveats in the drawer, real N on the
  loading comparison line, percentile rows on one line at 375, offline refresh of the baked fixtures' percentile section.
  Owns lane 5's paths plus `lib/slides/view-model.ts`, `components/slides/PercentileSlide.tsx`, the N wiring files and
  `fixtures/report/{FKey,28K7}*.json` (percentile section only).
- `mint-rank-fix`: D-030 (1), `chooseMints` ranks by traded value. Owns `lib/report/stages/pipeline.ts` and its tests.
- `scout-sell-anchor`: D-030 (2), the scout measures a miss the way the engine does. Owns the scout script, test, doc.
- `docs-reconcile` (lane 7 rewritten): `docs/design/ux-flows.md` and `docs/design/landing.md` match the code.
Queued: `whatif-polish` after lane 5 (shares `view-model.ts` and `copy.ts`): the hero difference and the two rows must
add up on screen ($238 vs -$237 and +$0.28), the SOL figure drops from display to headline size so the counterfactual
stays the one giant thing (style.md: one idea per screen). Lane 6 after the Dec 3 UTC Fk42 engine check and the scout run.
Done since: `mint-rank-fix` (`5149fb1`, verified: `AssetAmount.amount` is the human decimal, 5 targeted tests green),
`docs-reconcile` (`cf71c9c`, `da64ad7`; D-031). Leftover for a small docs lane (`ux-flows-leftovers`, haiku, owns
`docs/design/ux-flows.md` only): "Connect a wallet" is not a code label (1.2, 3.1); the 1.2 footer copy differs from
`components/landing/Landing.tsx:40`; the 1.2 "Paste" button does not exist; 3.3 bodies for BUDGET_EXHAUSTED,
WALLET_TOO_LARGE and JOBS_UNAVAILABLE differ from `copy.ts`; 3.3 asks for an `offline` case that already exists;
loading icons in 1.3, 6 and 7; the R2 risk paragraph describes the old retry. Copy the code strings verbatim.

**Update 02:50 UTC Dec 2 (after `06ccbfa` went live).** Running, with disjoint owned paths and the shared dev server on
port 3100 (orchestrator stops it when the three UI lanes report):
- `missed-audit`: why seller-first wallets show no 3x miss in the engine; writes `docs/research/missed-audit.md`, may add
  an `it.fails` test, changes no engine code. D-029 holds `MISSED_MIN_RATIO = 3` and lane 6 until it reports.
- `deck-copy-fix`: what-if SOL row vs holding-SOL window, "Top 95%" rank wording, Totals units at the source, Trades lead
  duplicate. Owns `lib/slides/view-model.ts`, `lib/slides/copy.ts`, WhatIf/Percentile/Totals/Trades slides.
- `deck-shell-fix`: inverted slides fill the viewport from 768px, the "Comparing you with {N} wallets" loading line only
  when a rank will show, a safe default when a 429 has no Retry-After. Owns StoryShell, SlideFrame, states, ReportRunner,
  report-client, `app/globals.css`.
- `small-fixes`: share gone page answers 404 (and the honesty script checks it), ConnectButton classes on style.md tokens.
After they report: a `docs-reconcile` pass aligns `docs/design/ux-flows.md` and `docs/design/landing.md` (FORM_FIT) to the
code. Lane 5 (`lib/slides/copy.ts`) waits for `deck-copy-fix`.

Update 02:45 UTC Dec 2 (Opus orchestrator). Lanes 1, 2, 4 and 7 are done; lane 3 landed its motion and red fixes
(`11e8053`, `5fce765`, `f4880ee`) and was split in two, now running: `deck-slides` (the 7 slides, `components/ui/**`,
`app/globals.css`, `lib/motion/**`) and `deck-states` (`states.tsx`, `ReportRunner.tsx`, `lib/slides/report-client.ts`,
`app/dev/states/`, and the state and error entries of `lib/slides/copy.ts`). Also running: `landing-parts`
(`components/landing/**`, `LandingForm.tsx`, `app/page.tsx`), `scout-widen` (the scout script, its test and doc), and
`connect-guard` (`tests/components/wallet/connect-flow.test.tsx`). Lane 5 `percentile-swap` must wait for the
`deck-states` commit before it edits `lib/slides/copy.ts`. Lane 6 waits for `scout-widen` to report qualifying wallets.

Orchestrator steps between lanes (not lanes): push `main` after lane 1 is green; set Vercel env vars named in a
lane's report; tick the finish map with the commit hash after an independent check.

| # | Lane | Starts when | Model |
|---|---|---|---|
| 1 | `gates-head` | now | sonnet |
| 2 | `prod-honesty` | the push from lane 1 is Ready on Vercel | sonnet |
| 3 | `deck-visual-pass` | `slide-model-7`, `card-reskin`, `a11y-parts` committed | sonnet |
| 4 | `why-both-cost` | `why-both-live` committed | sonnet |
| 5 | `percentile-swap` | `sampler-run-300` reported with an artifact | sonnet |
| 6 | `bake-demo-wallets` | lane 5 landed and `wallet-scout` committed | sonnet |
| 7 | `docs-reconcile` | now | haiku |
| 8 | `readme-screens` | done, `e9df1eb` + `586d680` + `a8e854c` (live) | sonnet |
| 9 | `freeze-review` | done, `f7bddf3` (`docs/research/freeze-review.md`; must-fix list drives lanes 22 to 25) | opus |
| 10 | `video-rehearsal` | done, `c8ee022` + `7cb43d3` (live; the share problem it found is fixed in `4c5e213`) | sonnet |
| 11 | `video-record` | done `c6b791a`: 144 s 1080p captions-only cut of `51f0d91`, every number checked against `/api/report`; kept as a fallback; the re-shoot waits for cube's visual sign-off on v2 (D-041; file gitignored) | sonnet |
| 12 | `final-scan` | pre-scan done, `00378f9` (clean); again on the commit that will be submitted | sonnet |
| 13 | `whatif-hierarchy` | done, `ab5cc37` | sonnet |
| 14 | `deck-type-scale` | done, `1cec598` (live) | sonnet |
| 15 | `sol-punchline-rerender` | done, `daa851b` (live) | sonnet |
| 16 | `deck-copy-polish` | done, `7d2fc15` (live) | sonnet |
| 17 | `ux-flows-leftovers` | done, `e8e1b89` (live) | haiku |
| 18 | `why-both-per-stage` | done, `081a0b8` `9c4d037` `f04473b` (live) | sonnet |
| 19 | `style-exit-gate` | done, `97d75f3` (live; scroll fix, lockup plate, missing-key) | sonnet |
| 20 | `judge-first-run` | done, `57cfa98` (`docs/research/first-run.md`) | sonnet |
| 21 | `first-run-fixes` | done, `688271e` (live) | sonnet |
| 22 | `percentile-dust-rule` | done, live; `3895a41` + `ee5a6fb` + `44afe31` (59 wallets recomputed from the raw log, RED without B4 confirmed by the orchestrator, ledger 6202) | sonnet |
| 23 | `freeze-copy` | done, `2c81513` + `bd4c3f6` + `8c6237c` + `1a35875` + `83ec36b` (live) | sonnet |
| 24 | `landing-cta` | done, live; `ea89f66` (re-shot over CDP at a true 375; RED of its 3 tests confirmed by the orchestrator) | sonnet |
| 25 | `docs-claims` | done, live; `74f3d05` + `8978e6b` (call counts, SOL figure and 34 of 49 re-checked by the orchestrator) | sonnet |
| 26 | `finish-map-closeout` | done `7df037e` (+ orchestrator fix `e0aee0a`): breaker tripped at budget 0, three baked wallets 200, other address 429 and the limit page, zero provider calls (`docs/research/breaker-tripped.md`) | sonnet |
| 27 | `fk42-recheck` | done `81f574c`: engine shows PUMPCHAN sold 11-26, 16.4x ($2,941) and 14.4x ($736) same token and day; reads as a person (21 swaps, 5 days, 0 sub-minute round trips); thin report next to mihao (`docs/research/fk42-recheck.md`) | sonnet |
| 28 | `wrapped-study` | done `99c7270` + `5c085b7`: per-clip timelines, nine timed patterns, a mimic map per screen; orchestrator spot-checked g-1 against the frames (zero to 240 ms, lands 1,760 ms) | sonnet |
| 29 | `full-pass` | done `9394a37`: ten ranked findings (`docs/research/full-pass-2026-12-03.md`); small ones go to lane 31, the rest to the v2 spec | sonnet |
| 30 | `end-and-mark` | done `f771e0b`, re-checked (gates on `99c7270`, RED on `6de2e71` components); live at `9394a37` | sonnet |
| 31 | `audit-small-fixes` | done `6c36d55`, re-checked (gates on `df38b48`, RED on `69c2e8d` sources), live at `df38b48` | sonnet |
| 32 | `motion-spec-v2` | done `0f1331c`; section 7 amended by D-042; build split in `docs/plans/v2-lanes.md` | sonnet |
| 33 | `motion-foundation` | done `df38b48`, re-checked (frozen install, gates, hold-mutation RED), live | sonnet |
| 34 | `frame-check` | done `8b7f005`, re-checked (export gates, 18 tests alone, contact sheet read), live at `1611523`. Proof run on today's deck: count ends ~645 ms after the tap with no hold, the v1 count that V2 replaces | sonnet |

---

## Lane 1: `gates-head`

### Goal
Prove that `main` at HEAD is green so the orchestrator can push it. Production is 21 commits behind and still shows
the placeholder percentile and the synthetic demo link (state-review (c)1); every fix exists only locally. Run all
four gates on HEAD, compare per-suite test counts against `docs/research/test-audit.md` (640 tests at `252211c`), and
list any suite that lost tests. Do not fix code: if a gate fails, report the failing file and the first error.

### Read first
`CLAUDE.md`, `docs/research/test-audit.md`, `docs/research/state-review.md` sections (b) and (c).

### Owned paths
`docs/research/gates-log.md` (append a dated section).

### Rules
- Never commit API keys. Load keys with `set -a; source .env; set +a` and never print them, never echo a URL that carries one.
- Never run git checkout, restore, mv, stash, reset or rebase.
- Commit only your owned paths with `git add <paths>`, never `-A` or `.`. Never push (the orchestrator pushes after its own gates).
- No dev server, watcher or emulator left running when you report.
- Heavy commands (tsc, full vitest, next build, repo-wide eslint) run under `lockf -k /tmp/orca-heavy.lock`.
- No em dashes, no nested ternaries, English only. Files outside Owned paths are read-only; if you need one, stop and report.

### Gates
In `/Users/cube/casa/solana-wrapped`, print `pwd` and `git branch --show-current`, then separately, each with its
own `echo $?`: `lockf -k /tmp/orca-heavy.lock pnpm typecheck`, `lockf -k /tmp/orca-heavy.lock pnpm test`,
`lockf -k /tmp/orca-heavy.lock pnpm lint`, `lockf -k /tmp/orca-heavy.lock pnpm build`. Delete `.next` afterwards.

### Report format
Under 250 words: HEAD hash, each gate's exit code with pwd and branch, test total and per-suite diff, commit hash of
the log, what remains, exact next step ("orchestrator pushes" or "fix X in Y").

### Model
sonnet

---

## Lane 2: `prod-honesty`

### Goal
After the push is live, prove production shows no fabricated number and no false copy, and leave a script that
repeats the check on Dec 11 and Dec 14. Checks: (1) judge-review section 5: for FKey and 28K, the `curl | jq -e` on
`/api/report/<address>` returns `true` (no visible placeholder percentile); (2) the landing HTML contains no
`DemoWaLLet` and its "Try the demo" link resolves to `/w/<address>` of a wallet listed in production `DEMO_WALLETS`,
and that report returns from the baked path (fast, no job started); (3) the landing, the report page and the
share 404 page contain no "Nothing is stored" or "nothing was stored", and the retention copy matches D-014
(reports 7 days, share links 90 days); (4) `/w/<any>?demo=1` in production renders the real or empty report, never
`DemoMint`. Run `pnpm smoke:prod` once.

### Read first
`docs/research/judge-review.md` section 5 and the claims table, `docs/DECISIONS.md` D-014, `lib/slides/demo.ts`,
`app/w/[address]/page.tsx`, `scripts/smoke-prod.ts`.

### Owned paths
`scripts/check-prod-honesty.sh`, `docs/research/prod-honesty.md`.

### Rules
- Never commit API keys. Load keys with `set -a; source .env; set +a` and never print them, never echo a URL that carries one.
- Never run git checkout, restore, mv, stash, reset or rebase.
- Commit only your owned paths with `git add <paths>`, never `-A` or `.`. Never push (the orchestrator pushes after its own gates).
- No dev server, watcher or emulator left running when you report.
- Heavy commands (tsc, full vitest, next build, repo-wide eslint) run under `lockf -k /tmp/orca-heavy.lock`.
- No em dashes, no nested ternaries, English only. Files outside Owned paths are read-only; if you need one, stop and report.

### Gates
The script exits non-zero on any failed check; run it against `https://solana-wrapped-rosy.vercel.app` and report
its exit code. `pnpm typecheck` is not affected (shell only); say so. Report pwd and branch.

### Report format
Under 250 words: deployed hash checked, each of the four checks pass or fail with the evidence line, smoke:prod
result, commit hash, what remains, exact next step.

### Model
sonnet

---

## Lane 3: `deck-visual-pass`

### Goal
Bring every deck screen to `docs/design/style.md` and close the 13 state cases in `docs/design/ux-flows.md`
section 3.2 to 3.4. Use cube's method verbatim (VISION 2026-12-02): parts from `components/ui`, the look from
style.md, "write the layout spec in words first, build second, screenshot third. then list 5 things in the
screenshot a default shadcn page also has, fix each, repeat until the list is empty". Specifics: import and use
`lib/motion` (settle, stamp, draw, count, beat; `motion.css`) instead of Tailwind animation utilities; replace the
last pulse at `components/slides/states.tsx:57` and confirm `components/ui/progress.tsx` and
`components/ui/skeleton.tsx` stay pulse-free; reduced-motion fallbacks per `docs/design/motion.md`; the attribution
link (`AttributionLink`, constant in `lib/content/attribution.ts`) on every slide and card that shows data;
on-slide provenance lines from `docs/design/screens.md` section 5; mobile first at 375 px. No copy changes in
`lib/slides/copy.ts` (lane 5 owns it); list needed copy changes in the report.

### Read first
`docs/design/style.md`, `docs/design/screens.md`, `docs/design/ux-flows.md`, `docs/design/motion.md`,
`lib/motion/index.ts`, `components/slides/**`, `components/ui/**`, `docs/research/judge-review.md` gap 10.

### Owned paths
`components/slides/**`, `components/ui/**`, `app/globals.css`, `tests/components/slides/**`,
`tests/components/ui/**`, `docs/media/screens/deck-*.png`.

### Rules
- Never commit API keys. Load keys with `set -a; source .env; set +a` and never print them, never echo a URL that carries one.
- Never run git checkout, restore, mv, stash, reset or rebase.
- Commit only your owned paths with `git add <paths>`, never `-A` or `.`. Never push (the orchestrator pushes after its own gates).
- No dev server, watcher or emulator left running when you report.
- Heavy commands (tsc, full vitest, next build, repo-wide eslint) run under `lockf -k /tmp/orca-heavy.lock`.
- No em dashes, no nested ternaries, English only. Files outside Owned paths are read-only; if you need one, stop and report.

### Gates
`pnpm typecheck` and `pnpm test tests/components` separately, each with exit code, pwd and branch. Screenshots at
375 and 1280 for each of the 7 slides and each state case, saved as `docs/media/screens/deck-*.png`.

### Report format
Under 250 words: commit hash(es), the 13 states each done or not, screenshots list, the last "5 things" list and
its fixes, copy changes wanted from lane 5, what remains, exact next step.

### Model
sonnet

---

## Lane 4: `why-both-cost`

### Goal
Make the CoinGecko judge quote us (judge-review section 4). Add to `docs/research/why-both.md`: (1) the per-transaction
coverage table produced by `pnpm compare:coverage` (`4cf838e`), linked to `docs/research/evidence/`; (2) next to
request 1, our measured call counts per report from `fixtures/report/*.meta.json` and the sampler's death-date calls,
and the sentence "this endpoint cuts our calls by X%" with the arithmetic shown. Numbers come only from committed
files; no estimate without the word "estimate". Say "calls", not "credits" (D-018) until the dashboard item in
`docs/WAITING-ON-CUBE.md` "Accounts" is answered.

### Read first
`docs/research/why-both.md`, `docs/research/judge-review.md` section 4, `docs/research/cost-model.md`,
`docs/research/sampler-measurements.md`, `docs/research/evidence/`.

### Owned paths
`docs/research/why-both.md`.

### Rules
- Never commit API keys. Load keys with `set -a; source .env; set +a` and never print them, never echo a URL that carries one.
- Never run git checkout, restore, mv, stash, reset or rebase.
- Commit only your owned paths with `git add <paths>`, never `-A` or `.`. Never push (the orchestrator pushes after its own gates).
- No dev server, watcher or emulator left running when you report.
- Heavy commands (tsc, full vitest, next build, repo-wide eslint) run under `lockf -k /tmp/orca-heavy.lock`.
- No em dashes, no nested ternaries, English only. Files outside Owned paths are read-only; if you need one, stop and report.

### Gates
Docs only: `pnpm typecheck` not needed; run `pnpm compare:coverage` once only if the evidence is missing a wallet,
and report its exit code. Report pwd and branch.

### Report format
Under 250 words: commit hash, the X% figure and its inputs, what remains, exact next step.

### Model
sonnet

---

## Lane 5: `percentile-swap`

### Goal
Replace the 20-value placeholder with the `sampler-run-300` artifact and make the slide say exactly what it is.
Swap `data/percentile-sample.json` for the real artifact (sorted per-metric arrays, `sampleSetSha256`, counts kept
and dropped, method, date). The percentile is shown only when `method` is not `placeholder`. Provenance sentence
on the slide and in the drawer, plain language: "Ranked against N Solana wallets we sampled on <date> from
CoinGecko pool trades. Method and sample: <link>." N and the date come from the artifact, never a literal. Copy
lives in `lib/slides/copy.ts`; also apply the copy changes lane 3 listed. If the run failed or N is under 300,
keep the placeholder hidden and report; do not ship a partial sample as real. Decision context: D-025.

### Read first
`docs/DECISIONS.md` D-018 and D-025, `lib/report/percentile/sample.ts`, `lib/report/stages/assemble.ts`,
`scripts/sample-wallets.ts`, `docs/research/sampler-measurements.md`, `docs/design/screens.md` slide 6,
`docs/design/copy-audit.md` item 16.

### Owned paths
`data/percentile-sample.json`, `lib/report/percentile/**`, `lib/slides/copy.ts`, `tests/lib/report/percentile/**`,
`tests/lib/slides/copy*.test.ts`, `docs/research/percentile-method.md`.

### Rules
- Never commit API keys. Load keys with `set -a; source .env; set +a` and never print them, never echo a URL that carries one.
- Never run git checkout, restore, mv, stash, reset or rebase.
- Commit only your owned paths with `git add <paths>`, never `-A` or `.`. Never push (the orchestrator pushes after its own gates).
- No dev server, watcher or emulator left running when you report.
- Heavy commands (tsc, full vitest, next build, repo-wide eslint) run under `lockf -k /tmp/orca-heavy.lock`.
- No em dashes, no nested ternaries, English only. Files outside Owned paths are read-only; if you need one, stop and report.

### Gates
`pnpm typecheck` and `pnpm test tests/lib/report tests/lib/slides` separately, with exit codes, pwd and branch.
A test asserts the slide is hidden when `method == "placeholder"` and shows N from the artifact otherwise.

### Report format
Under 250 words: commit hash, N, sample hash, the provenance sentence as rendered, what remains, exact next step
(lane 6 re-bake).

### Model
sonnet

---

## Lane 6: `bake-demo-wallets`

**Update (Opus orchestrator, after `46a93eb`).** The scout now measures a miss with the engine's own
`computeCounterfactuals` (D-030 2), and three wallets are engine-confirmed (`docs/research/wallet-scout.md`,
evidence in `data/cache/scout/anchored.json`):
- `5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ`: mihao, sold 11-10, 12.2x, $9,672 missed, 3 qualifying sells. Lead
  candidate.
- `ESzv76MdjyiaNikq9trqoP2VxyDSxJKxuhL21vKuUWs5`: SIDOOR, sold 11-22, 3.93x.
- `DM5CjwMfJoqtbFC459uFXf5dVHJNhMT977dniEZ94fWq`: SI, sold 09-30, 9.16x, $9,986, but 32 qualifying sells over 11
  mints, which may be a bot.
Fk42 is no longer a gate; it stays an optional extra once its 11-26 sells are 7 days old.

Before baking a candidate, run a bot check from its own events: trades per active day and the share of
sub-minute round trips. Skip a wallet that reads as automated, and say why. The baked lead wallet must show its miss
on the what-if slide after the bake, through the engine (`chooseMints` fix `5149fb1` included), not from the scout.

Re-bake FKey and 28K too, so punchlines and `bestMoment` are re-picked against the real 300-wallet ranks
(`a75481d` refreshed only the percentile section offline). Budget for the lane: at most 1,500 CoinGecko calls and
300 Helius calls. Stop and report if a bake would exceed it.


### Goal
Bake the wallet-scout shortlist so at least one production demo wallet shows a real counterfactual (missed or
dodged), and make the committed fixtures honest. Run `pnpm demo:bake` for FKey, 28K and the shortlisted wallets
(3 to 4 total, D-014), with `NODE_ENV=production` so no visible placeholder is written. Never hand-edit a fixture.
Fix `fixtures/report/demo-report.json` so it does not claim `"sampleSize": 1000` (state-review (c)3): mark it
synthetic in its own fields. Make the "Try the demo" target the first baked wallet that has a counterfactual,
keeping `lib/slides/demo.ts` and `.env.example` `DEMO_WALLETS` in agreement. Report the `DEMO_WALLETS` value for the
orchestrator to set on Vercel (env name and addresses only). If no shortlisted wallet has a counterfactual, soften
the landing claims in `app/page.tsx` to "when your year has one". Which wallet to feature and permission to show
`28K7…`: `docs/WAITING-ON-CUBE.md` "Data" item 3; until answered, use public wallets by short address only.

### Read first
`docs/research/wallet-scout.md`, `scripts/demo-bake.ts`, `lib/report/demo.ts`, `lib/slides/demo.ts`,
`app/page.tsx`, `docs/research/state-review.md` (c)2 to (c)5.

### Owned paths
`fixtures/report/**`, `lib/slides/demo.ts`, `.env.example`, `app/page.tsx`, `tests/lib/report/demo*.test.ts`,
`tests/components/landing/**`.

### Rules
- Never commit API keys. Load keys with `set -a; source .env; set +a` and never print them, never echo a URL that carries one.
- Never run git checkout, restore, mv, stash, reset or rebase.
- Commit only your owned paths with `git add <paths>`, never `-A` or `.`. Never push (the orchestrator pushes after its own gates).
- No dev server, watcher or emulator left running when you report.
- Heavy commands (tsc, full vitest, next build, repo-wide eslint) run under `lockf -k /tmp/orca-heavy.lock`.
- No em dashes, no nested ternaries, English only. Files outside Owned paths are read-only; if you need one, stop and report.

### Gates
`pnpm typecheck` and `pnpm test tests/lib/report tests/components/landing` separately, with exit codes, pwd and branch. Plus
`jq` over every baked file: zero sections with `placeholder==true and hidden!=true`, and at least one counterfactual
section across the set.

### Report format
Under 250 words: commit hash, wallets baked with sections per wallet, `DEMO_WALLETS` value to set, example wallet,
what remains, exact next step.

### Model
sonnet

---

## Lane 7: `docs-reconcile`

### Goal
Mechanical fixes for the document inconsistencies in `docs/research/state-review.md` section (e) that sit in files
this lane owns. Remove the superseded `docs/demo/` set with `git rm` (it is replaced by `docs/plans/demo-video.md`,
line 7). Add a dated "Status after Dec 2" note at the top of `docs/research/judge-review.md` saying gaps 1 to 3 are
fixed in `main` (`731b76e`, `d3f749a`) and live only after the push. List, do not fix, any inconsistency in a file
you do not own.

### Read first
`docs/research/state-review.md` section (e), `docs/plans/demo-video.md` lines 1 to 10.

### Owned paths
`docs/demo/**`, `docs/research/judge-review.md`.

### Rules
- Never commit API keys. Load keys with `set -a; source .env; set +a` and never print them, never echo a URL that carries one.
- Never run git checkout, restore, mv, stash, reset or rebase.
- Commit only your owned paths with `git add <paths>`, never `-A` or `.`. Never push (the orchestrator pushes after its own gates).
- No dev server, watcher or emulator left running when you report.
- Heavy commands (tsc, full vitest, next build, repo-wide eslint) run under `lockf -k /tmp/orca-heavy.lock`.
- No em dashes, no nested ternaries, English only. Files outside Owned paths are read-only; if you need one, stop and report.

### Gates
Docs only; `grep -rn "docs/demo/" README.md docs | grep -v demo-video.md` printed in the report. Report pwd and branch.

### Report format
Under 250 words: commit hash, files changed, remaining pointers to `docs/demo/` in files you do not own (file:line).

### Model
haiku

---

## Lane 8: `readme-screens`

### Goal
On Dec 7, make the README a judge's first good impression. Take screenshots from production (not localhost) at
1280 and 375 for landing, three slides including graveyard and what-if, and the share card; save to
`docs/media/screens/readme-*.png`; embed 2 to 4 in the README. Remove every `TODO` marker. Add the Free-Helius-key
answer from `docs/WAITING-ON-CUBE.md` "Accounts" item 6 (if unanswered, keep the honest "not yet tested" line).
Link `pnpm compare:coverage` and the evidence table, and the percentile method doc. Every claim in the README must
match a baked production wallet (state-review (f)4). Fix `README.md` dodged wording per judge-review claims table if
still wrong.

### Read first
`README.md`, `docs/research/judge-review.md` claims table, `docs/research/state-review.md`, `docs/design/style.md`.

### Owned paths
`README.md`, `docs/media/screens/readme-*.png`.

### Rules
- Never commit API keys. Load keys with `set -a; source .env; set +a` and never print them, never echo a URL that carries one.
- Never run git checkout, restore, mv, stash, reset or rebase.
- Commit only your owned paths with `git add <paths>`, never `-A` or `.`. Never push (the orchestrator pushes after its own gates).
- No dev server, watcher or emulator left running when you report.
- Heavy commands (tsc, full vitest, next build, repo-wide eslint) run under `lockf -k /tmp/orca-heavy.lock`.
- No em dashes, no nested ternaries, English only. Files outside Owned paths are read-only; if you need one, stop and report.

### Gates
`grep -c TODO README.md` prints 0; every relative link in README resolves (`test -e` per path). Report pwd and branch.

### Report format
Under 250 words: commit hash, screenshots embedded, claims changed, what remains, exact next step.

### Model
sonnet

---

## Lane 9: `freeze-review`

### Goal
One adversarial judgment pass at the Dec 11 freeze, as both judges in `docs/research/judge-review.md`. Rescore both
cards against production, rerun `scripts/check-prod-honesty.sh`, audit every claim in README, landing and
`docs/plans/submission.md` against production data, and list what must change before recording. Advises only.

### Read first
`docs/research/judge-review.md`, `docs/research/state-review.md`, `README.md`, `docs/plans/submission.md`,
`docs/plans/demo-video.md`.

### Owned paths
`docs/research/freeze-review.md`.

### Rules
- Never commit API keys. Load keys with `set -a; source .env; set +a` and never print them, never echo a URL that carries one.
- Never run git checkout, restore, mv, stash, reset or rebase.
- Commit only your owned paths with `git add <paths>`, never `-A` or `.`. Never push (the orchestrator pushes after its own gates).
- No dev server, watcher or emulator left running when you report.
- Heavy commands (tsc, full vitest, next build, repo-wide eslint) run under `lockf -k /tmp/orca-heavy.lock`.
- No em dashes, no nested ternaries, English only. Files outside Owned paths are read-only; if you need one, stop and report.

### Gates
No code. Report the honesty script exit code with pwd and branch.

### Report format
Under 250 words: both scores, top five must-fix items with file:line, commit hash, exact next step.

### Model
opus

---

## Lane 10: `video-rehearsal`

### Goal
Dec 12: a full dry run of `docs/plans/demo-video.md` on production at 1920x1080 with ffmpeg screen capture, timed
against the script, under 3 minutes. Use only baked real wallets; never `?demo=1`, never synthetic data, never
`.env`, dashboards or terminals with keys on screen. Note every shot that runs long or shows a loading state, and
tune the script (final tune).

### Read first
`docs/plans/demo-video.md`, `docs/research/freeze-review.md`, `docs/research/prod-honesty.md`.

### Owned paths
`docs/plans/demo-video.md`, `docs/media/demo/rehearsal/**` (gitignored; do not commit video).

### Rules
- Never commit API keys. Load keys with `set -a; source .env; set +a` and never print them, never echo a URL that carries one.
- Never run git checkout, restore, mv, stash, reset or rebase.
- Commit only your owned paths with `git add <paths>`, never `-A` or `.`. Never push (the orchestrator pushes after its own gates).
- No dev server, watcher or emulator left running when you report.
- Heavy commands (tsc, full vitest, next build, repo-wide eslint) run under `lockf -k /tmp/orca-heavy.lock`.
- No em dashes, no nested ternaries, English only. Files outside Owned paths are read-only; if you need one, stop and report.

### Gates
`ffprobe` duration under 180 s printed in the report. Report pwd and branch.

### Report format
Under 250 words: duration, shot timings, script changes with commit hash, exact next step.

### Model
sonnet

---

## Lane 11: `video-record`

### Goal
Dec 13: record the final video from the tuned script, burned-in captions, under 3 minutes, export H.264 MP4 with
ffmpeg, and prepare the upload. Upload and the URL are cube's (`docs/WAITING-ON-CUBE.md` "Submission" item 3);
leave the file path and a checklist. Frame-check: pause on every number shown and confirm it matches the live
report JSON for that wallet.

### Read first
`docs/plans/demo-video.md`, `docs/plans/submission.md`.

### Owned paths
`docs/media/demo/final/**` (gitignored), `docs/plans/submission.md` (video section only).

### Rules
- Never commit API keys. Load keys with `set -a; source .env; set +a` and never print them, never echo a URL that carries one.
- Never run git checkout, restore, mv, stash, reset or rebase.
- Commit only your owned paths with `git add <paths>`, never `-A` or `.`. Never push (the orchestrator pushes after its own gates).
- No dev server, watcher or emulator left running when you report.
- Heavy commands (tsc, full vitest, next build, repo-wide eslint) run under `lockf -k /tmp/orca-heavy.lock`.
- No em dashes, no nested ternaries, English only. Files outside Owned paths are read-only; if you need one, stop and report.

### Gates
`ffprobe` duration under 180 s and resolution 1920x1080; a list of every on-screen number with its JSON source.
Report pwd and branch.

### Report format
Under 250 words: file path, duration, number check result, commit hash for the submission edit, exact next step.

### Model
sonnet

---

## Lane 12: `final-scan`

### Goal
Dec 14, on the commit that will be submitted: prove no key is in the tree or history and production is still
honest. Scan `git log -p --all` and the tree for CoinGecko keys (`CG-` prefix), Helius-style keys (36-char UUIDs,
`api-key=` and `api_key=` query strings, `helius-rpc.com/?api-key`), Upstash tokens and Vercel tokens, and for the
real values loaded from `.env` compared by hash without printing them. Include `docs/research/evidence/`,
`fixtures/**/*.meta.json` and `data/**`. Rerun `scripts/check-prod-honesty.sh` and `pnpm smoke:prod`.

### Read first
`docs/research/security-review.md`, `docs/DECISIONS.md` D-017 and D-022, `.gitignore`.

### Owned paths
`scripts/secret-scan.sh`, `docs/research/secret-scan-final.md`.

### Rules
- Never commit API keys. Load keys with `set -a; source .env; set +a` and never print them, never echo a URL that carries one.
- Never run git checkout, restore, mv, stash, reset or rebase.
- Commit only your owned paths with `git add <paths>`, never `-A` or `.`. Never push (the orchestrator pushes after its own gates).
- No dev server, watcher or emulator left running when you report.
- Heavy commands (tsc, full vitest, next build, repo-wide eslint) run under `lockf -k /tmp/orca-heavy.lock`.
- No em dashes, no nested ternaries, English only. Files outside Owned paths are read-only; if you need one, stop and report.

### Gates
Scan script exit 0, honesty script exit 0, smoke:prod pass; `pnpm typecheck` and `pnpm test` once each on the final
commit, separately, with pwd and branch.

### Report format
Under 250 words: commit scanned, hits (count and file, never the value), the three exit codes, commit hash, exact
next step (submit).

### Model
sonnet

## Lane 13: `whatif-hierarchy`

Added by the Opus orchestrator after `4bc1621` went live.

### Goal
The what-if slide has no single dominant figure. `components/slides/WhatIfSlide.tsx:80` sets the hero sentence at
28px, which is off the type scale in `docs/design/style.md` (display 96 or 128, headline 40, body 17, label 12, meta 13).
The punchline under it carries the same weight, and the FKey hero wraps to 3 lines at 375. The amount also shows
twice, in the hero sentence's meaning and again in the item row ("About $9,672 left behind").
Restore style.md's rule "a number is a headline: the figure is the largest thing on the page, the sentence explains it
below". With counterfactual items on the slide:
- the top item's amount (left behind or avoided) is the one display figure (`HeroNumber`, display size, tabular, with
  its unit);
- the sentence that explains it sits under it at a size on the scale;
- the item row stops repeating the amount, keeping only the token, the sell date and the multiple if the view has it;
- the compact SOL section stays as it is;
- the punchline sits at body size.
Optionally, one meta line names the other dodged or missed items ("Also: X, Y"), with no extra figures.
Without items, `DisplaySol` stays the display figure, unchanged.
Also report, without fixing, every font size in `components/slides/**` that is off the scale.

### Read first
`docs/design/style.md` (all of it), `docs/design/motion.md`, `docs/design/screens.md` (what-if entry),
`components/slides/WhatIfSlide.tsx`, `components/slides/HeroNumber.tsx`, `components/slides/SlideFrame.tsx`, and the
what-if part of `lib/slides/view-model.ts`.

### Owned paths
- `components/slides/WhatIfSlide.tsx` and `tests/components/slides/what-if-slide.test.tsx`;
- the what-if slide's view building in `lib/slides/view-model.ts`, only if the display figure needs a numeric field,
  with `tests/lib/slides/view-model.test.ts`;
- `docs/media/screens/what-if-*.png`.

### Rules
- Layout only. Do not change anything `selectDeck` reads, any punchline template or pool, or any rounding. The baked
  reports store rendered punchline text, and this lane must not force a re-bake. If the design needs one of those
  changes, stop and report.
- Method from style.md: write the layout spec in words first, build second, screenshot third. Then list 5 things in
  the screenshot that a default shadcn page also has, fix each, and repeat until the list is empty.
- Screenshots at 375x812 and 1280x800 with headless Chrome, for every baked example wallet that has counterfactual
  items. Use a dev server on port 3113 and kill it before reporting. No scroll at 375x812.
- Accent at most once per screen, never on text under 40px. No em dashes, no nested ternaries, English only.
- Never run git checkout, restore, mv, stash, reset or rebase. Commit only your owned paths with an explicit
  `git add <paths>`, never `-A`. Do not push. Lane trailer: `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`.
- Lane 6 (`bake-demo-wallets`) is rewriting `fixtures/report/**`, `lib/slides/demo.ts` and `app/page.tsx` at the same
  time. Read them, never write them. A screenshot may show an older or newer fixture; that is fine.

### Gates
Run under `lockf -k /tmp/orca-heavy.lock`: `pnpm typecheck`, then `pnpm test` (full), then `pnpm lint`, each with its
exit code, pwd and branch. Plus the per-file test counts before and after for every test file you touched.

### Report format
Under 350 words:
- the commit sha;
- the layout spec in words (5 lines at most);
- the shadcn-defaults list from each round and what you fixed;
- the screenshot paths;
- the off-scale font sizes found in `components/slides/**` (file:line, size, which scale step it should be);
- gate results and per-file counts.

### Model
sonnet.

## Lane 14: `deck-type-scale`

Added by the Opus orchestrator from lane 13's audit (`ab5cc37`).

### Goal
Every font size in the deck sits on the scale in `docs/design/style.md`: display 96 (128 when the figure is short),
headline 40, body 17, label 12, meta 13. Lane 13 found these off the scale:
- `components/slides/SlideFrame.tsx`, the punchline at `text-lg` (24px). Set it to body (`text-md`, 17px, extrabold)
  on every slide, as the what-if slide already does, then remove the `punchlineClassName` prop that lane 13 added.
- `components/slides/TradesSlide.tsx:7`, 48px. Use display if it is the screen's one figure, otherwise headline.
- `components/slides/HeroNumber.tsx:23`, fit-down steps of 84, 60 and 44px for long figures.
  - First, list which figures in the baked reports (`fixtures/report/*.json`) trigger each step at 375 and 1280.
  - The preferred fix is a compact money format before stepping down (for example `$1.2M`), then 96, then 40.
  - Never crop a figure and never wrap a figure onto two lines: a number the reader cannot read is worse than a smaller one.
  - If compact formatting would change a figure that a punchline also states, stop and report. Punchline text is baked.
- `components/slides/TokenChip.tsx:45`, 10px. Use label (12px).
- Legacy aliases that resolve to scale values but are not scale names:
  - `text-sm` (13px, meta) in `states.tsx:120,209` and `ShareActions.tsx:95`;
  - `text-xs` (12px, label) in `states.tsx:193,194`;
  - `text-xl` (40px, headline) in `states.tsx:170`.
  Rename them to the scale tokens. Keep the aliases in `app/globals.css` only if other code still uses them; list it.
Two what-if copy fixes from the lane 13 screenshots, layout only:
- The compact SOL section's "SOL/USD daily prices from CoinGecko" repeats the slide's source line. Keep one.
- "Also: Art" in the item row reads oddly when the symbol is a word. Make it plainly a list of tokens, for example
  "Also sold: ART, X".

### Read first
`docs/design/style.md`, `docs/design/motion.md`, `components/slides/**`, `app/globals.css` (type tokens), and
`docs/media/screens/what-if-FKey-375.png`.

### Owned paths
`components/slides/**`, `components/share/ShareActions.tsx`, `tests/components/slides/**`, `tests/components/share/**`,
`docs/media/screens/*.png` for screens you re-shoot. `app/globals.css` only to drop an alias nothing uses.

### Rules
- Layout and type only. Do not change `lib/content/**`, `lib/slides/view-model.ts` punchline selection, templates or
  rounding. Baked punchline text must stay valid without a re-bake.
- Use style.md's method: spec in words, build, screenshot, then list 5 things a default shadcn page also has, and fix
  each until the list is empty.
- Screenshots: every slide for the lead example wallet (mihao, from `lib/slides/demo.ts`) at 375x812 and 1280x800.
  Nothing scrolls at 375x812 and every row stays on one line at 375. Use a dev server on port 3114 and kill it
  before reporting.
- Never run git checkout, restore, mv, stash, reset or rebase. Commit only owned paths, with an explicit
  `git add <paths>`. Do not push. Use the lane trailer.

### Gates
Under `lockf -k /tmp/orca-heavy.lock`: `pnpm typecheck`, full `pnpm test` and `pnpm lint`, each with its exit code, pwd
and branch. Report per-file test counts before and after for every test file you touched.

### Report format
Under 350 words:
- the commit sha;
- each off-scale size, old to new;
- the HeroNumber findings (which figures, which steps);
- screenshot paths;
- the shadcn-defaults rounds;
- the gates.

### Model
sonnet.

## Lane 15: `sol-punchline-rerender`

Added by the Opus orchestrator after lane 6 (`bc7758e`) reported the FKey mismatch.

### Goal
1. The `{vsSol}` punchline field shows the same string as the slide's Difference row.
   - Today `lib/content/select.ts` formats `vsSol` as `"money"`, which `formatMoney` prints in whole dollars. The slide
     uses `roundSolFigures` (`lib/content/sol-figures.ts`), which switches to cents when any of the three figures is
     under $10.
   - Result on FKey: the punchline says "$238" and the row says "$237.66". `tests/lib/report/demo-fixtures.test.ts`
     pins this with `it.fails`.
   - Make the punchline follow the same precision rule, from the same source. Add tests for both the cents and the
     whole-dollar cases.
2. Add `pnpm demo:rerender`, an offline script that re-renders the punchlines stored in `fixtures/report/<address>.json`.
   - It reads each wallet's stored report data and calls the same selection path the bake uses (`selectDeck`, copied
     into the report at `lib/report/pipeline.ts`, near line 554).
   - It writes back only the punchlines.
   - It makes zero provider calls. Prove it with a test where any fetch throws.
   - Running it twice changes nothing (idempotent). Report whether selection is deterministic. If it is not, stop
     and report before writing fixtures.
   - Why: copy, template and rounding changes now need a full bake to reach the example wallets (KB note "baked report
     fixtures freeze punchline text"). This makes that a zero-call step.
3. Run it on the three baked wallets: mihao, FKey and 28K.
   - Remove the `it.fails` marker, so check 3 passes for every wallet.
   - Confirm each wallet still has exactly one percentile line, with no `{` or `}`.
   - Quote the before and after of every punchline that changed.

### Owned paths
- `lib/content/select.ts` (the `vsSol` field kind and its formatting only), `lib/content/sol-figures.ts`;
- the `sol-story` and `pnl` metric fields in `lib/slides/view-model.ts` that feed `vsSol`;
- `scripts/rerender-punchlines.ts` (new) and one `demo:rerender` line in `package.json`;
- `fixtures/report/**` (punchlines only);
- `tests/lib/content/**`, `tests/lib/report/demo-fixtures.test.ts` and `tests/scripts/rerender-punchlines.test.ts`.

### Rules
- Lane 14 (`deck-type-scale`) is editing `components/slides/**`, `components/share/ShareActions.tsx` and
  `tests/components/**` at the same time. Read them, never write them.
- No provider calls in this lane, and no API keys needed. Never read or print `.env`.
- Never run git checkout, restore, mv, stash, reset or rebase. Commit only owned paths with an explicit
  `git add <paths>`. Do not push. Use the lane trailer.

### Gates
Under `lockf -k /tmp/orca-heavy.lock`: `pnpm typecheck`, full `pnpm test` and `pnpm lint`, each with its exit code, pwd
and branch. Per-file test counts before and after for touched test files. The `jq` gate from lane 6: zero
placeholder-and-not-hidden sections.

### Report format
Under 300 words:
- the commit sha;
- how `vsSol` is formatted now;
- the re-render command and its idempotence result;
- every punchline that changed, before and after;
- the gates.

### Model
sonnet.

## Shared rules block for lanes 16 to 19 (paste verbatim)
Never commit API keys; load keys with `set -a; source .env; set +a` and never print, log or write them; never
`cat .env`; never run `git checkout/restore/mv/stash/reset/rebase`; commit only owned paths with
`git add <paths>`, never `-A`; never push; partial work commits as `wip(<lane>):` with what remains in the body;
heavy commands (typecheck, full vitest, next build) under `lockf -k /tmp/orca-heavy.lock <cmd>` and in the
background with output to a file; kill any dev server you start; English only; no em dashes in docs. Lane commit
trailer: `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`. A local dev server must start with
`DEMO_WALLETS=5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ,FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND,28K7hJPL1KQx1ioTa2tUwA5Kzie9C5dCkFTDTuMYRV8K`,
otherwise `/w/<address>` starts a live job that spends credits. Full-suite failures in files another running lane
owns are not yours: list them, do not fix them.

## Lane 16: `deck-copy-polish`

Added by the Opus orchestrator after reviewing lane 14 (`1cec598`) on its mihao screenshots.

### Goal
1. **The what-if SOL rows must add up on screen.** mihao shows "Your result +$5.2K", "Held SOL -$3.7K",
   "Difference +$9K": a reader adds 5.2 and 3.7 and gets 8.9. This was an explicit requirement of `whatif-polish`
   (the hero difference and the two rows must add up on screen). Pick one rule in `lib/content/sol-figures.ts` so the
   three shown strings always add up exactly (for example: when compact rounding breaks the sum, show all three at the
   next precision, such as $5,249 / -$3,711 / +$8,960). Never change a number's meaning, only its precision. The
   `{vsSol}` punchline and the share card must keep showing the same string as the Difference row (lane 15's
   invariant). Add a property-style test over the three baked wallets plus edge cases (exact tie, cents, sign flip).
2. **One source sentence on what-if.** The slide's source line reads "... CoinGecko daily prices. SOL/USD daily prices
   from CoinGecko." (`SOL_PROVENANCE_LINE` in `lib/slides/copy.ts:101` appended to the slide's own line). Say it once,
   for example "Token and SOL/USD daily prices from CoinGecko." Provenance stays complete: which endpoint family,
   which window.
3. **No punchline may contradict its slide.** FKey and 28K show "No 'if only I had waited' moments for you. Either you
   held, or your timing was clean." on the what-if slide, while the same slide shows holding SOL would have earned
   more (FKey: -$237.66). Fix the selection rule (and the template in `docs/content/punchlines.md` if needed, then
   `scripts/gen-punchlines.ts`) so the no-miss line never sits beside a losing SOL comparison. Then run
   `pnpm demo:rerender` and quote every punchline that changed, before and after.
4. **The rest of the app on the type scale.** Lane 14 covered `components/slides/**`. Remaining off-scale sizes:
   `components/slides/CardSlide.tsx:18` `text-[32px]`, `components/slides/IntroSlide.tsx:20` `text-[40px]` (use
   `text-headline`), `components/landing/Landing.tsx:26` `text-[128px]` (allowed for a short display word; use a
   token or leave it with a comment citing style.md). Move `components/Attribution.tsx`,
   `components/wallet/ConnectChip.tsx` and `app/dev/states/page.tsx` off the alias classes (`text-xs/sm/lg/xl/hero`)
   onto the named tokens, then delete the aliases from `app/globals.css`. `components/slides/states.tsx:209`
   `Notice` is a boxed, filled note (full border, `bg-surface`): style.md allows only horizontal 1px rules and no
   boxes; make it a meta line under a hairline rule.

### Owned paths
`components/**`, `app/**/*.tsx`, `app/globals.css`, `lib/slides/copy.ts`, `lib/slides/view-model.ts` (what-if and SOL
fields only), `lib/content/**`, `docs/content/punchlines.md`, `fixtures/report/**` (punchlines only, through
`pnpm demo:rerender`), `tests/components/**`, `tests/lib/slides/**`, `tests/lib/content/**`,
`tests/lib/report/demo-fixtures.test.ts`, `docs/media/screens/*.png`.

### Rules
The shared rules block above. No provider calls (no keys needed). Lane 18 owns `lib/clients/**`, `lib/report/**`
(fixtures excluded) and `docs/research/why-both.md`, `docs/research/cost-model.md`; lane 17 owns
`docs/design/ux-flows.md` and the `## Next` section of `docs/STATUS.md`. Read them, never write them. Dev server on
port 3116.

### Gates
`pnpm typecheck`, full `pnpm test`, `pnpm lint`, each with exit code, pwd and branch; per-file test counts before and
after for touched test files. Screenshot loop at 375x812 and 1280x800 (CDP device emulation, deviceScaleFactor 2) for
the what-if slide of mihao and FKey and for every screen whose classes changed; overwrite the existing
`docs/media/screens/` files of the same name. Then list five things a default shadcn page also has on those
screenshots, fix each, and report the final list.

### Report format
Under 350 words: commit sha; the add-up rule and the three wallets' rows before and after; the new source sentence;
every changed punchline before and after; class changes; screenshots written; gates; anything seen outside scope.

### Model
sonnet.

## Lane 17: `ux-flows-leftovers`

### Goal
1. `docs/design/ux-flows.md` matches the code, with code strings copied verbatim: "Connect a wallet" is not a code
   label (1.2, 3.1); the 1.2 footer copy differs from `components/landing/Landing.tsx`; the 1.2 "Paste" button does
   not exist; the 3.3 bodies for BUDGET_EXHAUSTED, WALLET_TOO_LARGE and JOBS_UNAVAILABLE differ from
   `lib/slides/copy.ts`; 3.3 asks for an `offline` case that already exists; remove the loading icons in 1.3, 6 and 7
   (style.md bans loaders that do not reflect a real step and icons); the R2 risk paragraph describes the old retry
   (read `components/slides/ReportRunner.tsx` and `lib/slides/report-client.ts` for the current one). Also update any
   example wallet mention to mihao (`lib/slides/demo.ts` `EXAMPLE_WALLET_ADDRESS`).
2. Rewrite the `## Next` section of `docs/STATUS.md` (that section only). It is stale: it lists `live-smoke`,
   `style-tokens` and `security-fixes` as pending. Check each item against `git log --oneline -120`,
   `docs/plans/2026-12-02-finish-map.md` and `docs/plans/next-lanes.md`; drop what is done (cite the commit), keep what
   is open, ordered by date (lane 8 readme-screens Dec 7, sampler artifact Dec 8, cNFT go/no-go Dec 10, freeze review
   Dec 11, video Dec 12 to 13, final scan and submit Dec 14). Every kept item names its lane or doc.

### Owned paths
`docs/design/ux-flows.md`; the `## Next` section of `docs/STATUS.md` (nothing else in that file).

### Rules
The shared rules block above. Docs only: no code, no tests, no dev server. If code and doc disagree, the code wins
unless `docs/VISION.md` says otherwise; list any such case in the report instead of editing code.

### Gates
`git diff --stat` shows only the two owned files. Quote every code string you copied with its `file:line`.

### Report format
Under 250 words: commit sha; each ux-flows fix with its source `file:line`; the new Next list; items you could not
confirm.

### Model
sonnet (judgment on what is done; haiku guessed wrong on this repo before).

## Lane 18: `why-both-per-stage`

### Goal
Turn the "47% to 91%" estimate in `docs/research/why-both.md` into one measured number.
1. The budget-counting fetch wrapper (`lib/clients/fetch-with-budget.ts`) records calls per pipeline stage and per
   endpoint family (for example `onchain/networks/solana/tokens/{mint}/ohlcv`, `coins/solana/market_chart/range`,
   Helius `getTransactionsForAddress`, Helius parsed-events). The pipeline sets the stage label; the report
   meta (`calls`) gains a `byStage` breakdown. Tests first: a fake fetch, two stages, exact counts.
2. Measure on a cold cache, with no fixture writes: run the bake path (or `pnpm smoke` with `SMOKE_LIVE=1`) for FKey
   and 28K with the cache pointed at an empty directory under the session scratchpad, output to the scratchpad.
   Spend cap for the whole lane: 120 CoinGecko calls and 60 Helius calls. Record the split.
3. Write the measured rows into `docs/research/why-both.md` (the "Calls per stage" table and the estimate paragraph
   near line 100) and `docs/research/cost-model.md` section 4. Replace the range with the measured share of calls
   the missing endpoint would remove, showing the arithmetic. Every number names its run, date and command.

### Owned paths
`lib/clients/**`, `lib/report/**` (never `fixtures/`), `scripts/demo-bake.ts` and any smoke script it needs (no output
under `fixtures/`), `tests/lib/clients/**`, `tests/lib/report/**` except `tests/lib/report/demo-fixtures.test.ts`,
`docs/research/why-both.md`, `docs/research/cost-model.md`.

### Rules
The shared rules block above. Never write `fixtures/report/**` (lane 16 owns the punchlines there). Never print a
Helius RPC URL (the key is a query param): save response bodies only, never command lines, never `curl -v`. Stop at
the spend cap and report what you have.

### Gates
`pnpm typecheck`, full `pnpm test`, `pnpm lint`, each with exit code, pwd and branch; per-file test counts before and
after; the calls spent per provider.

### Report format
Under 300 words: commit sha; the per-stage table for both wallets; the measured share that replaces the range; calls
spent; gates.

### Model
sonnet.

## Lane 19: `style-exit-gate`

Added by the Opus orchestrator on Dec 2 (D-034). Lane 16 changed sizes and copy and did not run the last step of cube's
front-end method on its screenshots.

### Goal
1. **The exit loop.** For the landing, each of the 7 slides, the share page and the error and loading states, at
   375x812 and 1280x800: list five things in the screenshot a default shadcn page also has, fix each, shoot again, and
   repeat until the list is empty. Use the three baked wallets (mihao leads). Write the rounds, with what was found and
   fixed and what is left on purpose with its style.md line, in `docs/design/exit-gate.md`.
2. **The logo plate.** style.md (Banned, last item) puts the lockup on a small paper plate on inverted slides. Today it
   sits bare on ink on the card slide and on an ink plate on the paper what-if slide. Find the component, make both
   match the rule with an official file from `public/brand/` or the kit listed in
   `docs/research/coingecko-brand-kit.md`. Never recolor or edit a logo. If the brand kit and style.md disagree, the
   brand kit wins: say so, do what the kit says and quote both lines in the report.

### Owned paths
`components/**`, `app/**/*.tsx`, `app/globals.css`, `public/brand/**` (adding official files only), `tests/components/**`,
`docs/design/exit-gate.md`, `docs/media/screens/*.png` except `readme-*.png`.

### Rules
The shared rules block above. No provider calls. Copy, numbers, `lib/**`, fixtures and `docs/design/style.md` are
read-only: report a problem there, do not fix it. Every visual change keeps the existing tests green and adds one where
a rule can be tested. The share card image (`lib/card/**`) is read-only too.

### Gates
`pnpm typecheck` and `pnpm test` separately, eslint on changed files, with pwd and branch; screenshots re-shot for every
screen that changed and looked at, not just written.

### Report format
Under 300 words: commit hash, rounds run, what changed per screen, what is left on purpose, the plate decision with the
two quoted lines, gates, anything seen outside scope.

### Model
sonnet
