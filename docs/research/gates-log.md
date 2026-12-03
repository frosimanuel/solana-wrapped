# Gates log

## 2026-12-02, HEAD c77c46d (lane gates-head)

Gates ran on an export of HEAD (`git archive HEAD`), not on the working tree, with the main checkout's `node_modules` symlinked in.
Export dir: `/private/tmp/claude-501/-Users-cube-casa-solana-wrapped/53d10ebd-0f95-4564-9be3-96468b6b997f/scratchpad/gates-head` (deleted afterwards).
Source branch: `main`, 4 commits ahead of `origin/main` (d66b5c9). Each heavy command ran under `lockf -k /tmp/orca-heavy.lock`; the lock was free (waits under 1 s).

| Gate | Command | Exit | Result |
|---|---|---:|---|
| typecheck | `tsc --noEmit -p tsconfig.json` | 0 | 0 errors |
| tests | `vitest run --reporter=json` | 1 | 101 files, 921 tests: 918 passed, 3 failed, 0 skipped, 0 todo |
| lint | `eslint .` | 1 | 1 error, 0 warnings |
| build | `next build` | 1 | refused: Turbopack cannot find `next/package.json` through the symlinked `node_modules` (environment, not code) |

Build fallback: Vercel for c77c46d does not exist (not pushed). The last pushed commit d66b5c9 reports GitHub combined status `success` (Ready). So the build of HEAD is **unverified**.

### Red items
- `tests/app/pages/pages.test.tsx`: "share page renders the card image, a word to open the full report, ..." cannot find a link named `/open the full report/i`; "share page renders the not-found message and still offers the link" cannot find the text "We could not find that card.". Likely the share-page commit f2e74fe changed the copy and these tests were not updated.
- `tests/components/slides/report-runner.test.tsx`: "ReportRunner shows the rate-limit hint and resumes the same job on retry" cannot find a button named "Retry in 30 seconds".
- Lint: `components/slides/states.tsx:91:5` `react-hooks/set-state-in-effect` (setState called synchronously in an effect; the `setLeft` countdown).

### Per-suite diff against `docs/research/test-audit.md` (640 tests, 73 files at 252211c)
Now 921 tests, 101 files. Suites that lost tests:
- `tests/lib/slides/copy-doc.test.ts`: 13 -> 8 (-5)
- `tests/components/slides/states.test.tsx`: 22 -> 21 (-1)
- `tests/components/wallet/ConnectButton.wired.test.tsx` (2 tests) no longer exists; `connect-chip.test.tsx` and `connect-flow.test.tsx` (6) are in the tree, so this looks like a rename or replacement, not confirmed.

Skipped or todo: none. Suites that grew: routes (23 -> 27), card/model (18 -> 32), view-model (20 -> 33), sample-wallets (3 -> 7), job (21 -> 26), report-client (24 -> 26), and 5 others by 1 to 3. 25 new test files were added (hardening 29, a11y-static 16, compare-coverage 11, metadata 11, count-up 11, contrast 11, and others).

Next step: fix the three failing tests and the lint error, then rerun. Build must be re-checked on Vercel after the push.

## 2026-12-02, commit `f4880ee` (orchestrator, export of HEAD)

Run in `scratchpad/head-check` (a `git archive HEAD` export with `node_modules` symlinked), binaries called directly.

| Gate | Command | Exit | Result |
|---|---|---|---|
| typecheck | `tsc --noEmit -p tsconfig.json` | 0 | 0 errors |
| tests | `vitest run` | 0 | 101 files, 921 tests: 919 passed, 2 expected failures (`it.fails` in `tests/lib/design/contrast.test.ts`, since `12763d6`) |
| lint | `eslint .` | 0 | 0 problems |
| build | Vercel production build | Ready | deployment for `f4880ee` |

