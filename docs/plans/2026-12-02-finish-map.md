# Finish map: Solana Wrapped, Dec 2 to Dec 15 2026

Status as of 2026-12-03 15:40 UTC (ticks refreshed by lane 26 `finish-map-closeout` from files, commits and read-only GETs on production; each tick carries its proof). Production runs `51f0d91`; local `main` is five docs-only commits ahead. Legend: `[x]` done with proof, `[~]` partly done (the line says what is open), `[ ]` open (owner or "re-run on the submitted commit" named).
Items that need cube live in `docs/WAITING-ON-CUBE.md`, not here.

Written Dec 1 2026 (late evening) for the orchestrator and cube. Scope: everything between "lanes
running tonight" and "submitted on Superteam Earn". Authority order: `docs/VISION.md`, then `CLAUDE.md`,
then `docs/DECISIONS.md` (D-001 to D-022), then `docs/plans/2026-12-01-mvp-plan.md` (called "the plan"),
then lane reports. Where this file and a higher source disagree, the higher source wins and the
contradiction is listed in section 7 and flagged in the final report.

Tags used: [VIS] VISION, [CLAUDE] CLAUDE.md, [D-nnn] DECISIONS, [PLAN §x], [CTX] CONTEXT.md,
[LIST] the Superteam Earn listing fetched Dec 1, [KIT] the Builder Kit page fetched Dec 1,
[HOST] `docs/research/hosting-limits-2026-12-01.md`, [LANE] lane reports from tonight.

## 1. Definition of done

"Finished" means a judge who has only the submission links can verify every line below. Each line has an
owner workstream (letter, section 2).

Submission package (what the Earn form needs) [LIST]
- [x] Public GitHub repo, readable without login (J, H). Public at github.com/frosimanuel/solana-wrapped, history scanned first (done, `6830b12`, D-017).
- [~] Live app URL on Vercel that works for an arbitrary pasted address and for wallet connect (F). Production alias https://solana-wrapped-rosy.vercel.app serves `/`, `/w/<baked>` and the three report GETs with 200 (2026-12-03), at `51f0d91` (= `origin/main`, deployments API). Open: an arbitrary new address needs a live job and Phantom needs cube's click; re-run on the submitted commit.
- [ ] Demo video of up to 3 minutes on YouTube, Loom or X, viewable by anyone with the link (I). Open: cube (voice, review, upload); the captions-only cut is lane 11's.
- [~] README with: setup steps, `.env.example` with no real keys, section "How CoinGecko API is used" (`README.md:99`),
      section "How Solana is used" (`README.md:140`), two to four screenshots or GIFs (two embedded, `README.md:37,43`), and a note on what is new from
      Dec 1 (H) [LIST]. Open: the Dec 1 note was not found, and the Demo video section still says "Not recorded yet" (`README.md:254-256`); the link follows the upload (cube).
- [x] Extra material (why-both analysis, plan, specs) is in the repo and linked from the README (H). `README.md:258-269` links why-both, coverage, percentile method, security, honesty, cost model, gates log, DECISIONS, design, plans, specs.
- [ ] Track chosen: Consumer Apps. One project in the track. A real person (cube) owns the entry [CTX, LIST] (J). Open: cube (Earn form).
      [CTX, LIST] (J).

Product behaviour a judge can check
- [~] Paste-address mode works on any valid Solana address, including an empty wallet and a wallet
      with no 2026 activity, each with a plain-language state (B, C). Verified: invalid address error, baked wallets, breaker-limit state for a valid new address (`docs/research/breaker-tripped.md`). Empty and no-activity wallets need a live job (spends credits): re-run on the submitted commit.
- [ ] Wallet connect works with Phantom (Wallet Standard) and reads the address only, never signs
      anything in the report flow [D-013] (E). Code reads only (`components/wallet/WalletProvider.tsx`, `standard:connect`); the click with Phantom installed is cube's (`docs/WAITING-ON-CUBE.md`).
- [~] Slides Must 1 to 9 from [PLAN §2] render from a real report: numbers, PnL, counterfactuals,
      graveyard, share card, attribution (C, D). The deck is six slides while the percentile slide is hidden, seven when it shows (D-023, D-036); slide 1 of six rendered from all three baked wallets locally on 2026-12-03 ("Slide 1 of 6"). Full six-slide walk is `final-scan`'s.
- [~] Real percentile: the sample is real (`data/percentile-sample.json`, method `coingecko-wallet-trades-v1`, 59 wallets after the D-036 dust rule, `44afe31`) but below the 100-wallet minimum, so the slide is hidden by design and no rank is claimed (README.md:168-181). Production report for the mihao wallet has no percentile section (read-only GET 2026-12-03). A placeholder never ships. Open: the top-up to 100 wallets is cube's call (`docs/WAITING-ON-CUBE.md`, Data); otherwise the slide stays out of the submission [PLAN §4.6, D-010, D-012, D-036].
- [~] Every number has a provenance drawer entry: endpoint, cost-basis method, window [CLAUDE, PLAN §2.3]. Drawer on every slide is asserted (`tests/components/slides/deck.test.tsx:16`, `components/slides/ProvenanceDrawer.tsx`); per-number coverage not checked in a browser (`final-scan`).
- [~] Degraded states are honest: truncated history ("January 1 to November 13" seen on the baked 5FZf deck, 2026-12-03), (the no-Helius fallback banner is dropped, D-019 `536690c`),
      "no price history" labels, breaker "daily limit reached" (seen and screenshotted at 375, `docs/research/breaker-tripped.md`), "sharing is off" (`lib/slides/copy.ts`, code and tests only) [PLAN §3, §11]. Open: no-price-history and sharing-off not seen in a browser.
- [x] Share page unfurls with OG and Twitter tags; the card is 1200x630 [D-012] (D). Checked 2026-12-02 by GET on production share `/s/oqIyyyb87kwM`: `og:*` and `twitter:*` tags present, `og:image:width` 1200, height 630, `opengraph-image` and `twitter-image` return 200 `image/png`, 1200 x 630.
- [x] 3 baked demo reports (`fixtures/report/`, the box said 3 to 4) load instantly and keep working when the breaker has tripped [D-011] (A). Proof: local production build with both daily budgets at 0 and no `.env`: all three answer `GET /api/report/<wallet>` 200 `done`, `POST /start` 202, page renders; a valid other address gets 429 `BUDGET_EXHAUSTED` and the "We hit today's data limit" page, zero provider calls (`docs/research/breaker-tripped.md`, 2026-12-03). Production GETs for the three: 200 on 2026-12-03.
- [~] Dead-simple first run: a judge cloning the repo runs `cp .env.example .env` and sees the three baked
      wallets with no keys; any new wallet needs both `COINGECKO_API_KEY` and `HELIUS_API_KEY`, and a missing key
      shows a clear "key is missing" state (Helius is required, D-019, D-035; Redis optional) [PLAN §5.4] (H, G). Clean-clone run `docs/research/first-run.md` (`57ccb50`), then D-035 `688271e`; re-run on the submitted commit.

