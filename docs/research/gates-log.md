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