The three reds on `c77c46d` are closed: `pages.test` x2 by `3749f4f`, `report-runner` by `11e8053` (label "Retry in {N}s"
per ux-flows 3.3). The lint error at `components/slides/states.tsx:91` is closed by `f4880ee`. Suites that shrank since
the wave-5 baseline: copy-doc (12 to 7 slides, D-023) and states (fallback banner removed with `fallbackMode`, D-023),
both legitimate. `tests/components/wallet/ConnectButton.wired.test.tsx` was deleted inside docs commit `de106d8`; its
two cases were navigate on connect and no navigation while disconnected. `tests/components/wallet/connect-flow.test.tsx`
covers the first (exactly one push after connect, none on remount). Nothing asserted the second on `f4880ee`
(`ConnectButton.test.tsx` has no router assertion); the `connect-guard` lane restores it.

## 2026-12-02, commit `06ccbfa` (orchestrator, export of HEAD)
`git archive 06ccbfa` into the scratchpad, `node_modules` linked, each gate under `lockf -k /tmp/orca-heavy.lock`.

| Gate | Command | Exit | Result |
|---|---|---|---|
| typecheck | `tsc --noEmit -p tsconfig.json` | 0 | 0 errors |
| tests | `vitest run` | 0 | 102 files, 966 tests: 964 passed, 2 expected failures (`tests/lib/design/contrast.test.ts`), 0 skipped |
| lint | `eslint .` | 0 | clean |
| deploy | Vercel status for `06ccbfa` | success | Ready |
| production | `scripts/check-prod-honesty.sh` | 0 | 0 failed checks; note: the share gone page answers HTTP 200 |

Against `f4880ee`: one more file (`tests/components/slides/slide-helpers.test.ts`, from `ea13af6`) and 45 more tests
(connect-guard, landing-parts, deck-states, scout-widen, deck-slides). No suite was removed in this range.

## 2026-12-02, commit `f7fcf33` (orchestrator, export of HEAD)
`git archive f7fcf33` into the scratchpad, `node_modules` linked, each gate under `lockf -k /tmp/orca-heavy.lock`.

| Gate | Command | Exit | Result |
|---|---|---|---|
| typecheck | `tsc --noEmit -p tsconfig.json` | 0 | 0 errors |
| tests | `vitest run` | 0 | 104 files, 981 tests: 978 passed, 3 expected failures (2 in `tests/lib/design/contrast.test.ts`, 1 in `tests/lib/report/pricing/missed-audit.test.ts`), 0 skipped |
| lint | `eslint .` | 0 | clean |
| deploy | Vercel status for `f7fcf33` | success | Ready |
| production | `scripts/check-prod-honesty.sh` | 0 | 0 failed checks, share gone status HTTP 404 |

Against `06ccbfa`: two more files (`tests/components/slides/deck-shell-fix.test.tsx`,
`tests/lib/report/pricing/missed-audit.test.ts`) and 15 more tests. Per-file counts on the modified files, before to
after: `pages.test.tsx` 6 to 7, `deck.test.tsx` 3 to 7, `states.test.tsx` 18 to 18, `ConnectButton.test.tsx` 6 to 7,
`view-model.test.ts` 33 to 36. No suite was removed and no file lost tests.

## 2026-12-02, commit `e3dd9fd` (orchestrator, export of HEAD)
`git archive e3dd9fd` into the scratchpad, `node_modules` linked, gates under `lockf -k /tmp/orca-heavy.lock`.

| Gate | Command | Exit | Result |
|---|---|---|---|
| typecheck | `tsc --noEmit -p tsconfig.json` | 0 | 0 errors |
| tests | `vitest run` | 0 | 105 files, 985 tests: 983 passed, 2 expected failures (`tests/lib/design/contrast.test.ts`), 0 skipped |
| lint | `eslint .` | 0 | clean |
| deploy | Vercel status for `e3dd9fd` | success | Ready |
| production | `scripts/check-prod-honesty.sh` | 0 | 0 failed checks |

Against `f7fcf33`: one more file (`tests/lib/report/stages/pipeline-choose-mints.test.ts`, 0 to 4) and 4 more tests.
`tests/lib/report/pricing/missed-audit.test.ts` stays at 1 test, flipped from `it.fails` to `it` (expected failures
3 to 2). No other test file changed; no suite lost tests. Targeted re-run in the main checkout: those two files,
5 passed.

