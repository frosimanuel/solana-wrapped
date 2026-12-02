# State review, 2026-12-02 02:05 UTC

Reviewer: `state-review` (opus, one judgment pass), handing over to a fresh Opus orchestrator with Sonnet workers.
Read: VISION, CLAUDE.md, DECISIONS (to D-025), STATUS, finish map, WAITING-ON-CUBE, judge-review, style, screens,
ux-flows, README, `git log --oneline -45`, `git status --short`, plus spot checks in code and one live `curl` run.
Repo `/Users/cube/casa/solana-wrapped`, branch `main` at `4cf838e`. Uncommitted lanes were not judged.
No tests, typecheck or provider calls were run by this review; every "verified" below is a file read, `jq` on a
committed file, `git` output or a live `curl`.

## (a) Done and verified

Each item checked by reading the commit or the file it names, not by a lane report.

| Item | Commit | How checked |
|---|---|---|
| Public repo, history scanned before first push | `6830b12` (D-017) | STATUS, `git log` |
| Production deploy on Vercel + Upstash, smoke script | `8c8cdbc`, `78286d4` | live alias returns 200 (curl, 02:00 UTC) |
| Real pipeline wired (Helius history, CoinGecko OHLCV pricing, graveyard, totals) | `37b6f88`, `2ac0a78`, `0652efa` | STATUS wave 3 gates |
| Dead tokens priced from swap-implied references; two live baked wallets | `7c25d6a` | `fixtures/report/FKey…json`, `28K7…json` exist |
| SOL counterfactual per buy (D-021) and dodged counterfactuals (D-019 fallback removed) | `afd7a41`, `92e5a8a` | `git show --stat` |
| Fixtures re-baked after D-021 | `e25bbc1` | `git log` order: re-bake after `92e5a8a` |
| Placeholder percentile hidden when a baked report loads in production | `731b76e` | `lib/report/demo.ts` diff plus `tests/lib/report/demo-percentile.test.ts` (76 lines). **Not deployed**, see (c)1 |
| Synthetic `?demo=1` deck gated to non-production | in tree at `HEAD` | `app/w/[address]/page.tsx:22-24` `isDemoAllowed = NODE_ENV !== "production"` |
| "Try the demo" points at a real baked wallet | `d3f749a` | `lib/slides/demo.ts:15-16` (`FKey…`), used at `components/slides/LandingForm.tsx:64` |
| "Nothing is stored" copy removed | `d3f749a` / `a5c4c40` | `grep` over `lib app components` finds no match |
| Motion vocabulary module with CSS | `d56f498` | `lib/motion/` holds `motion.css`, imported by `lib/motion/index.ts` |
| Skeleton pulse replaced | `e6e292e` or later | `components/ui/skeleton.tsx:4` says "No shimmer, no pulse"; no `pulse` in `components/ui/` |
| Security fixes from the review | `a78ae05` (D-022) | commit message lists all items |
| Judge review, cost model, submission draft, demo-video plan, copy audit, UX flows, screens, motion, style | `70a74f4`, `52594bd`, `da5b013`, `f6204eb`, `f3f2e54`, `a719dd1`, `bdc6e1c`, `ae751fe`, `8b496d8` | files exist |
| Reproducible coverage comparison (judge-review section 4 item 2) | `4cf838e` | `scripts/compare-coverage.ts`, `docs/research/evidence/` |

## (b) Claimed but not verified through an independent path

| Claim | Source | Verify with |
|---|---|---|
| Whole tree typechecks and tests pass after the 21 commits since the last recorded gate (`640 tests`, `252211c`) | lane reports | `cd /Users/cube/casa/solana-wrapped && git branch --show-current && lockf -k /tmp/orca-heavy.lock pnpm typecheck; echo $?` then the same with `pnpm test`, then `pnpm lint`, `pnpm build`; compare per-suite counts with `docs/research/test-audit.md` |
| Re-baked fixtures carry the D-021 numbers | `e25bbc1` | `jq '.metrics' fixtures/report/28K7hJPL1KQx1ioTa2tUwA5Kzie9C5dCkFTDTuMYRV8K.json` and compare `vsSolUsd` against the old 303.05 |
| Wallet connect works with Phantom on desktop and in the mobile in-app browser | `3eab028` | only cube can check; WAITING-ON-CUBE "Real-phone checks" |
| A judge can run with a Free Helius key | README:78-79 says untested | WAITING-ON-CUBE "Accounts" item 6, plus one `pnpm smoke` run with a Free key |
| One credit per CoinGecko call | D-018 | WAITING-ON-CUBE "Accounts" item 3 (dashboard delta) |
| `sampler-run-300` produces a real artifact | lane running | `jq '{method, n: (.sampleSize // (.wallets|length))}' data/percentile-sample.json` must not say `placeholder` / 20 |
| 13 pump.fun swaps and 7 Jupiter hops coverage table reproduces | why-both, `4cf838e` | `pnpm tsx scripts/compare-coverage.ts 28K7…RV8K <from> <to>` with keys loaded, diff against `docs/research/evidence/` |
| The deck re-skin (`d3f749a`, `a5c4c40`, `12763d6`, `030f24c`) matches style.md | commits are prefixed `wip(` | screenshot loop in style.md "Exit gate"; no slide screenshots exist in `docs/media/screens/` (only landing and parts) |

