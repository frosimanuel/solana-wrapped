# Judge first run (lane 20, 2026-12-02)

Question: can a judge follow `README.md` to a working app, and which open boxes of
`docs/plans/2026-12-02-finish-map.md` (lines 24 to 69; this file uses the real line numbers of the open boxes) are really done? Method: a fresh https clone of the public repo
(`57ccb50`), README followed literally, three env states, then production checks that start no live job. No real key was
used anywhere; the clone never saw the real `.env`.

## Answer

| Env state | Landing | Three baked wallets | Invalid address | A judge gets a working app? |
|---|---|---|---|---|
| (a) no `.env` | opens, 200 | **fail**: `DEMO_WALLETS` unset, so each becomes a live job that errors | clean "not a valid address" | Only the landing and the invalid-address message. The example wallet the landing links to fails. |
| (b) `.env.example` unchanged | opens | **work**, instantly, 0 provider calls | same | Yes, for the three baked wallets. New wallets fail (no keys). |
| (c) only `COINGECKO_API_KEY=dummy` | opens | **fail**, same as (a) (`DEMO_WALLETS` is not set) | same | No wallet loads. |

So the README promise "Try it with no key" is true only after `cp .env.example .env`, which the README does say
("Keep the `DEMO_WALLETS` line from `.env.example`"). Anyone who writes their own `.env` with just the CoinGecko key (the
finish-map line 63 scenario) gets a landing page whose example link is broken.

## Run log

Environment: macOS, Node v24.21.0, pnpm 11.24.0 (matches README), port 3100 via `PORT=3100 pnpm start`.

1. `git clone https://github.com/frosimanuel/solana-wrapped.git`: ok, `57ccb50`. Contains `fixtures/report/` (three baked
   reports plus `demo-report.json`, `demo-extras.json`) and `.env.example`.
2. `pnpm install` (under `lockf -k /tmp/orca-heavy.lock`): exit 0, 7.9 s, 558 packages. The pnpm store was warm on this
   machine, so a cold install will be slower. No build-script approval prompt.
3. `pnpm build` with no `.env`: exit 0. Next.js 16.4.6 (Turbopack), compiled in 3.6 s, TypeScript 4.2 s, 8 static pages. Two
   Turbopack warnings ("Dynamic filesystem access causes tracing of the whole project", `lib/report/demo.ts:22`); harmless
   for a judge, noisy. The build needs no env.
4. `pnpm start` (README says only `pnpm dev`; `start` works after `build`, default port 3000, nothing about `PORT`).
5. Per state, for the three wallets plus `notanaddress`: `GET /`, `GET /w/<addr>`, `POST /api/report/start`, then
   `GET /api/report/<id>` and three `POST /api/report/<id>/step`.

State (a), no `.env` (clean file cache):
- Landing 200. Every `/w/<addr>` page 200 (a client shell; the work happens through the API).
- Each baked wallet: `start` returns a jobId, status `running`, step 1 `classify` ok, step 2 `fetch-events` fails. Final job
  `status: error`, `error: {code: "STAGE_FAILED", message: "This step failed. Please try again."}`, 0 CoinGecko and 0
  Helius calls. The server log line shows the same.
- Invalid address: `POST start` returns `INVALID_ADDRESS` ("That is not a valid Solana address."). The UI maps it to the
  "That does not look like a wallet" state.
- What the visitor sees on a failed live job: `lib/slides/report-client.ts:50-68` maps only known codes; `STAGE_FAILED`
  falls through to `unknown`, so the screen reads "Something went wrong on our side ... Try again in a minute." with a
  "Try again" button that can never succeed. The `missing-key` copy ("A key is missing, so we cannot run this",
  `lib/slides/copy.ts:165`) is never produced: no code path emits a code that maps to it. This is the gap D-019 named
  ("a dedicated, clear error at startup") and nobody implemented. (UI text derived from code, not from a browser.)

State (b), `.env.example` copied unchanged:
- All three baked wallets: `start` returns a deterministic demo jobId, `GET` returns `status: done`, 6 of 6, 0 calls,
  report present. Invalid address as in (a). Landing opens.
- Side effect: the first baked read writes the report into `data/cache/` (file adapter), so a later run with a different
  `.env` still serves those wallets from cache (`"cached": true`). My first run of state (c) was contaminated by this and
  was redone after `rm -rf data/cache`. Not a bug, but it can make a judge think a missing `DEMO_WALLETS` is harmless.

State (c), only `COINGECKO_API_KEY=dummy-not-a-real-key` (clean cache, redone):
- Same as (a): three baked wallets become live jobs, 9 of 9 step calls end in `fetch-events` `STAGE_FAILED` (the Helius key
  is the one that is missing), 0 provider calls, so the dummy CoinGecko key was never sent anywhere. Invalid address as in (a).

Cleanup: every server killed (`lsof -ti :3100` empty), `.env` removed, `node_modules` and `.next` deleted in the clone.

## README lines to change

Line numbers are for `README.md` at `5a28c8d`.