## 2026-12-02, commit `6cfa5ac` (orchestrator, export of HEAD)
Same method as above.

| Gate | Command | Exit | Result |
|---|---|---|---|
| typecheck | `tsc --noEmit -p tsconfig.json` | 0 | 0 errors |
| tests | `vitest run` | 0 | 106 files, 1002 tests: 1000 passed, 2 expected failures (`tests/lib/design/contrast.test.ts`), 0 skipped |
| lint | `eslint .` | 0 | clean |
| deploy | Vercel status for `6cfa5ac` | success | Ready |
| production | `scripts/check-prod-honesty.sh` | 0 | 0 failed checks; percentile FKey shows no visible placeholder |

Against `e3dd9fd`: per-file counts on the modified test files, before to after: `deck` 7 to 7, `report-runner` 10 to 11,
`card/model` 32 to 33, `demo-percentile` 5 to 6, `fkey-job` 5 to 6, `percentile` 12 to 12, `swap` 0 to 8 (new),
`view-model` 36 to 40. No file lost tests. The placeholder guards still run, now on injected placeholder payloads.

## 2026-12-02, commit `bcee634` (orchestrator, export of HEAD)
Same method as above.

| Gate | Command | Exit | Result |
|---|---|---|---|
| typecheck | `tsc --noEmit -p tsconfig.json` | 0 | 0 errors |
| tests | `vitest run` | 0 | 107 files, 1019 tests: 1017 passed, 2 expected failures (`tests/lib/design/contrast.test.ts`), 0 skipped |
| lint | `eslint .` | 0 | clean |
| deploy | Vercel status for `bcee634` | success | Ready |
| production | `scripts/check-prod-honesty.sh` | 0 | 13 PASS, 0 failed checks |

Against `6cfa5ac`: per-file counts, before to after: `hero-number` 7 to 8, `what-if-slide` 0 to 2 (new),
`view-model` 40 to 43, `scout-wallets` 13 to 24. No file lost tests.

## 2026-12-02, commit `4bc1621` (orchestrator, export of HEAD)
Same method as above.

| Gate | Command | Exit | Result |
|---|---|---|---|
| typecheck | `tsc --noEmit -p tsconfig.json` | 0 | 0 errors |
| tests | `vitest run` | 0 | 109 files, 1086 tests: 1084 passed, 2 expected failures (`tests/lib/design/contrast.test.ts`), 0 skipped |
| lint | `eslint .` | 0 | clean |
| deploy | Vercel status for `4bc1621` | success | Ready |
| production | `scripts/check-prod-honesty.sh` | 0 | 13 PASS, 0 failed checks |

Against `bcee634`: per-file counts, before to after: `deck` 7 to 7, `what-if-slide` 2 to 3, `parse-punchlines` 6 to 6,
`percentile-gaps` 0 to 6 (new), `sol-figures` 0 to 5 (new). No file lost tests. The test total grows by 67 (61 + 5 + 1):
`percentile-gaps` generates one test per rank band and previous tone in `for` loops, so its 6 call sites run 61 tests.

## 2026-12-02, commit `2a7533b` (orchestrator, export of HEAD)
Same method as above.

| Gate | Command | Exit | Result |
|---|---|---|---|
| typecheck | `tsc --noEmit -p tsconfig.json` | 0 | 0 errors |
| tests | `vitest run` | 0 | 110 files, 1103 tests: 1100 passed, 3 expected failures (2 contrast, 1 FKey SOL rounding pin), 0 skipped |
| lint | `eslint .` | 0 | clean |
| deploy | Vercel status for `2a7533b` | success | Ready |
| production | `scripts/check-prod-honesty.sh` | 0 | 14 PASS (mihao added), 0 failed checks |

Against `4bc1621`: per-file call sites, before to after: `what-if-slide` 3 to 5, `demo-fixtures` 0 to 6 (new; 15 tests
from loops), `view-model` 43 to 43 (three FKey assertions moved with the re-bake's fresher prices: SOL gap $238.29 to
$237.66). No file lost tests. `DEMO_WALLETS` on Vercel Production was overridden with mihao, FKey and 28K before the
push; honesty check 2 proves it (the mihao start returns the deterministic demo jobId).