## (c) Weak or risky, disqualification-class first

1. **Production still shows fabricated numbers.** `main` is 21 commits ahead of `origin/main` (`git status -sb`), and
   production deploys from the push. Live at 02:00 UTC: `GET /api/report/FKey…` and `/api/report/28K7…` both return a
   percentile section `{"placeholder":true,"hidden":false}`, and the landing HTML still contains
   `DemoWaLLetXKd7Pq9r3mVb2sT5uYhN8cJfAe4GgZ`. Every fix for judge-review gaps 1 to 3 exists only locally. A push after
   the gates is the single highest-value action in the project right now. Judges are not looking yet, but the repo
   is public and the URL is in the README.
2. **The committed fixtures still say `placeholder: true, hidden: false, sampleSize: 20`** (`jq` on both baked files).
   Production hides it at load time (`731b76e`), so correctness depends on one runtime branch. Re-bake with
   `NODE_ENV=production` or with the real artifact, so the file on GitHub is honest too.
3. **The synthetic report claims `"sampleSize": 1000`** (`fixtures/report/demo-report.json:65`). Gated out of
   production, but a judge browsing the repo sees a hand-written report with a 1,000-wallet sample we never collected.
   Set it to the placeholder shape or mark the file as synthetic in its name.
4. **The headline feature is never shown.** Neither baked wallet has a counterfactual section (sections are
   `totals, graveyard, percentile`). README:5, VISION:9 and the landing (`app/page.tsx:6`, `:24`) promise "missed or
   dodged". `wallet-scout` is the only lane that can fix it; until a baked wallet has one, the video has no hook.
5. **The example wallet is hardcoded** (`lib/slides/demo.ts:15`, FKey) while the baked list comes from the
   `DEMO_WALLETS` env var. If the scout shortlist changes `DEMO_WALLETS` on Vercel and drops FKey, "Try the demo"
   triggers a live run (cost, latency, possible failure) instead of a baked report.
6. **Percentile copy everywhere is conditional on a run that has not finished.** `data/percentile-sample.json` is
   still the 20-value placeholder. If the 300 run fails, the slide must stay hidden and the README, landing and
   video must say nothing about a real percentile.
7. **Attribution**: no gap found on landing (judge-review). Not re-checked on the re-skinned slides and share card
   (`a5c4c40`); the deck visual pass must keep `AttributionLink` on every data slide and the card.
8. **Key exposure**: no new evidence of a leak. The final secret scan must cover Helius keys (UUID-shaped, 36 chars)
   and `api-key=` query strings, not only `CG-` prefixes; the Helius RPC URL carries the key in the query string,
   so any committed log, `.meta.json` or evidence file is a risk. `docs/research/evidence/` landed in `4cf838e` and
   was not scanned by this review.
9. **`wip(` commits on `main`.** Five lane commits are labelled wip. Fine for a hackathon, but nobody owns closing
   them; the deck visual pass and a11y lane below do.
10. **One pulse left**: `components/slides/states.tsx:57` `motion-safe:animate-pulse` on the active loading line,
    which style.md bans in favour of the motion vocabulary.

## (d) Where to expand, ranked by expected effect on the two judge scores

Scores today (judge-review): CoinGecko judge 24/50, consumer judge 22/50.

1. **Deploy what exists (push after gates) and re-check production.** Removes the only disqualification risk and
   moves "Design and demo" and "Usefulness" on both cards by about 2 points each, because the demo link opens real
   data. One hour. Everything else assumes it.
2. **A baked wallet with a real counterfactual moment.** The pitch's headline. +2 to +3 Usefulness on both cards,
   and it is the video's first 10 seconds. Depends on `wallet-scout`.