1. Lines 5 to 8 and 139 to 143 (percentile). Stale. `data/percentile-sample.json` is now the real sample
   (`method: coingecko-wallet-trades-v1`, `sampleSize: 300`, collected 2026-12-02, `a75481d`), and
   `scripts/check-prod-honesty.sh` reports percentile sections 1, hidden 0 on all three baked wallets.
   Proposed intro sentence: "A percentile compares your activity with a sample of 300 active wallets collected on
   2026-12-02; the method panel lists how they were found." Proposed bullet: "**Percentile.** `data/percentile-sample.json`
   holds the real sample: 300 wallets, method `coingecko-wallet-trades-v1`, no addresses stored. In production a percentile
   against a placeholder or against fewer than 100 wallets is still hidden (`hideUnrealPercentile`)." Lines 38 to 39
   ("Hidden until the real sample exists") and the "planned, Dec 8" text go too.
2. Line 54 and lines 45 to 58. "the two below" and "Two real wallets": there are three baked reports
   (`5FZf...ftiJ` too, which is truncated at 2026-11-13 after 5,000 transactions and carries a missed-sale slide). Proposed:
   "`.env.example` sets the three below" and add `http://localhost:3000/w/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ`.
3. Line 113. "Neither shows on the two baked wallets" is false for `5FZf...ftiJ` (counterfactual section, peak 12.2x, sold
   2026-11-10). Proposed: "The wallet `5FZf...ftiJ` shows one (a missed sale)."
4. Lines 40 to 46 (Run it). Add the steps a stranger needs. Proposed block:

   ```bash
   corepack enable          # or: npm i -g pnpm@11.24.0
   pnpm install
   cp .env.example .env     # keep DEMO_WALLETS; add COINGECKO_API_KEY and HELIUS_API_KEY only for new wallets
   pnpm dev                 # http://localhost:3000 (PORT=3100 pnpm dev for another port)
   ```
   plus: "Production build: `pnpm build && pnpm start`." And one sentence: "Without `DEMO_WALLETS` the baked wallets are
   treated like any other address and fail without keys, so do not delete that line."
5. Line 67 to 69 ("If one is missing, the job fails with a 'missing key' message that names the variable"). False today:
   the visitor gets "Something went wrong on our side" (see run log). Proposed text until a code fix lands: "Any other
   address needs both keys. Without them the report fails with a generic 'Something went wrong' message; use the baked
   wallets." If a lane wires a real missing-key error (code change, D-019), keep the original sentence.
6. Lines 70 to 72 (`?demo=1`). Stale. `app/w/[address]/page.tsx` gates it on `NODE_ENV !== "production"`, so it works only
   under `pnpm dev`, never on Vercel or `pnpm start`. Proposed: "`?demo=1` works only in `pnpm dev` and shows a synthetic
   deck labelled 'Demo data, not a real wallet'. Production never serves it." Drop "planned, Dec 3".
7. Lines 28 to 29. "Screenshots ... holds two layout sheets only": the folder has 61 files, mostly dev review shots, and the
   README embeds none. Needed by the submission (finish map line 27): embed two to four real slides. Owner: lane 8
   `readme-screens`.
8. Lines 15 to 30 and 154 area: no sentence names the stack. Proposed, under the intro: "Stack: Next.js 16 (App Router),
   React 19, TypeScript, Tailwind 4 and shadcn/ui, `@solana/kit` with Wallet Standard, zod, vitest; deployed on Vercel; cache
   on Upstash Redis in production and files locally."
9. Lines 166 and 172 to 178 ("More docs"). Add links the judge may want: `docs/research/security-review.md`,
   `docs/research/prod-honesty.md`, `docs/research/judge-review.md`, `docs/research/cost-model.md`,
   `docs/research/gates-log.md`, `docs/design/`, `docs/research/attribution-and-submission.md`.
10. Line 166 "A secret scan of the final commit is planned, Dec 14": update once `scripts/secret-scan.sh` (currently
    untracked in the main checkout) lands and runs.

Also noticed, not README: the landing links its example wallet to `5FZf...ftiJ`, which fails in any install without
`DEMO_WALLETS`. Proposed code follow-up (not mine): either read the baked list from the fixtures directory instead of an env
var, or show the missing-key state with `ERROR_CASES` entry for a new `MISSING_KEY` code raised before stage 2.

## Finish-map boxes (lines 24 to 69, open ones)