## 2026-12-02, commit `1cec598` (orchestrator, export of HEAD)
Same method as above. Combined commit: lane 15 (`daa851b`), the docs commit `0d0ded7` and lane 14 (`1cec598`).

| Gate | Command | Exit | Result |
|---|---|---|---|
| typecheck | `tsc --noEmit -p tsconfig.json` | 0 | 0 errors |
| tests | `vitest run` | 0 | 112 files, 1118 tests: 1116 passed, 2 expected failures (contrast), 0 skipped |
| lint | `eslint .` | 0 | clean |
| deploy | Vercel status for `1cec598` | success | Ready |
| production | `scripts/check-prod-honesty.sh` | 0 | 14 PASS, 0 failed checks |

Against `2a7533b`: per-file call sites, before to after: `hero-number` 8 to 10, `token-chip` 5 to 6, `trades-slide` 0 to
1 (new), `what-if-slide` 5 to 8, `sol-figures` 5 to 7, `demo-fixtures` 6 to 7, `rerender-punchlines` 0 to 4 (new),
`deck` 7 to 7 (one assertion changed). No file lost tests. Expected failures drop from 3 to 2: the FKey SOL rounding pin in
`demo-fixtures` became a plain passing test once `{vsSol}` followed the row precision.

## 2026-12-02, commits `f04473b` and `7d2fc15` (orchestrator, export of HEAD)
Same method as above, two pushes. `f04473b` = lane 18 (`081a0b8`, `9c4d037`) plus the orchestrator's measurement record.
`7d2fc15` = lane 16 on top.

| Gate | Command | `f04473b` | `7d2fc15` |
|---|---|---|---|
| typecheck | `tsc --noEmit -p tsconfig.json` | exit 0, 0 errors | exit 0, 0 errors |
| tests | `vitest run` | exit 0, 112 files, 1125 tests: 1123 passed, 2 expected failures | exit 0, 113 files, 1147 tests: 1145 passed, 2 expected failures |
| lint | `eslint .` | exit 0 | exit 0 |
| deploy | Vercel status | success | success |
| production | `scripts/check-prod-honesty.sh` / `pnpm smoke:prod` | 14 PASS / 10/10 | 14 PASS / 10/10 |

Per-file call sites, `1cec598` to `f04473b`: `clients` 7 to 9, `fetch-with-budget` 10 to 13, `diagnostics` 9 to 11,
`demo-bake` 6 to 6 (one assertion changed). `f04473b` to `7d2fc15`: `share-actions` 6 to 7, `states` 18 to 19,
`select` 19 to 21, `sol-figures` 7 to 12 (7 to 23 at runtime through `it.each`), `type-scale` 0 to 2 (new),
`what-if-slide` 8 to 8. No file lost tests; expected failures stay at 2. Lane 18 reported 113 files and 1145 passed for
its own commit because the shared tree held lane 16's uncommitted tests; the export count above is the one that counts.

## 2026-12-02, commit `97d75f3` (orchestrator, export of HEAD)
Pushed together: `00378f9` (lane 12), `57cfa98` (lane 20), `577cbd5`, `688271e` (lane 21), `f7bddf3` (lane 9), `97d75f3`
(lane 19). Gates on a `git archive` export of `97d75f3`, main checkout's `node_modules`.

| Gate | Command | Result |
|---|---|---|
| typecheck | `tsc --noEmit -p tsconfig.json` | exit 0 |
| tests | `vitest run` | exit 0, 117 files, 1169 tests: 1167 passed, 2 expected failures |
| lint | `eslint .` | exit 0 |
| deploy | Vercel status for `97d75f3` | success |
| production | `scripts/check-prod-honesty.sh` / `pnpm smoke:prod` | exit 0, 14 PASS / exit 0, 10/10 |