Attribution and honesty
- [~] "Powered by CoinGecko API" with the linked CoinGecko logo is rendered wherever CoinGecko data appears: every slide, the share card,
      the OG image, the share page, README and footer [CLAUDE, PLAN §5.5, §2.9]. The wording is settled by D-015 (not "Data by
      CoinGecko"): one constant in `lib/content/attribution.ts` (`678b9db`, `docs/research/attribution-and-submission.md`, README.md:246-252).
      A test asserts it on every slide (`tests/components/slides/deck.test.tsx:16`, `tests/components/coingecko-mark.test.tsx`). Seen 2026-12-03 on
      slide 1 of the three baked wallets and on the limit state (`docs/research/breaker-tripped.md`). Open: card, OG image and share page walk on the submitted commit (H, D, F).
- [~] No fabricated results: demo reports come from `pnpm demo:bake` on real data (fixtures last changed `2c81513`); the sampler writes only what the API returned [PLAN §5.7c, §4.5] (A, K). Open: re-bake at the Dec 11 freeze, then re-check.
- [~] No secrets: `.env` ignored; `.env.example` names only (G, J). History scan before public `6830b12`, final scan record `docs/research/secret-scan-final.md`, clean on `51f0d91` per `gates-log.md`. Not re-run here (the script reads key values from `.env`, off limits for this lane). Re-run on the submitted commit.
- [~] "Data" uses are justified in `docs/research/why-both.md` v3 with real-run numbers [VIS, D-002] (H). v3 `3d5adb7`, live-run figures `c91c77e`, per-stage counts `f04473b`; sampler figures not re-verified by this lane.
- [x] The README states the stack and that the work is new from Dec 1 [D-001, LIST]. Stack at `README.md:17`; "Built during the hackathon. The first commit is dated 2026-12-01" at `README.md:196` (orchestrator check 2026-12-03 at `7df037e`; the lane's grep missed it). First commit `a29e628`, 2026-12-01 14:37 -0300.

Quality gates (on the final commit, each reported with `pwd` and branch of the same command)
- [ ] `pnpm typecheck` exit 0. Open: re-run on the submitted commit (last logged exit 0 at `8f54bc2`, `docs/research/gates-log.md`).
- [ ] `pnpm test` exit 0, with per-suite count diff against the Dec 1 baseline (51 tests scaffold, 59
      after wallet connect) showing no suite lost tests. Open: re-run on the submitted commit (last logged 119 files, 1210 passed, 2 expected failures at `8f54bc2`; no file lost tests).
- [ ] `pnpm lint` exit 0. Open: re-run on the submitted commit (last logged exit 0 at `8f54bc2`).
- [x] `pnpm build` exit 0. Checked 2026-12-02 in `/Users/cube/casa/solana-wrapped`, branch `main` at `8199f36` plus uncommitted changes from other lanes, under `lockf`: exit 0 (and `judge-first-run` got exit 0 in a clean clone at `57ccb50`).
- [ ] `pnpm smoke` with `SMOKE_LIVE=1` passes on 3 wallets including cube's own (two baked wallets done, `7c25d6a`). Open: cube (own wallet, spends credits).
- [~] Production smoke against the Vercel URL: paste, step loop, report, share, OG fetch (`scripts/smoke-prod.ts`; logged 10/10 on `51f0d91` in `docs/research/gates-log.md`, not re-run by this lane: it would start jobs). Re-run on the submitted commit.
- [~] The README run-through succeeds from a clean clone, by an agent that has not seen the repo (H, G). `judge-first-run` did it at `57ccb50` (`docs/research/first-run.md`); the README was rewritten since (`e9df1eb`, `586d680`). Re-run on the submitted commit.

## 2. Workstreams

Path ownership rule: an agent on a lane edits only the paths listed under "Owns". Shared files
(`lib/report/types.ts`, `lib/api/schemas.ts`, `package.json`, `pnpm-lock.yaml`, `.env.example`,
`docs/STATUS.md`, `docs/DECISIONS.md`, `docs/VISION.md`) are touched only by the orchestrator or by a
lane named as the single writer for that change. Size: S under half a day, M about a day, L more than a
day, for one agent.

### A. Data layer and cache
Goal: every API result is cached once, keyed by token and day, behind one interface; demo reports are
real and committed; Redis works in production [D-007, PLAN §5.3].

Exists: `lib/cache/{types,memory,file,redis,errors,index}.ts` with `setIfAbsent` and `increment`, an
Upstash REST adapter over plain `fetch` (verified: redis mode live on production, `8c8cdbc`), per-month
Helius cache, per-(mint, month) OHLCV cache design. Free tier facts [HOST]: 250 MB, 500K commands per
month, 10 MB max request, env var names not stated by the pages read.

Remains:
1. [x] Provision Upstash through the Vercel Marketplace; read the real env var names the integration injects;
   confirm the adapter accepts both pairs (`UPSTASH_REDIS_REST_*`, `KV_REST_API_*`) [HOST]. (done, `8c8cdbc`, `docs/research/deploy.md`)
2. Set TTLs and write them in one constants file: finished report TTL (open, see section 7a),
   current-month candles 1 hour, past months no expiry, newest Helius page about 60 s, share payload
   90 days, job state short [PLAN §5.3, §5.5].
3. Measure Redis commands per job on the skeleton deploy and record them in diagnostics (T6). Compute
   how many jobs per month 500K commands allows; write the number in `docs/research/hosting-limits`
   follow-up or why-both v3.
4. `pnpm demo:bake` (script `37b6f88`; 2 reports baked live `7c25d6a`, re-baked with per-buy SOL and dodged `e25bbc1`, remaining wallets open; neither baked wallet has a counterfactual section): script that runs the real pipeline for 3 to 4 wallets and writes
   `fixtures/report/<address>.json` with diagnostics. Never hand-edited. Wallet list: cube's own (when
   given), `FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND`, `28K7hJPL1KQx1ioTa2tUwA5Kzie9C5dCkFTDTuMYRV8K`
   (retail pump.fun wallets from the probes [PLAN §9]), and one graveyard-heavy wallet.
5. [x] Wire baked reports into the read path so `GET /api/report/[id]` and `POST /start` serve them without a
   job and without spending breaker credit [D-011]. (done, `37b6f88`, demo exemption `a78ae05`; `lib/report/demo.ts`)
6. Seed fallback: committed SOL/USD 2026 daily candles so SOL valuation works with no key [PLAN §5.3].
7. Warm the shared cache for the demo wallets and top sample tokens (Redis write, no per-candle keys
   beyond the (mint, month) envelope) [HOST].
8. Re-bake at the Dec 11 freeze (final).

Owns: `lib/cache/**`, `scripts/demo-bake.ts`, `fixtures/report/**`, `data/seed/**`, `tests/lib/cache/**`.
Depends on: B for the pipeline; F for Upstash; cube's wallet addresses.
Exit gate: orchestrator runs `pnpm test` (cache suites, count diff), then `pnpm demo:bake` twice and
diffs outputs (only timestamps differ), greps `fixtures/report` for key patterns, and loads one baked
report through the local route with the CoinGecko key unset.
Target: items 1 to 3 by Dec 3, 4 to 6 by Dec 6, 8 on Dec 11.
Size: M. AWS: no for code; bake and warm-up can run on AWS (long CoinGecko calls) with a local-small
fallback (bake 2 wallets on the laptop behind `lockf`).

### B. Backend pipeline and wiring
Goal: `POST /api/report/start`, `/step` and `GET /api/report/[id]` run the real stages end to end
[PLAN §3, §5.7b].

Exists [LANE]: routes, job model with 30 s lease, diagnostics, per-IP hourly fixed-window limiter,
daily breaker (`JUDGING_WEEK_RESERVE` default 1000), typed `ApiError` codes, share routes, sanitizer.
Helius client, Stage 0 to 2, fixtures, pricing engine, graveyard and metrics, sampler (all committed). `defaultStages` are wired to the real stages (`37b6f88`). SOL per-buy and dodged counterfactuals landed (`afd7a41`, `92e5a8a`, D-019 and D-021).

Remains:
1. [x] (done, `37b6f88`, review fixes `2ac0a78` `0652efa`) Wiring: plug real stages into `defaultStages`: classify, fetch history (cap `HISTORY_TX_CAP` 5000
   oldest first [D-013]), normalize, price (150-call pricing budget [PLAN §8 risk 16]), metrics,
   punchlines input, percentile lookup.
2. Stage 1b CoinGecko wallet-trades view for the percentile basis of the user's wallet, 25-call cap,
   `truncated` rule [D-010, PLAN §4.3].
3. Fallback chain: Helius getTransactionsForAddress, then `getSignaturesForAddress` plus `getTransaction`
   capped at 500, then CoinGecko trades mode with caveat [D-011]. (The CoinGecko-only step is removed, D-019 `536690c`.)
4. Decide and implement the lane's open questions (section 7a): cached reports through `POST /start` in
   Vercel memory mode; breaker gates new starts only; finished-report TTL; budget constant.
5. [x] Port `lib/clients/clients.test.ts` "helius client" block off the old stub. (done, `e04d2ad`, 7 to 7 tests)
6. Retire `lib/api/not-implemented.test.ts` (T7).
7. Route integration tests (T5) and a fallback-chain test.
8. `maxDuration` per route: `/step` is 60 s today; [HOST] says Hobby allows up to 300 s with fluid
   compute. Keep 60 as the design (progress honesty, 3 req/s limiter); do not raise without a reason.
9. Resolve open Helius questions: `removed_by_other` events (recommend keep as "other", count only);
   restrict Parsed Events labels to wallet-signed transactions only if call count on a dense wallet
   exceeds the pricing budget (measure first).
10. tsconfig target ES2017 vs ES2020: raise to ES2020 only if a stage needs it; any tsconfig change is a
    reported decision, never done to silence a check [Global rules].

Owns: `lib/report/**`, `lib/clients/**`, `lib/events/**`, `lib/pricing/**`, `lib/metrics/**`,
`app/api/**`, `tests/lib/**`, `tests/app/api/**`, `fixtures/helius/**`, `fixtures/coingecko/**`.
Depends on: tonight's four lanes committed. A for demo loading.
Exit gate: `pnpm typecheck` and `pnpm test` with count diff; a live run on the two retail wallets with
`SMOKE_LIVE=1` showing diagnostics (calls, credits, stage ms); `/code-review` on the wiring diff;
orchestrator reads one report JSON and checks three numbers by hand against the spec worked examples.
Target: wiring merged Dec 4, live on two wallets Dec 5.
Size: L. AWS: tests no; long live runs can go to AWS.

### C. Frontend report page and states
Goal: `/` landing, `/w/[address]` poll loop with per-stage progress, 7 slides (`docs/design/screens.md`, `bdc6e1c`), every state in
`docs/design/slides.md` §6, mobile first at 375 px [CLAUDE].

Exists: `components/slides/**`, `lib/slides/**`, `lib/content/**`, `app/s/`, `app/w/[address]/page.tsx`,
`?demo=1` mock deck, StoryShell, punchline engine (`fd140b8`). Wallet connect chip (`d667348`). Motion primitives in progress (`motion-primitives`, spec `ae751fe`).

Remains:
1. [x] (done, `d667348`, landing layout `030f24c`, connect click and mobile links `3eab028`, example-wallet link `d3f749a`) Landing: paste field, example addresses (the two retail wallets plus baked demos), invalid-input
   error, connect button.
2. [x] (done, `d667348`, progress keys `2ac0a78`) Poll loop on `/w/[address]`: start, call `/step` until done, honour `retryAfterMs`, stream slides as
   stages finish (target first slide under 20 s p50 warm [PLAN §5.7c]).
3. Per-stage progress copy from `docs/content/slides-copy.md`.
4. Error states per typed code (one plain sentence plus retry), partial banner from `coverage`, empty
   state ("No 2026 activity"), sharing-off, breaker message, busy message.
5. Provenance drawer (shadcn Sheet at every width [D-012]) populated from the report's provenance map.
6. [~] (placeholder hidden on baked reports in production `731b76e`, not yet deployed; real artifact pending `sampler-run-300`) Percentile slide with method panel from the artifact; hidden when absent.
7. [x] (done, `d667348`, `3eab028`; Phantom real-browser check still open under E.1) Connect chip on the report page: shows the address, one tap to run the report for it; read only.
8. Demo mode with baked reports, so `/w/<demo>` never calls a provider.
9. [~] (`a11y-parts` wip `12763d6`) Accessibility pass: AA contrast, keyboard deck navigation, `prefers-reduced-motion`, alt text on the
   card [PLAN §11].
10. Slides render tests with `renderToStaticMarkup` (T5); attribution test.

Owns: `app/page.tsx`, `app/w/**`, `app/s/**`, `app/layout.tsx`, `app/globals.css`, `components/**`,
`lib/slides/**`, `lib/content/**`, `tests/components/**`, `tests/app/**` (pages only).
Depends on: B (real report shape), A (demo reports), D (tokens, fonts).
Exit gate: `pnpm test` render suites; orchestrator opens the page in a browser at 375 px and 1280 px for
the baked demo and a live wallet and reviews screenshots; keyboard-only walk through all slides;
Lighthouse accessibility check not below 90 (target is a proposal, not a source figure).
Target: shell with real data Dec 5, all states Dec 8, mobile and a11y pass Dec 10.
Size: L. AWS: no (browser work stays local).

### D. Design and share card
Goal: the look in `docs/design/slides.md` shipped, plus the card, icons and README screenshots.

Exists: design spec, palette (gain `#38BDF8`, loss `#FB923C`, graveyard `#B4A99A`), fonts Option A
Bricolage Grotesque 700 + Geist, Option B Space Grotesk + Inter [D-012]; slides-ui lane applied them (`fd140b8`); tokens, Bricolage static fonts and re-skinned parts in progress (`style-tokens`, `e6e292e` landed first part, D-020).

Remains:
1. [~] (first version `0ea261e`, font-safe `9a29501`; re-skin wip `a5c4c40`) OG share card with `next/og` `ImageResponse`, 1200x630 only in release 1 [D-012], from the stored
   share payload, "Data by CoinGecko" inside the image, truncated address, bundled fallback font for
   non-Latin symbols [PLAN §5.6, §11]. Bundle limit 500 KB including fonts [HOST]: measure on day one.
2. Font rendering check: render numerals on the card with Option A; if numerals look uneven, switch to
   Option B (decision already pre-made [D-012]).
3. `opengraph-image` and `twitter-image` routes for `/s/[shareId]`, plus a download route for the PNG.
4. Favicon and app icons, site title, meta tags, social defaults.
5. 2 to 4 README screenshots or GIFs from the deployed app (and a short GIF of the story flow); stored
   in `docs/media/`, small files.
6. Card variants: dark only in release 1 [D-012]; story format 1080x1920 is Could.
7. Thumbnail for the demo video.

Owns: `app/s/**` (OG files only: `opengraph-image.tsx`, `twitter-image.tsx`), `app/api/share/**/card*`,
`components/card/**`, `public/**`, `docs/media/**`, `lib/api/share-card.ts`, `tests/components/card/**`.
Depends on: B (share payload), F (deploy for unfurl test).
Exit gate: fetch `/s/<id>/opengraph-image` returns 1200x630 PNG under size limit; test asserts the
attribution string in the card output; orchestrator checks an X card validator or equivalent preview
and views the PNG with the Read tool; unfurl check on the deployed URL.
Target: first OG image in the skeleton deploy Dec 3; final card Dec 9.
Size: M. AWS: no.

### E. Wallet and Solana
Goal: Solana is a meaningful part of the product and the README says exactly how [LIST].

Exists: read-only Wallet Standard connect, 8 tests [D-013]. Helius is onchain data.

Remains:
1. Connect works with Phantom in a real browser; test on mobile browser without extension falls back to
   paste (D-013).
2. "How Solana is used" README section: Helius `getTransactionsForAddress`, Parsed Events, wallet
   connect, token mints, optional mint (H writes, E supplies facts).
3. cNFT mint go/no-go on Dec 10 [D-011] (spike done, conditional go: `c05417d` `b10f469`, `docs/research/cnft-spike.md`): go only if every Must is green. Default design: Metaplex Core
   asset on devnet, user-signed, no server key, button only when connected, a script prepares a devnet
   wallet [PLAN §5.7]. If no-go, README says "next".
4. If go: `lib/mint/**`, button, devnet explorer link, test with a fake wallet signer; `NEXT_PUBLIC_SOLANA_CLUSTER`.

Owns: `lib/wallet/**`, `components/wallet/**`, `lib/mint/**`, `components/mint/**`, `tests/lib/wallet/**`.
Depends on: C for placement. Exit gate: tests green; orchestrator or cube connects Phantom on the
deployed URL and a screenshot shows the address chip; for mint, a devnet signature is shown in an
explorer. Target: connect verified Dec 6; go/no-go Dec 10; mint Dec 12 only if go.
Size: S (connect), M (mint). AWS: no.

### F. Infra and deploy
Goal: a live Vercel app with Redis by Dec 3 and a green production smoke on every later deploy [D-011].

Exists: Next.js scaffold, `.env.example`, `.gitignore`, public GitHub remote (D-017), Vercel project linked with Upstash (`8c8cdbc`).

Remains:
1. [x] (done, `6830b12`, D-017) GitHub repo (subagent, only when cube asks [VIS]); decide visibility (public from day one is
   expected; judges need a public repo [LIST]); history secret scan before public.
2. [x] (`deploy-env`; project linked `8c8cdbc`, `DAILY_HELIUS_CALL_BUDGET` set on Vercel Production, seen in `vercel env ls` on Dec 2; smoke:prod 10/10 on `1cec598`) Vercel project linked to the repo; env vars set in Vercel only: `COINGECKO_API_KEY`, `HELIUS_API_KEY`,
   Upstash pair, `NEXT_PUBLIC_SITE_URL`, limiter and breaker constants.
3. [x] Upstash via Marketplace (A item 1). (done, `8c8cdbc`)
4. [x] (done, `8c8cdbc`, live at https://solana-wrapped-rosy.vercel.app) Skeleton deploy by Dec 3: landing, `/api/report/start` and `/step` with Redis, one OG image.
5. Hobby plan wording: [HOST] did not find commercial or hackathon-use wording; confirm before the
   judging week, because a plan suspension would take the live URL down. Fallback: Pro (cost, cube's call).
6. Domain: default `*.vercel.app` is enough; custom domain optional, cube's call.
7. [x] (done, `8c8cdbc`, demo jobs and unknown-card checks `78286d4`) Production smoke script (`scripts/smoke-prod.ts`): start, step loop, report, share, OG.
8. Preview deploys per branch for QA; deploy protection must be off for the production URL (judges are
   anonymous). Production alias confirmed open anonymously (`8c8cdbc`); per-deployment URLs stay behind login on purpose.
9. Rollback plan: keep the last green deployment id in STATUS; promote on failure.
10. Observability: one JSON log line per job (exists); Vercel log drain not needed.

Owns: `vercel.json`, `scripts/smoke-prod.ts`, `.github/workflows/**` (if CI is added; GitHub Actions
minutes cost money, no blind reruns [Global rules]), `.env.example` (single writer: F).
Depends on: cube (GitHub target, Upstash account), A, B skeleton. Exit gate: orchestrator curls the live
URL for `/`, `/api/report/start` with a demo wallet, and the OG route; `vercel` deployment state READY;
no secret in the build log. Target: skeleton Dec 3, stable Dec 9, final Dec 13.
Size: M. AWS: no (Vercel is remote already).

### G. Testing and quality
Goal: gates stay honest; nothing "green" that is only skipped or mocked [Global rules].

Exists: 73 files / 640 tests at the test audit (`252211c`, `docs/research/test-audit.md`); top-10 audit tests added (`45a86f9`); fixtures from real probes.

Remains:
1. [x] (done, `252211c`, `docs/research/test-audit.md`) Baseline: record per-suite test counts after tonight's commits (`pnpm test` with reporter output saved
   to the scratchpad); every later sweep diffs against it.
2. Contract tests per client against recorded fixtures [PLAN §6.2]; plus one live paid smoke for any
   endpoint or param renamed (`pnpm smoke`), since mocks hide renames.
3. Eng review follow-ups T1 to T7 and the six coverage gaps in [PLAN §6.5]: fallback chain, history cap,
   cache atomics, route integration, share derive, slides render, connect reads address only.
4. Red-first discipline: each new regression test is shown failing for the right reason.
5. `/code-review` on the wiring diff and once on the final tree (opus, single instance).
6. Secret scan (grep for key prefixes and for the actual key values loaded from `.env` without printing
   them) on the tree and on `git log -p`, before the repo is public and before submit.
7. Typecheck is a separate gate from tests; both reported with `pwd` and branch.
8. Heavy commands wrapped with `lockf -k /tmp/orca-heavy.lock`; full gates on AWS when reachable.
9. Fresh-clone README test (agent with no repo context follows the README).
10. Judging-week monitor: one daily check of the live URL on a demo wallet and on a fresh wallet.

Owns: `tests/**` (shared with lanes by subfolder), `scripts/smoke*.ts`, `vitest.config.*`.
Does not own source files; bug fixes go back to the owning lane. Depends on: all. Exit gate: orchestrator
runs the five gates itself. Target: baseline Dec 2, gates every day, final Dec 13.
Size: M spread over the window. AWS: yes for full gates and live smoke (waits for access).

### H. Docs
Goal: a judge can run the app, and the CoinGecko team can read why both providers were needed.

Exists: `docs/research/why-both.md` v3 (`3d5adb7`), plan, specs, copy, design (style, motion, UX flows, screens, copy audit), judge-facing `README.md` draft (`6c61efb`, claims verified `28f5774`), docs scrub `8ee49be`.

Remains:
1. README for judges: what it is (no "first Wrapped" pitch [VIS]), setup with exact commands, `.env.example`
   explained, running with only the CoinGecko key, optional Helius and Redis, "How CoinGecko API is used"
   (endpoints and why, from why-both), "How Solana is used", fallback mode, percentile method link,
   screenshots (2 to 4), demo video link, "New from Dec 1", testing, license. Attribution text per the
   verified wording.
2. [~] (`why-both-live`; v3 `3d5adb7`, live-run figures `c91c77e`, compare-coverage script and evidence `4cf838e`; sampler numbers pending) why-both v3: replace estimates with measured numbers from diagnostics and the sampler run: calls,
   credits, cache hit rates, coverage deltas, per-stage ms. Keep D-009 wording (partial, not zero).
   Deliverable for the CoinGecko API team [VIS, CLAUDE].
3. `docs/research/` follow-ups: credit cost per endpoint once cube reads the dashboard.
4. DECISIONS entries for every decision in section 7a once taken; STATUS updated each turn that moves
   something [CLAUDE].
5. VISION append for every cube input in the same turn [CLAUDE].
6. Refresh `CLAUDE.md` data facts only where a new probe changes them.
7. Source-of-truth cleanup: plan names (`scripts/sample/`, `data/percentile/2026-12-XX.json`) differ from
   what the lanes created (`scripts/sample-wallets.ts`, `data/percentile-sample.json`); pick the real
   names and fix the plan and README.

Owns: `README.md`, `docs/**` (except `docs/VISION.md` and `docs/DECISIONS.md`, written only by the
orchestrator), `docs/media/**` shared with D. Depends on: B and K for numbers, I for the video link.
Exit gate: a fresh agent follows the README from a clean clone and reaches a report; link check on every
URL; the README contains the two required section titles exactly [LIST]. Target: first README draft Dec 7,
why-both v3 Dec 12, final Dec 13. Size: M. AWS: no.

### I. Demo video
Goal: under 3 minutes, a clear story for a judge new to crypto [LIST: "Design and demo", track lens].

Exists: slide copy, punchlines, design spec, demo video plan (`f6204eb`, `docs/plans/demo-video.md`). Nothing recorded.

Remains:
1. [x] (done, `f6204eb`; final tune Dec 9) Script (about 2:30 to leave margin): hook with a graveyard or counterfactual line, paste a baked demo
   wallet then a live wallet, show the percentile method panel, share card, connect, one beat on "why both
   APIs" and the credit numbers, close with attribution. No "first Wrapped".
2. [x] (done, `f6204eb`) Storyboard with shot list and on-screen text; record at 1920x1080 on the deployed URL.
3. Recording on a clean browser profile, no secrets on screen (never show `.env`, dashboard keys).
4. Voice-over or captions; captions are required for a silent viewer (burned in).
5. Hosting: YouTube unlisted or Loom, "viewable by anyone with the link" [LIST]; test in a logged-out
   browser.
6. Rehearsal Dec 12, recording Dec 13, re-record buffer Dec 14.
7. Optional: build-in-public posts on X tagging the sponsors (Should [PLAN §2]).

Owns: `docs/media/video/**` (script, storyboard, captions file); large video files stay out of the repo.
Depends on: C, D, F stable (feature freeze Dec 11), K for the real percentile, A baked reports.
Exit gate: the orchestrator watches the exported file for length (under 3:00 by `ffprobe`), checks that
no key appears in frames sampled with ffmpeg, and opens the hosted link logged out. Target: script Dec 9,
record Dec 13. Size: M. AWS: no.

### J. Submission
Goal: the Earn form is filled and verified with time to spare.

Facts [LIST, KIT, CTX]: the Earn listing page does not print a deadline; the Builder Kit says submit
before Dec 15 2026, 23:59 UTC; results Dec 22; the complimentary Analyst key form closes Dec 12 23:59 UTC
(not needed, our key exists); Analyst access ends Dec 31. The exact form fields are only visible after
login on Earn: unverified. Expected fields from the listing: live app link, public repo, demo video link,
README content.

Remains:
1. Cube opens the Earn submit form once on Dec 3 to read the real field list (the one thing no agent can
   see); the orchestrator records it in `docs/research/earn-submission.md`.
2. [x] (done, `da5b013`, file is `docs/plans/submission.md`) Draft all form text (short description, how CoinGecko is used, how Solana is used) in
   `docs/plans/submission-draft.md` by Dec 12 so pasting is mechanical.
3. Pre-flight on Dec 14: repo public, default branch has the final commit, live URL green, video link
   works logged out, README links work, secret scan clean, teammate or team info matches cube.
4. Submit on Dec 14 (buffer Dec 15). Keep a screenshot of the confirmation.
5. Dec 15 to Dec 22: keep the app up and the breaker reserve intact for judging.

Owns: `docs/research/earn-submission.md`, `docs/plans/submission-draft.md`. Depends on: everything.
Exit gate: confirmation screen from cube, URLs reopened in a logged-out browser. Target: Dec 14.
Size: S. AWS: no. Needs cube.

### K. Percentile sample
Goal: a real, inspectable sample of about 1,000 active wallets, method published [PLAN §4, D-010, D-012].

Exists: resumable sampler with disk cache, daily-cap ledger and kept target (`4369689`, `scripts/sample-wallets.ts`, gated by `SAMPLE_LIVE=1`), placeholder
`data/percentile-sample.json` with method "placeholder", spec with bot rules B1 to B3 and the 10-trade
floor, call budget at 3 req/s (`SAMPLE_RPS`). Plan call estimate: about 3,000 filter probes plus up to
25,000 trade calls plus discovery, about 28,000 to 30,000 in total [PLAN §4.4].

Remains:
1. [x] (done, `4369689`, `docs/research/sampler-measurements.md`) Day-3 measurements before any big run: pool-trades paging depth, rate-limit ramp test, 100-call credit
   slice and cube's dashboard read, the 25-call cap hit rate and token-death call count [D-010].
2. Decision gate Dec 3 [D-011]: AWS reachable (cube started the instance, GitHub remote exists, project
   set up, `.env` on the server) means run there; otherwise run smaller locally.
3. [~] (`sampler-run-300`, local-small fallback running) Full run on AWS: resumable, cache by request key on disk, target about 1,000 kept wallets, started
   Dec 5 (plan day 4), finished by Dec 7. Local-small fallback: 300 to 500 wallets on the laptop behind
   `lockf`, about 3 req/s, run in background with logs to a file; the real count is stated everywhere
   [PLAN §8 risk 13].
4. Artifact: sorted per-metric arrays, `sampleSetSha256`, thresholds, counts of kept, dropped as bots and
   truncated, collection date, script git SHA; never the addresses [D-012]. Replace the placeholder file;
   the UI refuses `method: "placeholder"` in production.
5. UI shows the method (section "How the UI shows the method" below) and the wording "more than X% of N
   sampled active wallets".
6. Stop rule: the sampler stops before the daily quota is exhausted so the judging week keeps headroom
   [PLAN §5.7c]. Daily quota is unknown until cube reads the dashboard.
7. Warm the shared cache with the top sample tokens' candles (A item 7).

How the UI shows the method: slide line "More than X% of N sampled wallets" with an info button; the Sheet
lists collection date, how addresses were found (pool trades, `tx_from_address`), bot filter, the 25-call
cap and truncation rule, metric definitions, limits ("active wallets only, CoinGecko-visible trades"),
and a link to the JSON in the repo [PLAN §4.6, spec §4.5]. Fields come from the artifact only.

Owns: `scripts/sample-wallets.ts` (and `scripts/sample/**` if split), `data/percentile-sample.json`,
`lib/report/percentile/**`, `tests/scripts/**`, `tests/lib/report/percentile/**`.
Depends on: B pricing and metrics, cube (AWS, dashboard). Exit gate: orchestrator re-derives three
percentile values from the arrays by hand, checks the hash against the cache address list, confirms zero
addresses in the committed file, and checks call counts against the budget table. Target: measurements
Dec 4, run Dec 5 to Dec 7, artifact committed Dec 8. Size: L. AWS: yes (primary); local-small fallback.

### L. Operations
Goal: a daily rhythm that keeps lanes unblocked and the date honest.

Cadence (orchestrator):
- Morning: read STATUS, verify yesterday's lane outputs through an independent path, merge or reject, brief
  the day's lanes from section 5, update STATUS "Now" and "Waiting on cube".
- Evening: gates, STATUS, KB drop for any learning worth keeping, VISION append for new cube input.
- A worker past about 150 calls or 100k context reports and is replaced with a handoff [Global rules].
- One commit per verified lane. No commit without cube's explicit ask in worker prompts; the orchestrator
  commits after verification [CLAUDE].

Milestones: skeleton deploy Dec 3; sampler decision Dec 3; wiring Dec 4 to 5; percentile artifact Dec 8;
share card Dec 9; cNFT go/no-go Dec 10; feature freeze Dec 11; final QA Dec 12 to 13; submit Dec 14;
Dec 15 buffer with hard stop 23:59 UTC (target done by 12:00 UTC) [PLAN §7, D-011].

Freeze rules (Dec 11): no new features; bug fixes and docs only; re-bake demo reports; final tune of
thresholds is allowed only before Dec 8 (plan day 6 tuning moved earlier, see section 4).

Owns: `docs/STATUS.md` (orchestrator), `docs/DECISIONS.md` (orchestrator). Exit gate: STATUS reflects
reality at each day's end. Size: ongoing. AWS: no.

## 3. Dependency graph

Plain-text order. "X > Y" means X blocks Y.

1. Tonight's lanes committed (job-pipeline, helius-stage, pricing-engine, graveyard-metrics, slides-ui)
   > B wiring > C live report page > everything that needs a real report (A bake, D card payload, I video).
2. cube provides: GitHub target, own wallet, dashboard credit read, AWS start. GitHub remote > F Vercel
   link > skeleton deploy > Redis command measurement (A3) > K go/no-go on Upstash limits.
3. K measurements (pool trades paging, credit slice) > K full run > K artifact > percentile slide live >
   demo video (needs the real percentile on screen).
4. A baked reports (needs B live) > C demo mode > I recording and README screenshots.
5. D font check > D card > F unfurl test > J submission checks.
6. G baseline (after commits) > every lane's gate.
7. Feature freeze Dec 11 > H final README and why-both v3 > I final recording > J pre-flight > submit.
8. E cNFT depends on all Must green at Dec 10; it blocks nothing else.

Critical path to submission (any slip here moves submit day):
1. Verify and commit tonight's five lanes, then B wiring (real stages in the job) by Dec 5.
2. GitHub remote + Vercel skeleton + Upstash by Dec 3 (needs cube's answers; Redis limits unknown).
3. Percentile artifact: measurements Dec 4, run Dec 5 to Dec 7 on AWS or smaller local, committed Dec 8
   (needs AWS access or accepts a smaller sample).
4. Share card and unfurl on the deployed URL by Dec 9.
5. Demo video: freeze Dec 11, record Dec 13, hosted and tested logged out Dec 14.

Off the critical path: cNFT, Should items (airdrops, fees, cross-check line, venue slide), archetype slide,
wallet compare, build-in-public posts.

## 4. Timeline Dec 2 to Dec 15

The plan's day 6 tuning (Dec 7) is moved to Dec 6 so thresholds are fixed before the sampler artifact is
built. Machines: L = local (this laptop, heavy commands behind `lockf -k /tmp/orca-heavy.lock`),
A = AWS dev server (only once cube starts it and the prerequisites hold; each AWS lane has a local-small
fallback in section 5).

| Date | What ships | Lanes in parallel | Gate for the day |
|---|---|---|---|
| Dec 2 (Wed) | Tonight's five lanes verified and committed; test baseline recorded; wiring brief out; Builder Kit and attribution wording check (cube or orchestrator opens the brand guide); Dec 3 questions put to cube | L: verify lanes, G baseline, B wiring starts (stages into job), C landing + poll loop skeleton, H README outline, I script outline | `pnpm typecheck` and `pnpm test` with per-suite count diff, secret grep 0 |
| Dec 3 (Thu) | Skeleton deploy: step route + Redis + one OG image; Upstash limits and env names confirmed; AWS decision; Earn form field list captured | L: F deploy, D OG skeleton, A Redis, B wiring continues, K measurement scripts. A: only if reachable | Live URL returns 200 on `/` and runs one demo wallet; Redis commands per job measured; GitHub remote exists |
| Dec 4 (Fri) | Wiring merged: real stages in the job; fallback chain; client test port; K measurements (paging, 100-call credit slice, cap hit rate); cube reads dashboard | L: B, G contract tests, K 20-wallet dry run. A: ramp test if reachable | Live run on both retail wallets with diagnostics; gates green |
| Dec 5 (Sat) | Real report end to end locally and on Vercel; sampler full run starts | L: C slides with real data, A bake v1 (2 wallets), D font check. A: K sampler run (or L-small) | Orchestrator checks three numbers by hand; sampler log shows resume works |
| Dec 6 (Sun) | Threshold tuning on 5 to 10 real wallets (death threshold, bot filter, counterfactual floors) decided and recorded; connect verified with Phantom; error states | L: C states, E connect check, B tuning, G route integration tests. A: sampler continues | DECISIONS entry for thresholds; all state screenshots reviewed |
| Dec 7 (Mon) | README draft 1; provenance drawers on every number; Should items only if all Must items above are green; sampler finishing | L: C drawers, H README, Should lane (airdrops, fees) optional. A: sampler | README names both required sections; provenance test passes |
| Dec 8 (Tue) | Percentile artifact committed; percentile slide and method panel live; placeholder refused in production | L: K artifact build and check, C percentile slide, G | Orchestrator re-derives 3 percentile values; no addresses in artifact |
| Dec 9 (Wed) | Share card final, share page, unfurl on X preview; deploy preview with Redis; demo script final | L: D card, F deploy, I script | Card PNG viewed; unfurl works on the deployed URL |
| Dec 10 (Thu) | Mobile pass at 375 px; a11y pass; cNFT go/no-go (go only if every Must is green) | L: C mobile, a11y, G full gates; E mint spike only if go | Written go/no-go in DECISIONS; Must list all green or listed gaps |
| Dec 11 (Fri) | Feature freeze. Re-bake demo reports. Final thresholds frozen. | L: A bake final, G full gates (AWS if reachable), bug fixes only | STATUS records the freeze; `pnpm demo:bake` outputs committed |
| Dec 12 (Sat) | README final; why-both v3 with real numbers; submission draft; video rehearsal; (mint only if go) | L: H, J draft, I rehearse, E mint if go | Fresh-agent README run from a clean clone succeeds |
| Dec 13 (Sun) | Video recorded and hosted; production smoke on 3 wallets including cube's; secret scan on tree and history | L: I, F prod smoke, G | `pnpm smoke` with `SMOKE_LIVE=1` passes; video under 3:00; link works logged out |
| Dec 14 (Mon) | Pre-flight and submit on Earn | L: J, one QA agent | Confirmation screenshot; repo public; links verified |
| Dec 15 (Tue) | Reserve only. Hard stop 23:59 UTC; plan to be done by 12:00 UTC. Judging-week monitor starts | none | Submitted |

After Dec 15: keep the app up through Dec 22 (results); daily check of one demo and one fresh wallet; the
breaker reserve (`JUDGING_WEEK_RESERVE`) stays on.

## 5. Parallel lane map

Machine column: L local, A AWS (only once reachable; fallback in notes). Earliest start is the first
moment the lane's inputs exist.

| Lane | Owned paths | Inputs (docs) | Outputs | Gate | Machine | Earliest start |
|---|---|---|---|---|---|---|
| verify-and-commit (orchestrator) | none (git by orchestrator) | tonight's lane reports | five commits, baseline counts | typecheck, test count diff, secret grep | L | Dec 1 night |
| wiring | `lib/report/**`, `lib/clients/**`, `app/api/**`, `tests/lib/**` | plan §3, §5.7b, D-010, D-011, D-013, lane reports | real stages in job, fallback chain, ported client test | tests + live run on 2 wallets + `/code-review` | L (live runs may go to A) | Dec 2 |
| ui-states | `app/page.tsx`, `app/w/**`, `components/**`, `lib/slides/**`, `tests/components/**` | `docs/design/slides.md`, `docs/content/slides-copy.md`, wiring types | landing, poll loop, states, drawers | render tests + screenshots at 375 and 1280 | L | Dec 2 |
| og-card | `app/s/**` OG files, `components/card/**`, `public/**`, `docs/media/**` | design spec §4, D-012, [HOST] bundle limit | OG route, download route, icons, screenshots | 1200x630 PNG, attribution test, unfurl | L | Dec 3 |
| deploy | `vercel.json`, `scripts/smoke-prod.ts`, `.env.example`, `.github/**` | [HOST], plan §5.3, §5.4, D-011 | live skeleton, Redis, prod smoke | live URL checks | L (remote services) | Dec 3, needs cube answers |
| cache-bake | `lib/cache/**`, `scripts/demo-bake.ts`, `fixtures/report/**`, `data/seed/**` | plan §5.3, §5.7c, D-011 | Redis measured, `pnpm demo:bake`, seed | cache tests + double bake diff | L; bake and warm-up on A with 2-wallet local fallback | Dec 3 (bake after wiring Dec 5) |
| sampler-measure | `scripts/sample-wallets.ts`, `tests/scripts/**` | spec graveyard-totals-percentile §4, §5 | paging depth, rate ramp, credit slice, cap hit rate | numbers recorded in `docs/research/` | L small, then A | Dec 3 |
| sampler-run | `data/percentile-sample.json`, `lib/report/percentile/**` | measurements, D-005, D-010, D-012 | committed artifact | hand re-derivation, no addresses, count budget | A primary; L-small fallback (300 to 500 wallets) | Dec 5 |
| wallet-solana | `lib/wallet/**`, `components/wallet/**`, `lib/mint/**` | D-013, plan §5.7 | connect verified, mint if go | tests + Phantom screenshot | L | Dec 2 (mint Dec 10) |
| docs-readme | `README.md`, `docs/research/**`, `docs/media/**` | plan §7 checklist, [LIST], why-both v2 | README, why-both v3 | fresh-agent clean-clone run | L | Dec 2 outline, Dec 7 draft |
| test-quality | `tests/**` (by subfolder), `scripts/smoke*.ts` | plan §6, eng T1 to T7 | baseline, contract and integration tests, secret scan | five gates by orchestrator | L; full gates on A | Dec 2 |
| video | `docs/media/video/**` | slide copy, plan §2 | script, storyboard, captions, hosted video | ffprobe length, frame secret check, logged-out link | L | Dec 9 script, Dec 13 record |
| submission | `docs/research/earn-submission.md`, `docs/plans/submission-draft.md` | [LIST], [KIT], cube's form read | field list, draft text, pre-flight | cube confirmation | L | Dec 3 field list, Dec 12 draft |
| final-review | none (read only) | whole tree | one opus adversarial pass | findings triaged by orchestrator | L | Dec 13 |

AWS prerequisites (all four must hold before any AWS lane starts): (1) cube starts the instance (the
orchestrator may not start EC2 [Global rules]); (2) a GitHub remote exists, created only when cube asks
[VIS]; (3) the project is set up in Orca on the server; (4) `.env` with keys lives on the server only,
never in the repo. What runs there once reachable: sampler measurements and run, demo bake and cache
warm-up, full gates (`pnpm typecheck`, `pnpm test`, `pnpm build`), live smoke. Fallback for each:
sampler 300 to 500 wallets locally; bake 2 wallets locally; gates locally behind `lockf`; smoke local.
Orchestrator never sends keys over Orca messages; keys are placed by cube on the server.

## 6. Risks and mitigations

The plan's risks 1 to 16 [PLAN §8] stay in force. New or sharpened ones follow.

| # | Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|---|
| N1 | AWS unreachable (EC2 stopped, Orca runtime silent tonight [LANE]) | High | Medium to high: sampler timing | Dec 3 cutoff [D-011]; smaller local sampler (300 to 500 wallets, real count stated); long runs in the background with a log file; ask cube Dec 2 |
| N2 | No git remote, so no Vercel link, no AWS checkout, `/verify` cannot run [STATUS] (resolved: public repo `6830b12`, D-017) | High until cube answers | High: blocks F and AWS | Ask cube on Dec 2 for the GitHub target; subagent creates the repo; until then local gates by hand |
| N3 | Upstash free tier (500K commands per month, 10 MB request [HOST]) exhausted in judging week | Medium | High | Measure commands per job on Dec 3; limiter and breaker use few commands; baked reports and cached reports need no job; pay-as-you-go is the escape (cube's call) |
| N4 | Upstash env var names differ from the plan's guess [HOST] | Medium | Low | Adapter accepts both pairs; read real names on provisioning |
| N5 | Vercel step duration: lane set `/step` `maxDuration` 60 while [HOST] says Hobby allows 300 s with fluid compute | Low | Low | Keep 60; a step that needs more returns `retryAfterMs`. Recheck on the deployed project: the 300 s figure is "with fluid compute enabled", verify it is on |
| N6 | Hobby plan use terms for a hackathon project not stated [HOST] | Low | High (site down) | Read the terms before Dec 9; fallback Pro, cube's cost decision |
| N7 | CoinGecko budget during judging week (Dec 15 to 22): daily quota unknown; heavy or hostile wallets | Medium | High | `JUDGING_WEEK_RESERVE` default 1000 [LANE], per-IP limit, `HISTORY_TX_CAP`, demo wallets exempt; set the real daily number from the dashboard on Dec 4; sampler stops with headroom |
| N8 | Analyst key plan: access free until Dec 31 [KIT, LIST]; credits per call unknown; no headers | Medium | Medium | 100-call slice plus cube's dashboard read; diagnostics counts calls |
| N9 | Font rendering in `next/og` (uneven numerals; 500 KB bundle cap [HOST]) | Medium | Medium | Check Dec 3 on the skeleton; Option B fallback pre-decided [D-012]; subset fonts |
| N10 | Demo video overruns or cannot be re-recorded | Medium | High | Script at 2:30; rehearse Dec 12; record Dec 13; buffer Dec 14; use baked wallets for deterministic runs; captions on |
| N11 | Attribution wording wrong: [KIT] says "Data by Coingecko API", [CLAUDE] says "Data by CoinGecko" | Medium | Medium (could void "attributed wherever shown") | Read brand.coingecko.com/resources/attribution-guide on Dec 2; centralise in one constant used by `<Attribution />`, card, OG, README; one-line change |
| N12 | Placeholder percentile data ships by mistake | Low | Very high (fabrication rule) | UI and a test refuse `method: "placeholder"` outside dev; hidden-slide rule [PLAN §4.6] |
| N13 | Repo made public with a secret in history | Low | Very high | Secret scan of `git log -p` before first push, not just before submit; `.env` never staged; keys only in Vercel and on AWS |
| N14 | "Template with a new skin" disqualifier [LIST: not considered] | Low | High | README lists what is original (pipeline, counterfactuals, graveyard, percentile, why-both); demo shows it |
| N15 | Too many parallel lanes colliding on shared files (`lib/report/types.ts`, `package.json`) | Medium | Medium | Path ownership in section 5; single writers for shared files; orchestrator merges in order A, B, C, E, D, F |
| N16 | Orchestrator or worker context bloat over 14 days | Medium | Medium | One ticket per worker; handoff files; sessions per phase [Global rules] |
| N17 | Dec 11 freeze slips because the percentile or wiring slips | Medium | High | Cut order below; submit on Dec 14 with a smaller sample if needed |
| N18 | Timeline says form fields unknown | Medium | Low | cube reads the Earn form on Dec 3 |

Cut order if time runs short (never cut Must or why-both [D-011]): cNFT, wallet compare, archetype slide,
airdrops/fees slides, venue slide, story-format card, light card, build-in-public posts, then reduce
sample size (state the real count).

## 7. Open decisions

### 7a. The orchestrator can decide from VISION and DECISIONS (recommended answer, source)

1. Serve cached reports through `POST /start` in Vercel memory mode (no Redis)? Yes: serve cached and demo
   reports only, say sharing is off [D-011].
2. Set the 5000-call daily budget from the real dashboard quota on Dec 4? Yes, once cube reads it; until
   then the lane default stays [PLAN §5.7c, D-011].
3. TTL for finished reports: until the Dec 11 freeze plus judging week, i.e. no expiry on baked demo
   reports and a 7-day TTL for user reports, refreshed on access; share payloads 90 days [PLAN §5.5].
4. Breaker gates new starts only, demo and cached reports exempt: yes [D-011].
5. tsconfig target ES2017 vs ES2020: raise only if a stage needs it, and record it as a separate decision;
   never to silence a check [Global rules].
6. `removed_by_other` events: keep as "other", counted but not valued [helius-stage lane, spec event model].
7. Restrict Parsed Events labels to wallet-signed transactions: only if measured parser calls on the dense
   wallet exceed the pricing budget; otherwise keep full labels [PLAN §3].
8. Limiter type: the lane built a per-IP hourly fixed window, D-011 says token bucket. Accept the fixed
   window (simpler, atomic with `incr`, enough for abuse control); log it as an amendment to D-011.
9. Wording of attribution: use the guide's text once read; default string "Data by CoinGecko" until then,
   held in one constant [CLAUDE, KIT].
10. File names: adopt the lanes' names (`scripts/sample-wallets.ts`, `data/percentile-sample.json`) and
    fix the plan text [H item 7].
11. Cost-basis method: moving average (average cost), not FIFO [D-012, plan §9 item 4].
12. cNFT: devnet only; Metaplex Core default; go/no-go Dec 10 [D-011, PLAN §5.7].
13. Sampler fallback size if AWS is unreachable: 300 to 500 wallets, real count shown [PLAN §8 risk 13].
14. Where baked demos live: `fixtures/report/` committed JSON [lane tree, D-011].
15. Light card and story format: not in release 1 [D-012].
16. Second entry in another track: no; revisit only if Must is done by Dec 11 [PLAN §2 Could 4].
17. Hosting plan: Vercel Hobby until a terms problem appears [D-007, HOST].
18. Redis adapter env names: accept both pairs [HOST].

### 7b. Only cube can decide or provide (minimal)

1. GitHub target (personal account or org) and permission to create the repo now; public from day one?
   Blocks F, AWS, Vercel link. Needed Dec 2.
2. Start the AWS dev server and confirm access by Dec 3, or accept the smaller local sampler.
3. One or two of cube's own wallet addresses for demo and test (public data).
4. CoinGecko dashboard: credit delta for the 84 + 32 + 7 probe calls and the daily quota. Needed Dec 4.
5. Open the Earn submit form once (login needed) and paste back the field list. Needed Dec 3.
6. Spending: Vercel Pro or Upstash paid tier only if free limits fail (decide when measured, Dec 3 to Dec 9).
7. D-013 override, if any (peak-volume guard on onchain series only; 5000 oldest-first cap).
8. Who appears as the owner or team on the Earn entry (a real person must own it [CTX]).

## Contradictions found while writing (also in the final report)

1. [VIS] "go full force with a swarm in the aws" vs [D-005] and the orchestrator brief: AWS only after the
   plan passes review (it did) and after cube gives access (not yet). Treated as: plan unlocked, access
   still needed. VISION wins on intent; the AWS prerequisites in section 5 stand.
2. [D-011] says per-IP "token bucket"; the lane built a fixed-window limiter. Small; amend D-011.
3. [PLAN §5.2, §8 risk 5] "each step under 10 s" and [PLAN] "Vercel limits unknown" vs [HOST] Hobby max
   300 s; lane set `/step` `maxDuration` 60. Not a conflict in behaviour; the plan text is stale.
4. Attribution wording: [KIT] "Data by Coingecko API", [CLAUDE] and [PLAN §5.5] "Data by CoinGecko",
   [LIST] "follow the guide". Resolved: D-015 ("Powered by CoinGecko API" plus logo).
5. [PLAN §5.4] guesses `KV_REST_API_*`; [HOST] says the integration's names are not stated and
   `UPSTASH_REDIS_REST_*` is likely. `.env.example` should list both.
6. [PLAN §4.5, §5.1] names `scripts/sample/` and `data/percentile/2026-12-XX.json`; lanes created
   `scripts/sample-wallets.ts` and `data/percentile-sample.json`.
7. [PLAN §7] puts threshold tuning on Dec 7, after the sampler starts (Dec 5); thresholds affect the
   sample metrics, so this map moves tuning to Dec 6 and flags that the sampler's death-rule inputs must
   be frozen before the full run.
8. [PLAN §7] schedules the README on Dec 12; the listing requires screenshots from the deployed app, so
   README draft starts Dec 7 here.
9. [CTX] says CoinGecko trades need `from` and `to` together; probes show otherwise [CLAUDE corrected].
   [CTX] also says `@solana/wallet-adapter-react`; [D-007] rules it out. Historical only.
10. [PLAN §9] and [VIS] differ on whether the Helius key existed; resolved (key is in `.env`).
11. Tonight's lane note says "baked demo reports are not loaded by any route yet"; [D-011] and
    [PLAN §5.7c] require instant demo loading. Fixed: routes load them since `37b6f88` (A5).

## 8. Sources

Repo files read: `docs/VISION.md`, `CLAUDE.md`, `docs/DECISIONS.md` (D-001 to D-013), `docs/STATUS.md`,
`CONTEXT.md`, `docs/plans/2026-12-01-mvp-plan.md` (sections 2, 3 headings, 4, 5.2 to 5.8, 6.4, 7, 8, 9,
11, and the eng review: tasks, parallelization, decision ledger), `docs/research/hosting-limits-2026-12-01.md`.
Headings only: `docs/specs/*.md`, `docs/content/*.md`, `docs/design/slides.md`. Not read in detail:
`docs/research/why-both.md` (known from STATUS: v2, 188 lines), the probe reports.

Online, fetched Dec 1 2026 with WebFetch (summaries from a small model, not raw pages):
- https://superteam.fun/earn/listing/long-tail-consumer-apps-with-coingecko-data (submission requirements,
  README contents, judging, Dec 12 key-form deadline, Dec 22 results). The page printed no submit
  deadline.
- https://faint-thicket-5vqq.here.now/ (Builder Kit: submit before Dec 15 23:59 UTC, "Data by Coingecko API",
  `COINGECKO_API_KEY`, `env.example`).

Unverified: the CoinGecko attribution guide text (brand.coingecko.com/resources/attribution-guide, not
fetched); the real Earn form fields (login required); Upstash env var names; Vercel Hobby hackathon-use
terms; CoinGecko credit cost per endpoint and daily quota; AWS instance state; the 90 percent Lighthouse
target (a proposal).