| Line | Box | Verdict | Evidence |
|---|---|---|---|
| 23 | Live app URL works for any pasted address and wallet connect | cannot be checked here | Baked wallets and invalid address verified on production (below); a new address needs a live job (spends credits) and connect needs Phantom. |
| 24 | Demo video | not done | `README.md:197` says planned Dec 12 to 13; no video URL anywhere. |
| 25 to 27 | README: setup, `.env.example`, two sections, 2 to 4 screenshots, new-from-Dec-1 note | not done | Setup, `.env.example`, both "How ... is used" sections and the Dec 1 note exist (`README.md:154`). No screenshot or GIF embedded (`grep '!\['` finds none). Plus the stale lines above. |
| 28 | Extra material linked from README | partly | `README.md:172-178` links why-both, DECISIONS, plans, specs. Security review, prod-honesty, judge-review, cost-model, design docs are not linked. |
| 29 | Track chosen, cube owns the entry | only cube | Submission form field. |
| 33 | Paste-address on any valid address, empty wallet, no 2026 activity | cannot be checked here | Needs live jobs. Verified: invalid address returns `INVALID_ADDRESS` on production and locally. `no-activity` copy exists (`lib/slides/copy.ts`). |
| 35 | Phantom connect reads the address, never signs | cannot be run; code half done | `components/wallet/WalletProvider.tsx:98-100` calls only `standard:connect` (`StandardConnect`), comment "No signing"; no `signMessage` or `signTransaction` anywhere under `components/wallet` or `lib/solana`. Cube still has to click: install Phantom, press connect on desktop and phone, confirm no signature prompt appears, confirm the address fills the report. |
| 37 | Slides render from a real report | partly | `GET /api/report/<id>` on production returns `status: done` with a report for all three wallets. Slide rendering itself not seen by me (no browser). 7-slide deck is in `docs/design/screens.md`. |
| 39 | Real percentile with method, never faked | done on data, not on README | `data/percentile-sample.json`: method `coingecko-wallet-trades-v1`, 300 wallets, `scriptGitSha fb25992`. Production check script: "percentile sections 1, hidden 0, no visible placeholder" for all three. README still says placeholder (change 1). The "method one tap away" panel I did not click. |
| 43 | Every number has a provenance entry | partly, code only | All four section kinds of the three fixtures carry `provenance` (endpoint, method "moving-average cost basis", window). `lib/slides/view-model.ts:695,701,751,786,848,873` build per-slide entries with a fallback `DEFAULT_ENTRIES`. Not checked per number in a browser; the 5FZf report notes `noPriceHistory: 97` that the "no price history" label must cover. |
| 44 | Degraded states honest | partly | Truncation: `TRUNCATED_NOTICE` (`copy.ts:120`) and `windowLine` (`view-model.ts:303`); fixture 5FZf has `truncated: true`, window "Jan 1 2026 to 2026-11-13". Budget: "We hit today's data limit" (`copy.ts:181`). Sharing off: `copy.ts:119`. No-price-history label is in the README claim but I did not locate it in the slide components. Fallback banner removed (D-019). Note the live-job missing-key state is NOT honest (generic error). |
| 46 | Share page OG and Twitter tags, 1200x630 card | done | Created one share on production from the baked FKey wallet (`POST /api/share`, id `oqIyyyb87kwM`). The page has `og:title`, `og:description`, `og:image`, `og:image:width 1200`, `height 630`, `twitter:card summary_large_image`, `twitter:image`. `GET .../opengraph-image` and `.../twitter-image` return 200 `image/png`, PNG header 1200 x 630. Landing `/` has no OG or Twitter tags (only `description`); not required by the box, worth a line. |
| 47 | Baked reports load instantly, work with the breaker tripped | done for three (box says 3 to 4) | Production `POST /api/report/start` plus `GET` for the three addresses: `status: done`, 0 and 0 calls, no job started. `scripts/check-prod-honesty.sh` on production: "failed checks: 0". Breaker-tripped path is covered by `lib/api/breaker` (`isDemoWallet`) and `start/route.ts:27-30` (demo served before the limiter); not exercised live. |
| 48 | Dead-simple first run with only `COINGECKO_API_KEY` | not done, and the box contradicts D-019 | State (c) above. By D-019 Helius is required. Rewrite the box: "A judge cloning the repo sees the three baked wallets with `cp .env.example .env` and no keys; new wallets need both keys." |
| 52 | Attribution everywhere | cannot be checked here | Marked `[~]`, re-check after re-skin. Share card alt text says "Powered by CoinGecko API" (seen in OG tags). Not walked slide by slide. |
| 57 | No fabricated results | cannot be checked here | Fixtures carry real diagnostics; regeneration at the freeze is a later step. |
| 59 | No secrets | cannot be checked here | `scripts/secret-scan.sh` is untracked in the main checkout (another lane). I looked at no key. |
| 60 | why-both v3 with real-run numbers | not mine | Other lane. |
| 61 | README states the stack and new work from Dec 1 | not done | New-work half done (`README.md:154`). Stack is not stated: no mention of Next.js, React, Tailwind or Solana kit (grep). See change 8. |
| 64, 65, 67 | typecheck, test, lint | skipped by instruction | Orchestrator runs them on an export. |
| 68 | `pnpm build` exit 0 | done (clean clone, no `.env`) | `pnpm build` exit 0 in `.../judge-first-run/repo` at `57ccb50`, branch `main`, 2 warnings. |
| 69 | smoke on 3 wallets incl. cube's own | only cube | Needs a live key and cube's own wallet. |
| 70 | Production smoke against Vercel | partly | I ran `scripts/check-prod-honesty.sh`: failed checks 0. `pnpm smoke:prod` not run (lane scope). |
| 71 | README run-through from a clean clone by an agent that never saw the repo | done by this lane, with failures | Result above: works for the three baked wallets with `.env.example`, fails otherwise. Leave the box open until README changes 1 to 6 land. |