Per-file call sites under `tests/`, `7d2fc15` to `97d75f3`: 923 to 945 (+22, matching the 1147 to 1169 run counts):
`missing-key` 0 to 8, `landing-og` 0 to 5, `baked-wallets` 0 to 4, `coingecko-mark` 0 to 2 (all new), `report-runner`
11 to 12, `story-shell` 7 to 8, `report-client` 14 to 15. No file lost tests. The light lockup's sha256 on disk
(`73dc208d...3a531a2`) matches the brand kit record in `coingecko-brand-kit.md`.

## 2026-12-02, commit `83ec36b` (orchestrator, export of HEAD)
Pushed together, 20 commits after `97d75f3`: lanes 22, 23 (with the fold follow-up), 24, 25, and the text phases of lanes
8 and 10. Gates on a `git archive` export of `83ec36b`, main checkout's `node_modules`. The gstack `/verify` runner did not
run: it needs cube's `gstack-checks trust` (`docs/WAITING-ON-CUBE.md`, Tooling); the same commands ran directly.

| Gate | Command | Result |
|---|---|---|
| typecheck | `tsc --noEmit -p tsconfig.json` | exit 0 |
| tests | `vitest run` | exit 0, 119 files, 1209 tests: 1207 passed, 2 expected failures |
| lint | `eslint .` | exit 0 |
| secrets | `scripts/secret-scan.sh` | exit 0, clean (513 tree files, 183 commits, 227 build files, 20 production resources) |
| deploy | Vercel status for `83ec36b` | success |
| production | `scripts/check-prod-honesty.sh` / `pnpm smoke:prod` | exit 0, 17 PASS / exit 0, 10/10 |

Per-file call sites under `tests/`, `97d75f3` to `83ec36b`: 945 in 107 files to 983 in 109 files. No file lost tests.

## 2026-12-02, commits `8f54bc2` and `51f0d91` (orchestrator, export of HEAD)
Pushed together, 7 commits after `83ec36b`: README screenshots (`586d680`, `a8e854c`), video rehearsal (`7cb43d3`), the
share answer scrolling into view (`4c5e213`), submission figures (`8f54bc2`) and the shot 8 note (`51f0d91`, docs only,
not re-gated beyond the deploy checks). `/verify` was invoked again before the code commit and refused again
(CHECKS_CONSENT_REQUIRED); its typecheck and lint commands ran directly, its `next build` ran only on Vercel.

| Gate | Command | Result |
|---|---|---|
| typecheck | `tsc --noEmit -p tsconfig.json` at `8f54bc2` | exit 0 |
| tests | `vitest run` at `8f54bc2` | exit 0, 119 files, 1212 tests: 1210 passed, 2 expected failures |
| lint | `eslint .` at `8f54bc2` | exit 0 |
| layout | CDP 375x812, local `next dev`, mihao slide 6, Share pressed | status 717-735 (copied) and 665-735 (link field), slide body ends at 751; both screenshots viewed |
| deploy | Vercel status for `51f0d91` | success |
| production | `scripts/check-prod-honesty.sh` / `pnpm smoke:prod` | exit 0, 17 PASS / exit 0, 10/10 |
| secrets | `scripts/secret-scan.sh` at `51f0d91` | exit 0, clean (520 tree files, 190 commits, 20 production resources; build scope skipped, no local build) |

Per-file call sites under `tests/`, `83ec36b` to `8f54bc2`: 983 to 986 in 109 files (`share-actions` 7 to 10). No file lost tests.

## 2026-12-03, commit `9394a37` (orchestrator, export of `99c7270`)
Pushed 5 commits after `51f0d91`: lane 28's first pass (`99c7270`), lane 30's end row and bare lockup (`f771e0b`), and
docs (`941b4ac`, `9394a37`). The code at `9394a37` equals `99c7270`. `/verify` still refuses (CHECKS_CONSENT_REQUIRED);
its commands ran directly.