3. **Demo video.** Half of one criterion on both cards (judge-review gap 4), currently 3/10 on each. +3 to +4 each.
   Fixed dates Dec 12 and 13.
4. **Real percentile from 300 wallets with the method shown.** Second differentiator, +1 to +2 on both. Its value
   is honesty: "of 300 wallets we sampled" with the sample hash and method.
5. **Deck visual pass against style.md plus the 13 state cases.** Consumer judge "Design" and "Execution", +2 to +3.
   Biggest single lever for the consumer judge after the video.
6. **README execution path**: screenshots, no TODO markers, Free-key answer, link to `compare-coverage.ts` and the
   evidence table. CoinGecko judge "Execution" +2 and "CoinGecko data at work" +1 (they can rerun our evidence).
7. **why-both request with measured cost** (judge-review section 4 item 3): "this endpoint cuts our calls by X%".
   CoinGecko judge only, +1, cheap.

Not recommended before Dec 10: cNFT mint (D-026 parks it), story-format card, `.sol` names.

## (e) Inconsistencies between documents (listed, not fixed)

- `docs/plans/2026-12-02-finish-map.md:48` (judge runs with only `COINGECKO_API_KEY`) vs `docs/DECISIONS.md:287` (D-019 removed the CoinGecko-only fallback) and `README.md:78-79` (Helius key needed).
- `docs/plans/2026-12-02-finish-map.md:356-357` says `docs/plans/submission-draft.md`; the file is `docs/plans/submission.md` (now noted in the tick).
- `docs/STATUS.md:56,81` point at `docs/demo/` as the video plan; `docs/plans/demo-video.md:7` supersedes it. `docs/demo/` still exists with four files.
- `docs/STATUS.md:4` "Today: Dec 2 (01:00 UTC)" and `docs/STATUS.md:19-21` ("`live-smoke` lands", D-021 and D-019 pending) are stale: `7c25d6a`, `afd7a41`, `92e5a8a` landed.
- `docs/STATUS.md:30-46` duplicates "Waiting on cube"; `docs/WAITING-ON-CUBE.md:5` says STATUS should only point there.
- `docs/WAITING-ON-CUBE.md:35,43` cite D-026 (cNFT) and D-027 (`hideAmounts`); `docs/DECISIONS.md` ends at D-025 (line 357) as of this review.
- `docs/WAITING-ON-CUBE.md:30` cites `docs/research/wallet-scout.md`, which does not exist yet (`scripts/scout-wallets.ts` is uncommitted).
- `docs/VISION.md:15` "This session (Fable) is the main orchestrator" vs the handoff to an Opus orchestrator; CLAUDE.md "How we work here" is model-agnostic, so only VISION needs a dated note.
- `README.md:7` says the percentile "runs on a placeholder sample"; `app/page.tsx` and README:5 still lead with counterfactuals that no baked wallet shows.
- `lib/slides/demo.ts:15` hardcodes FKey as the example; `.env.example:33` makes `DEMO_WALLETS` the source of truth.
- `docs/research/judge-review.md:8-9` describes the live demo link and placeholder as current; true in production, fixed in `main` (`731b76e`, `d3f749a`). Readers must not "fix" it twice.

## (f) What a Sonnet-level orchestrator is most likely to get wrong, and the rule that prevents it

1. **Treating "committed" as "live".** Rule: a fix counts for judges only after `git status -sb` shows
   `## main...origin/main` with no "ahead", the Vercel deployment for that hash is Ready, and the judge-review
   section 5 `curl | jq` check returns `true` for both wallets.
2. **Trusting lane reports.** Rule: every tick needs a commit hash from `git log` and one independent check
   (`jq`, `grep`, `curl`), written next to the tick.
3. **Fixing a number by hand.** Rule: fixtures under `fixtures/report/` change only through `pnpm demo:bake`;
   a hand-edited number is a fabricated result.
4. **Letting copy outrun data.** Rule: no sentence about a feature (counterfactual, real percentile, cNFT) goes on
   the landing, README, submission or video unless a baked production wallet shows it today.
5. **Two lanes on one file.** Rule: owned paths in `docs/plans/next-lanes.md` are disjoint; a lane that needs a file
   it does not own reports and stops.
6. **Spending money or starting infra.** Rule: never start EC2, never rerun CI, never change Vercel plan; those are
   WAITING-ON-CUBE items. Env var changes on Vercel are allowed only for names listed in `.env.example`.
7. **Pushing without gates.** Rule: push only after typecheck, test, lint and build each exit 0 in the same `pwd`
   and branch, reported separately.