| Gate | Command | Result |
|---|---|---|
| typecheck | `tsc --noEmit -p tsconfig.json` at `99c7270` | exit 0 |
| tests | `vitest run` at `99c7270` | exit 0, 119 files, 1221 tests: 1219 passed, 2 expected failures |
| lint | `eslint .` at `99c7270` | exit 0, 1 warning (unused `_options`, `tests/components/slides/share-actions.test.tsx:76`) |
| RED | post-fix tests on the `6de2e71` components | exit 1: the 7 new tests fail on assertions, 12 pass |
| deploy | Vercel status for `9394a37` | success |
| production | `scripts/check-prod-honesty.sh` / `pnpm smoke:prod` | exit 0, 17 PASS / exit 0, 10/10 |
| production | lockup sha256, end-row strings in client chunks | match the repo / found in 2 chunks |
| secrets | `scripts/secret-scan.sh` at `9394a37` | exit 0, clean (524 tree files, 208 commits; build scope skipped) |

Per-file tests: `coingecko-mark` 2 to 6, `story-shell` 8 to 13. No file lost tests.

## 2026-12-03, commit `df38b48` (orchestrator, export of `df38b48`)
Pushed lane 31 (`6c36d55`), lane 32 (`0f1331c`, docs) and lane 33 (`df38b48`). The export's `node_modules` was
re-cloned and checked with `pnpm install --frozen-lockfile --offline` (exit 0, "Lockfile is up to date"). The first run
on a stale clone failed typecheck on `motion/react`, and that run is discarded.

| Gate | Command | Result |
|---|---|---|
| typecheck | `tsc --noEmit -p tsconfig.json` at `df38b48` | exit 0 |
| tests | `vitest run` at `df38b48` | exit 0, 124 files, 1274 tests: 1272 passed, 2 expected failures |
| lint | `eslint .` at `df38b48` | exit 0, 1 warning (same unused `_options`) |
| RED lane 31 | its 11 changed test files on the `69c2e8d` sources (`app`, `components`, `lib`, fixtures) | exit 1: 19 tests fail on assertions; `pages.test.tsx` cannot import the new `app/not-found` |
| RED lane 33 | `COUNT_HOLD_MS` set to 0 in a copy | exit 1: 2 tests fail (constants, hold) |
| lockfile | `git diff 6c36d55 df38b48 -- package.json pnpm-lock.yaml` | adds `motion` 14.14.0 (exact) and its three packages, nothing else |
| deploy | Vercel status for `df38b48` | success |
| production | `scripts/check-prod-honesty.sh` / `pnpm smoke:prod` | exit 0, 17 PASS / exit 0, 10/10 |
| production | `GET /xyz-nope` | 404, "This page does not exist" |
| secrets | `scripts/secret-scan.sh` at `df38b48` | exit 0, clean (533 tree files, 217 commits; build scope skipped) |

Test counts went from 121 files and 1237 passed at `6c36d55` to 124 files and 1272 passed at `df38b48`. The 35 added
tests are lane 33's. No file lost tests.

## 2026-12-03, commit `1611523` (orchestrator, export of `1611523`)
Pushed `94853bb` (D-042 and the v2 lane plan), lane 34 (`8b7f005`, `scripts/frame-check/`) and `1611523` (status docs).

| Gate | Command | Result |
|---|---|---|
| typecheck | `tsc --noEmit -p tsconfig.json` at `1611523` | exit 0 |
| tests | `vitest run` at `1611523` | exit 0, 125 files, 1292 tests: 1290 passed, 2 expected failures |
| lane 34 alone | `vitest run tests/scripts/frame-check.test.ts` at `1611523` | exit 0, 18 passed |
| lint | `eslint .` at `1611523` | exit 0, 1 warning (same unused `_options`) |
| proof run | lane 34's contact sheet `deck1`, read by the orchestrator | wipe, the 0, the count and the caption in order; no leftover server or Chrome afterwards |
| deploy | Vercel status for `1611523` | success |
| production | `scripts/check-prod-honesty.sh` / `pnpm smoke:prod` | exit 0, 17 PASS / exit 0, 10/10 |

Test counts went from 124 files and 1272 passed at `df38b48` to 125 files and 1290 passed. The 18 added tests are
lane 34's. No file lost tests. Lane 34 is a dev tool (`.mjs` checked through `allowJs`), so it has no RED against old
sources; its tests are pure-function checks of the frame math.

## 2026-12-03, commits `7261bf8` (V1 phase A) and `a43cb47` (V6), orchestrator exports

| Gate | Command | Result |
|---|---|---|
| typecheck `7261bf8` | `tsc --noEmit -p tsconfig.json` | exit 0 |
| tests `7261bf8` | `vitest run` | exit 0, 130 files, 1324 passed, 2 expected failures |
| lint `7261bf8` | `eslint .` | exit 0, 1 warning (same unused `_options`) |
| RED V1 phase A | settled selector renamed and default `active` set to false in the export | exit 1: 2 tests fail on assertions |
| typecheck `a43cb47` | `tsc --noEmit -p tsconfig.json` | exit 0 |
| tests `a43cb47` | `vitest run` | exit 0, 131 files, 1344 passed, 2 expected failures |
| lint `a43cb47` | `eslint .` | exit 0, 1 warning |
| RED V6 | `v2-copy` and `format` tests on the `7261bf8` versions of `format.ts`, `view-model.ts`, `copy.ts`, `sol-figures.ts` | exit 1: 17 assertion failures |
| fixtures | `pnpm demo:rerender` on the export, no env | exit 0, all three fixtures unchanged |
| deploy | Vercel status for `a43cb47` | success |
| production | `scripts/check-prod-honesty.sh` / `pnpm smoke:prod` | exit 0, 17 PASS / exit 0, 10/10 |

Per-file test counts for every test file V6 touched: none lost a test (format 9 to 10, `v2-copy` new, the rest equal).
V6 rewrote one assertion in `tests/components/slides/trades-slide.test.tsx` (win at display size) to follow the fit
rule; that relaxation is a regression and is routed to V2 to restore.

## 2026-12-03, commits `c69c453` (V3), `a65408d` (V2) and `d6846db` (V3 guards), orchestrator exports

| Gate | Command | Result |
|---|---|---|
| typecheck `eb91a6b` | `tsc --noEmit -p tsconfig.json` | exit 2: TS2322 `source` at `StoryShell.tsx:390` (V4 swept V2's hunk; fixed by `a65408d`) |
| tests `c69c453` | `vitest run` | exit 1: 7 failures in `later-slides-motion.test.tsx` without V2's `HeroNumber.tsx` (fixed by `a65408d`) |
| typecheck `d6846db` | `tsc --noEmit -p tsconfig.json` | exit 0 |
| tests `d6846db` | `vitest run` | exit 0, 144 files, 1463 passed, 2 expected failures |
| lint `d6846db` | `eslint .` | exit 0 |
| RED V2 | `a65408d` tests on the `c69c453` versions of `ProvenanceDrawer.tsx`, `TradesSlide.tsx`, `TotalsSlide.tsx` | exit 1: 1, 2 and 3 assertion failures |
| RED V3 | `signal > 0` in `Halves.tsx`; carry-over guards removed in `use-focus-cycle.ts` and the ripple | exit 1 each, on the named tests |
| fixtures | `pnpm demo:rerender` on the export, no env | exit 0, all three fixtures unchanged |
| deploy | Vercel status for `d6846db` | success |
| production | `scripts/check-prod-honesty.sh` / `pnpm smoke:prod` | exit 0, 17 PASS / exit 0, 10/10 |

Per-file test counts: `hero-number` 12 to 12; `trades-slide` 1 to 2; `use-focus-cycle` 10 to 11; `later-slides-motion`
15 to 16; `count-up` 11 to 0. That last drop is justified: V2 deleted the module it tested (`lib/motion/count-up.tsx`,
`use-count-up.ts`), and `use-count-to.test.tsx` covers the replacement.

Lesson: a lane's working-tree gates passed while HEAD was red twice, because each lane's commit depended on another
lane's uncommitted file. From now on, gates run only on a `git archive HEAD` export.

## 2026-12-03, fix wave F1, F2, F3, F5 (`16af247` to `140cde9`) and F6 (`2a7f9a3`), orchestrator exports

| Gate | Command | Result |
|---|---|---|
| typecheck `e0d394b` | `tsc --noEmit -p tsconfig.json` | exit 0 |
| tests `e0d394b` | `vitest run` | exit 0, no test lost (count helpers removed, unused) |
| typecheck `140cde9` | `tsc --noEmit -p tsconfig.json` | exit 0 |
| tests `140cde9` | `vitest run` | exit 0, 146 files, 1476 passed, 2 expected failures |
| lint `140cde9` | `eslint .` | exit 0 |
| typecheck `2a7f9a3` | `tsc --noEmit -p tsconfig.json` | exit 0 |
| tests `2a7f9a3` | `vitest run` | exit 0, 146 files, 1479 passed, 2 expected failures |
| lint `2a7f9a3` | `eslint .` | exit 0 |
| RED F1 | `intro-fit` on the pre-fix `IntroSlide.tsx` | exit 1: `expected 'relative px-5 py-8' to contain 'py-5'` |
| RED F2 | `card-face` on the pre-fix `CardFace.tsx` | exit 1: header not `flex-col`; `CARD_FACE_FIT_CLASS` missing |
| RED F3 | `wipe-theme` on the pre-fix `StoryShell.tsx` | exit 1: `expected 'none' to be 'dark'`, 3 of 4 |
| RED F5 | the new `select`, `view-model`, `states-v2` tests before the fix | exit 1: "either you held" matched; Trades drawer had no CoinGecko; no `px-6` |
| RED F6 (orchestrator) | `view-model.test.ts` at `2a7f9a3` with the `140cde9` `view-model.ts` | exit 1: `expected 2 to be +0`, `expected 2 to be 1` |
| fixtures | `pnpm demo:rerender`, no env, after `140cde9` and after `2a7f9a3` | exit 0, all three unchanged both times |
| deploy | Vercel status for `140cde9` | success |
| production | `scripts/check-prod-honesty.sh` / `pnpm smoke:prod` on `140cde9` | exit 0, 17 PASS / exit 0, 10/10 |

Totals went from 1463 (`d6846db`) to 1476 (+13: `intro-fit` 3, `card-face` 6 to 8, `wipe-theme` 4, F5 4), then to
1479 (`view-model` 45 to 48). Files went from 144 to 146 (`intro-fit`, `wipe-theme`). No file lost a test.
Gates now run through `$S/gates-sha.sh <sha>`, which exports a pinned commit, so a lane committing mid-run cannot move
the tree under the gate.

## 2026-12-03, lanes V7a (`93d82a9`), V7c (`1a652c3`), F9 (`adb3c81`), F8 (`bd6eabd`, `8429ea4`), F7 (`47c5795`), orchestrator revert (`727856f`)

| Gate | Command | Result |
|---|---|---|
| typecheck `727856f` | `tsc --noEmit -p tsconfig.json` | exit 0 |
| tests `727856f` | `vitest run` | exit 0, 148 files, 1496 passed, 2 expected failures |
| lint `727856f` | `eslint .` | exit 0 |
| RED F9 (orchestrator) | `what-if-repeat` and card `model` tests with the `1a652c3` `view-model.ts` and `lib/card/model.ts` | exit 1: `expected [ 'cf-big', 'pnl-beat-sol' ] to not include 'cf-big'`; 4 card tests fail on missing `cardTokensText` |
| RED F8 M2 (orchestrator) | `intro-fit` with the `bd6eabd` `IntroSlide.tsx` | exit 1 on the class assertion. The change was then reverted (D-045) |
| RED F7 (orchestrator) | `halves`, `motion-css-settled`, `wipe-theme` with the `8429ea4` `motion.css`, `StoryShell.tsx`, `Halves.tsx` | exit 1, 3 of 20: `expected null not to be null`, `expected null to be 'true'`, `expected 'translateX(-100%)' to be 'translateX(0%)'` |
| fixtures | `pnpm demo:rerender`, no env, at `727856f` | exit 0, all three unchanged |

Totals went from 1479 (`2a7f9a3`) to 1496: tap-hint 7, intro-fit 1, F9's card and What if tests, F7's three. Files went from 146 to
148 (`tap-hint`, `what-if-repeat`). The tap-hint RED was a missing-module failure only: the lane wrote the test before
the component.
