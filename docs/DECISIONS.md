# Decisions

Short records, newest last. Each one: what, why, what it rules out. Reversals get a new entry that points
back; nothing is edited away.

## D-001 · 2026-12-01 · Standalone repo in `~/casa/solana-wrapped`, English throughout
**What.** This folder is the project repo. Not a subfolder of another project. All text in English.
**Why.** Hackathon rules want clearly new work from Dec 1; a clean repo makes that visible. Judges read
English. Setup conventions are borrowed from `~/casa/gary/old_code` (agents, rules, gitignore shape),
not code.
**Rules out.** Reusing circus-solana or gary code beyond generic config.

## D-002 · 2026-12-01 · CoinGecko + Helius together, with a "why both" analysis as a deliverable
**What.** Use CoinGecko for everything it can give (pricing, OHLCV history, token metadata, pool state,
wallet trades/PnL where coverage holds) and Helius for the Solana transaction truth CoinGecko can't
(complete per-wallet history, parsed swaps across all programs, airdrops, LP, transfers). Document each
Helius use in `docs/research/why-both.md` as feedback for the CoinGecko API team.
**Why.** cube's call: the most complete product, and the analysis itself can score. CoinGecko remains
core, which satisfies the rule.
**Rules out.** The earlier "CoinGecko-only vs Helius fallback" fork from `CONTEXT.md`. It's both, by design.
**Open.** The exact split waits on the probe results (`docs/research/coingecko-probe-*.md`,
`docs/research/helius-api.md`).

## D-003 · 2026-12-01 · Orchestrator + subagents working model
**What.** Main session (Fable) orchestrates: plans, briefs, answers, reviews, integrates. Subagents
execute. `plan-ceo-review` runs in a subagent with the orchestrator answering its questions from
`docs/VISION.md`. GitHub ops in a subagent. Tracking files: `docs/VISION.md`, `docs/DECISIONS.md`,
`docs/STATUS.md`.
**Why.** cube's instruction; keeps the orchestrator's context lean and the work parallel.
**Rules out.** The orchestrator doing volume work itself.

## D-004 · 2026-12-01 · Stack proposed, not locked
**What.** Proposal: Next.js 15 App Router, TypeScript strict, pnpm, Tailwind v4 + shadcn/ui, vitest,
`@solana/kit` + Wallet Standard, Vercel. Locked only after plan review.
**Why.** Known-good on this machine (`circus-solana`, `gary/old_code`); fastest path to a polished
consumer UI with OG share images.
**Rules out.** Nothing yet.

## D-005 · 2026-12-01 · AWS dev server only for reviewed plans
**What.** Long-running tasks (wallet sampling, OHLCV caching, heavy builds) run on cube's AWS dev
server, but only once the plan that needs them passed review. Until then everything stays local and small.
**Why.** cube's instruction: keep the MacBook free, don't burn remote resources on unreviewed work.

## D-006 · 2026-12-01 · The split: Helius is the transaction truth, CoinGecko is the price truth
**What.** Closes the open item in D-002.
- **Helius** (`getTransactionsForAddress` + Parsed Events) produces the wallet's complete 2026 activity:
  every swap as one event per transaction (aggregator routes included), pump.fun bonding-curve buys,
  airdrops, transfers, NFT/cNFT activity.
- **CoinGecko** produces every price and every market fact: per-token OHLCV with `before_timestamp`
  paging (cached per token and day), current prices, token metadata and `launchpad_details`, death date
  (last candle with volume above a threshold), pool and trending context, and the wallet sample for the
  percentile (pool trades → `tx_from_address` → wallet trades, no Helius credits spent on strangers).
- CoinGecko wallet trades / PnL / balances stay in as a **cross-check** surface and as the fallback when
  no Helius key is configured, with the coverage caveat shown.
**Why.** Probe facts (`docs/research/coingecko-probe-2026-12-01.md`): wallet trades carry 0 pump.fun
bonding-curve rows in 4,030 sampled, split multi-hop swaps into one row per pool with no aggregator
label, cap windows at 30 days, truncate balances at 50 and scope PnL to all-time. Helius research
(`docs/research/helius-api.md`): Enhanced Transactions is deprecated, `getTransactionsForAddress` gives
1,000 tx per call with time filters at 10 credits per 100 tx, but Helius has no historical prices, no
OHLCV, no liquidity history and no death signal. Each side covers the other's gap exactly.
**Rules out.** Building the trade list from CoinGecko wallet trades alone (would miss the long tail the
product is about). Using Helius prices (current only, top ~10k tokens) for anything historical.
**Open.** Helius facts are from docs, not probed; the Helius probe runs once `HELIUS_API_KEY` is in `.env`.
Credit cost per CoinGecko endpoint is unknown until cube reads the dashboard delta.

## D-007 · 2026-12-01 · Stack locked (closes D-004)
**What.** Next.js 16.x App Router, React 19.3, TypeScript strict, pnpm, Tailwind 4.3 + shadcn/ui
(new-york), vitest 5, zod for schemas, `server-only` for API clients, `@solana/kit` 8.4 + Wallet Standard
for connect, Vercel for hosting. Cache behind one interface: file adapter locally (`data/cache/`,
gitignored), Upstash Redis via the Vercel Marketplace in production, memory adapter for tests.
**Why.** The same package set runs on this machine in `circus-solana` (Next 16.4.1, React 19.3.0,
Tailwind 4.3.3, vitest 5.0.3, `@solana/kit` 8.4.0), so install and config risk is known. Nothing in the
plan needs a Next 15-only API. Plan §5.3 argues the cache choice; Upstash free-tier limits are checked
before day 3, with the memory adapter plus a committed SOL-candle seed as the fallback.
**Rules out.** Next.js 15, `@solana/wallet-adapter-react` (CONTEXT mention; CLAUDE.md and D-004 win),
Vercel Blob as the cache.

## D-008 · 2026-12-01 · Build starts now, in parallel with the plan reviews
**What.** On cube's go ("start building and comparing and going with everything") the scaffold, the
Helius probe with the CoinGecko comparison, the fixtures and the plan reviews run as parallel lanes.
Review amendments are applied on top of the skeleton. The percentile sampler on AWS stays gated by
D-005: it starts only after the plan passes review.
**Why.** The skeleton, cache, clients and fixtures are low-regret whatever the reviews change; waiting
would cost a day of a 15-day window. The sampler is the one piece that spends remote resources and
tens of thousands of calls, so it keeps the gate.
**Rules out.** Serial plan → review → build. Any AWS job before review.

## D-009 · 2026-12-01 · pump.fun coverage in CoinGecko wallet trades is partial, not zero (corrects a D-006 fact)
**What.** The Helius probe (`docs/research/helius-probe-2026-12-01.md`) found CoinGecko wallet trades
returning bonding-curve swaps as `pool_dex:"pump-fun"` rows: 8 of 8 on `FKey…` and 5 of 13 on `28K7…`,
the misses correlating with the transaction version Helius reports as 1. The first probe's "0 rows in 4,030"
came from bot wallets that never touched the bonding curve.
**Why it changes nothing in the split.** Helius still builds the trade list: coverage is incomplete and
unexplained, 7 of 210 Jupiter hops are missing on the dense wallet, buy amounts are pool-side without fees,
and failed swaps, transfers and airdrops are Helius-only. CoinGecko wallet trades stay the cross-check and
the no-key fallback. `CLAUDE.md` and `why-both.md` carry the corrected wording.
**Rules out.** Claiming "CoinGecko misses pump.fun" anywhere in the product or the analysis.

## D-010 · 2026-12-01 · Percentile basis: user and sample counted the same way
**What.** The user's percentile inputs are computed from the same CoinGecko wallet-trades view the sample is
built from, so the basis matches by construction. Four metrics (trades, distinct tokens, volume, dead-token
percent, per `docs/specs/graveyard-totals-percentile.md`); realized PnL is never ranked. The slide says
"counted the same way as the sample (CoinGecko trade data)". The totals slide keeps the Helius counts, and
the two can differ; the provenance drawer explains why. Day 3 measures the 25-call cap hit rate and the
token-death call count; volume and dead-token percent leave the slide if either makes them unreliable.
**Why.** Outside Voice finding #4: adjacent slides built on different sources disagree for one wallet.
**Rules out.** Ranking Helius-derived numbers against a CoinGecko-derived sample.

## D-011 · 2026-12-01 · Plan review hardening accepted (CEO review, mode "hold scope")
**What.** All eight hardening questions and Outside Voice items 1–8 taken as recommended:
- Redis required for new jobs in production; on Vercel without Redis the app serves only cached reports and
  demo wallets from the memory adapter (never the file adapter) and says sharing is off. Redis adapter =
  Upstash REST over plain `fetch`, claims via `SET NX` with a ~30 s lease.
- Per-IP Redis token bucket plus a global daily credit breaker (env constants, safe defaults); cached reports (amended by D-014: shipped as a fixed-window hourly counter, not a token bucket)
  and demo wallets keep working when tripped; headroom reserved for the judging week (Dec 15–22).
- Three or four demo reports baked by the pipeline itself from real data (`pnpm demo:bake`), regenerated at
  the freeze, each with its diagnostics block; slides stream as stages finish; p50 under 20 s warm.
- Share card addressed by a random share id, payload server-stored, no numbers in the URL, per-IP limit on
  creation. Token names and symbols sanitized (control and bidi chars, URLs, 24-char cap) before UI, OG and
  punchlines.
- A `diagnostics` object per job (calls, credits, cache hits, per-stage ms, typed errors) feeds `why-both.md`
  and the README figures.
- Fallback 2 (`getSignaturesForAddress` + `getTransaction`) capped at 500 transactions, then CoinGecko
  trades mode.
- Schedule pulled earlier: skeleton deploy (step route, Redis, one OG image) by Dec 3; Dec 3 cutoff for AWS
  access (else the sampler runs smaller locally); Builder Kit attribution wording checked Dec 2; cNFT is
  no-go unless every Must is green by Dec 10. Freeze Dec 11 and submit Dec 14 unchanged.
- Archetype slide added as Could. Must list unchanged.
**Why.** VISION: judges must be able to run any wallet during judging week; honesty over polish; cuts never
touch Must or the why-both deliverable.

## D-012 · 2026-12-01 · Spec-lane decisions accepted
**What.** From `docs/specs/pricing-and-pnl.md`: price lookback 7 days for tokens, 3 days for SOL, never
forward except the Jan 1 opening price (up to 30 days ahead); USDC and USDT pinned at $1 as cash legs; SOL
is a cash leg with no PnL line; counterfactual floors ($25 proceeds, peak ≥ 1.2× and ≥ $50 missed, 7 days
elapsed for partial windows); new outcome "dodged"; candle denomination resolved at load time against a
reference USD price, `meta.quote` ignored; `asOf = min(requestTime, 2026-12-31)`. From
`docs/specs/graveyard-totals-percentile.md`: death = last day candle with volume ≥ $100, dead if ≥ 30 days,
zombie revival tracked; mid-rank percentile, wording "more than X%"; sample artifact stores sorted arrays
plus a sha256 of the address set, never the addresses; bot rules B1–B3 plus a 10-trade activity floor; one
leg per swap for volume, max over rows sharing `tx_hash` on the CoinGecko side. From `docs/design/slides.md`:
dark palette (gain `#38BDF8`, loss `#FB923C`, graveyard `#B4A99A`), fonts Bricolage Grotesque 700 +
Geist 400/600 (Option A, Space Grotesk + Inter as fallback if OG numerals render unevenly), 1200×630 card
only in the first release, no light variant. Provenance drawer uses the shadcn Sheet at every width for now
(no `vaul` dependency).
**Why.** Each lane documented its reasoning and worked examples; the orchestrator checked them against the
plan and found no conflict with VISION. Threshold constants stay named and tunable on day 6.

## D-013 · 2026-12-01 · Eng review answers (E6, E7) and the wallet-connect package set
**What.**
- Counterfactual peak-volume guard (E6): kept, onchain candle series only. The peak is the highest close
  among window days with `volumeUsd >= DEATH_VOLUME_USD` ($100); `market_chart/range` series carry no per-day
  volume and skip the guard. `docs/specs/pricing-and-pnl.md` §6 amended to match the plan.
- History cap (E7): `HISTORY_TX_CAP = 5000` transactions, **oldest first** (`sortOrder: "asc"`, verified by
  the Helius probe), window labelled "Jan 1 to <date>", `coverage.truncated = true`. Replaces the "keep the
  newest" wording in the helius-stage brief.
- Wallet connect uses the core Wallet Standard packages (`@wallet-standard/app`, `base`, `features` 1.1.1)
  on top of `@solana/kit`, read-only: the address only, never a signature or a transaction. Test tooling:
  jsdom 31 and Testing Library (react 16.3, dom 10.4), enabled per test file. Paste-address stays the primary
  path; mobile browsers without an extension use paste.
**Why.** Oldest-first keeps opening positions and the moving-average basis correct; a truncated recent slice
would misprice every later sell. The volume guard keeps a thin print from being shown as a missed 10x. The
light wallet package set avoids the Seeker and mobile adapters a read-only connect does not need.
**Rules out.** Newest-first truncation. Counterfactuals on market_chart series using any volume rule.

## D-014 · 2026-12-01 · Finish map adopted; AWS swarm gated; wave-2 lane questions answered
**Decision.** `docs/plans/2026-12-02-finish-map.md` is the master plan to submission. Its §5 path
ownership governs every lane from now on; its timeline holds: skeleton deploy Dec 3, feature freeze
Dec 11, submit Dec 14, Dec 15 buffer. Wave-2 lane answers:
- **AWS swarm (VISION 2026-12-01 late evening).** The AWS Orca runtime did not answer on Dec 1 night and
  the repo has no remote. Prerequisites before any AWS lane: cube starts the EC2 instance (the orchestrator
  never does), a GitHub remote exists (created when cube says so), the project is set up in Orca on the
  server, `.env` with keys lives on the server only. Until then the swarm runs locally as Claude subagents;
  Orca workers are never placed on a substitute machine. Sampler cutoff stays Dec 3 (D-005): local
  fallback 300 to 500 wallets with the real count shown.
- **Limiter.** The per-IP limit is a fixed-window hourly counter (10 starts, 120 steps), not a token bucket;
  D-011's wording is amended. Breaker gates new starts only; demo and cached reports are exempt.
- **Vercel memory mode (no Redis).** `POST /api/report/start` and `GET /api/report/[id]` serve committed
  demo reports (`fixtures/report/<address>.json` for `DEMO_WALLETS`) and cached reports; anything else
  returns `JOBS_UNAVAILABLE`. Demo reports load from the committed files in every cache mode.
- **Budget and TTLs.** `DAILY_COINGECKO_CALL_BUDGET` stays 5000 until cube reads the dashboard quota (then
  env). User reports: 7-day TTL refreshed on access. Demo reports: no expiry (files). Share payloads: 90 days.
- **tsconfig** stays ES2017; use `BigInt(n)`, never change config to silence a check.
- **Events.** `removed_by_other` stays `other`, counted and not valued. Parsed Events labels are requested
  only for transactions the wallet signed; the wiring lane measures the saving on the dense fixture and
  reverts if a signed-swap label goes missing. One event model in `lib/events/types.ts`: normalize produces
  it, pricing consumes it (wiring lane re-points both).
- **Pricing.** `missedUsd` stays uncapped (spec text). The mirror trough stays unguarded (spec number).
  Partial windows are returned but the UI shows only `missed` and `dodged`, plus the "too recent" line.
  Decimals 0 to 12 accepted.
- **Slides.** Best moment: priority order from `docs/content/punchlines.md`, ties by magnitude within the
  same metric. Zero-activity deck is 3 slides (copy doc wins; design doc to be amended). `SlideExtras` is
  folded into `Report` by the wiring lane. `app/layout.tsx` moves to self-hosted `fontVariables` and the
  `dark` class (UI lane).
- **Attribution.** One constant, `lib/content/attribution.ts` (`ATTRIBUTION_TEXT`), used by slides, card,
  OG image and README. Current value "Data by CoinGecko"; set to the attribution guide's exact wording
  after a raw fetch on Dec 2.
- **Upstash env.** The adapter accepts both `UPSTASH_REDIS_REST_*` and `KV_REST_API_*` (already in
  `.env.example`).
- **Percentile safety.** The UI and a test refuse `method: "placeholder"` outside development.
**Why.** Every item above was raised by a lane report or by the finish map's contradiction list; leaving
them open would make the wiring lane guess. The AWS gate follows the global rule on EC2 and the placement
rule on named machines.
**Rules out.** Token-bucket rework. Capping missed gains. Showing partial-window counterfactuals as
outcomes. Any lane editing a path it does not own in the finish map §5.

## D-015 · 2026-12-01 · Attribution wording follows the CoinGecko attribution guide: "Powered by CoinGecko API"
**Decision.** The single constant in `lib/content/attribution.ts` becomes `ATTRIBUTION_TEXT = "Powered by
CoinGecko API"` with `ATTRIBUTION_URL = "https://www.coingecko.com/en/api/?utm_source=solana-wrapped&utm_medium=referral"`.
`components/Attribution.tsx` and `lib/report/pricing/constants.ts` re-export from it; no other literal survives
(tests import the constant). The CoinGecko logo from the Brand Kit sits next to the text wherever there is room
(slide footer, share card, OG image, landing, README), unmodified, linked to the same URL. Attribution stays on
every slide that shows data, not only on the landing page. The constant value changes at wave-3 integration, after
the running lanes report, so their smoke checks are not broken mid-run.
**Why.** `docs/research/attribution-and-submission.md` (raw fetch, Dec 1): the guide offers exactly two text
options, "Data provided by CoinGecko" (market data) and "Powered by CoinGecko API" (listed under both market data
and on-chain data); it asks for the logo plus link and placement "close to where the data is displayed". Our data
is largely on-chain (GeckoTerminal endpoints through the CoinGecko API), so the one phrase that covers both
sections is "Powered by CoinGecko API". The Earn listing says attribution must follow the guide; the Builder Kit's
"Data by Coingecko API" and our "Data by CoinGecko" are in neither list. Judges are the CoinGecko API team.
**Also recorded from the same fetch.** The hackathon key ends Dec 31 2026, so baked demo reports are required
(D-014), and the README says so. "Slides without a working build" and "a template with a new skin" are stated
disqualifiers: the README's "built during the hackathon" section cites the first commit date and the commit
history. The listing itself prints no deadline; Dec 15 23:59 UTC comes from the Builder Kit. 500k calls on the
Analyst key has no stated period: the daily budget stays 5000 until the dashboard says otherwise (D-014).
**Rules out.** Three attribution constants. Text-only attribution when a logo fits. Attribution on the landing
page only. Changing the wording again without a new raw fetch.
**Addendum (same day).** Logo files: `public/brand/coingecko-api-lockup.svg` (the official "CoinGecko API"
combination mark, white wordmark, for dark backgrounds) next to the word "Powered by" wherever there is room;
`public/brand/coingecko-lockup.svg` as the fallback; the full text "Powered by CoinGecko API" where only text
fits (alt text, OG alt, meta description). Source and rules: `docs/research/coingecko-brand-kit.md`. The kit
states no minimum size in text; the footer logo is at least 16 px high until the min-size image is checked.

## D-016 · 2026-12-01 · Code-review fixes on the wiring: pricing errors fail the stage, 65 s lease, read path writes once a day
**Decision.** (1) The price stage treats only a per-mint CoinGecko 404 (or an empty candle set, which the client
returns for a 404) as "unpriced" and counts it in a new `coverage.tokensFailed`; a 429, 5xx, budget or network error
rethrows, the job ends in `error` and nothing is cached. (2) `LOCK_TTL_SECONDS` is 65, above the 40 s stage budget
and the route's `maxDuration` of 60; a constants test pins both inequalities. The lock holds a per-step random token
and the step releases it only if it still holds it (read-then-delete; the Cache interface has no atomic
compare-and-delete). (3) Reading a finished report by address validates it against `reportSchema` (an invalid one is
`JOB_NOT_FOUND`), and writes to the cache only while the job record is missing: that one write per `JOB_TTL` window
(24 h) re-sets the report and restarts its 7-day TTL. D-014's "refreshed on access" therefore holds with one-day
granularity and at most one write a day per address. (4) The share image never returns 500: a failed font load falls
back to the bundled face, a failed logo load to the text attribution, both with the short cache; the two card routes
ship `public/fonts/**` and `public/brand/**` through `outputFileTracingIncludes`. (5) Per-step CoinGecko credit delta
on every step return; `assetsOf` and `windowEndFor` replace the nested ternaries.
**Why.** `/code-review` (high) on `571584b..2ac0a78`: swallowed pricing errors cached a report with every token
unpriced; a 30 s lease under a 40 s budget let the next poll re-run the stage and the first run's `finally` deleted
the second's lock; the client's progress keys never matched the server's (fixed in `2ac0a78`); an unguarded font read
turned a missing bundle file into a 500 on the OG route; the cached report was re-written on every GET.
**Rules out.** Swallowing non-404 pricing errors. A lease shorter than the step budget or `maxDuration`. Re-setting
the report on every read. Mapping a per-job `BudgetExceededError` to the daily `BUDGET_EXHAUSTED` message (it would
say "try again tomorrow" for a wallet that is simply too big; stays `STAGE_FAILED` until a dedicated code exists).

## D-017 · 2026-12-01 · Public repo `solana-wrapped` on the personal GitHub account, history scanned before the first push
**Decision.** The repo lives at https://github.com/frosimanuel/solana-wrapped (account type `User`, visibility
public, default branch `main`, remote `origin` over ssh). Topics: solana, coingecko, coingecko-api, hackathon,
nextjs, typescript. No `.github/workflows` and none planned until a human decides to spend Actions minutes. Before
`gh repo create` the subagent scanned the whole history: added file names matching env/secret/credential/pem/key
patterns (only `.env.example`), key-shaped strings in `git log -p --all` (38 hits, all synthetic test UUIDs,
CoinGecko response ids in fixtures, variable references like `$COINGECKO_API_KEY` or the "CG-GT Logos" brand-kit
path), `.gitignore` coverage of `.env*`, `data/cache/`, `data/cards/`, and that `.mcp.json` and
`scripts/mcp-coingecko.sh` read the key from `.env` instead of holding one.
**Why.** cube: "create the github repo, public, personal account" (VISION 2026-12-01 — GitHub repo). A public
repo publishes its history, so the scan is a gate, not a follow-up. The repo unblocks Vercel, the AWS checkout
and `/verify` (which needed an `origin` remote).
**Rules out.** An org account, a private repo flipped public later, a different name if `solana-wrapped` were
taken (stop and ask instead), any workflow file, and any history rewrite: a key found later means rotating the
key, not rewriting `main`.

## D-018 · 2026-12-01 · Three numeric definitions fixed before any number goes on a slide
**Decision.** (1) "If you had held SOL": for each buy paid in SOL, counterfactual value = boughtUsd × (solTo /
solFrom − 1), where solFrom is the SOL/USD daily point on the buy day and solTo the daily point on the sell day,
or on the as-of date while still held; source `coins/solana/market_chart/range`; the slide carries the provenance
line "SOL/USD daily prices from CoinGecko". (2) Tips: detection is not implemented, so the value is always 0 and no
tip line is ever rendered; any tip stat is gated on a positive value and the copy doc marks it optional.
(3) Credits: user-facing copy says "N CoinGecko API calls", never "credits", until cube's dashboard delta confirms
the per-call cost; the internal budget keeps counting calls, and every live run on Dec 1 and 2 is logged with its
exact call count and UTC window so the dashboard delta can confirm or refute one credit per call.
**Why.** The finish map (D-014) listed the three as open before the numbers reach a slide; the metric spec's formula
is the one the lanes implemented; a "0 tips" line reads as a bug to a consumer-track judge; CLAUDE.md requires
provenance on every shown number and forbids claiming a cost we have not seen on the dashboard.
**Rules out.** A SOL counterfactual priced at hourly or trade-time resolution (no price-at-timestamp endpoint,
daily points are what we can source and show); rendering tips at all while detection is absent; the word
"credits" anywhere a user can read it.

## D-019 · 2026-12-02 · The CoinGecko-only fallback (no Helius key) is removed, not wired
**Decision.** Drop `coverage.fallbackMode`, the `FallbackBanner`, its copy and the fixtures that carry the flag. A
missing Helius key becomes a dedicated, clear error at startup (and a README line: the key is required), and the
`missing-key` copy stops calling the Helius key optional. Owner: a worker after the `live-smoke` lane releases
`lib/report/**`.
**Why.** The `followups` investigation (Dec 2): the flag is hard-coded `false` and nothing sets it; today a missing key
ends in the generic "unknown" error; wiring a CoinGecko-only trade list needs a wallet-trades client, a normalizer for
split hops, wSOL and missing fees, a non-Helius classify stage and a no-key e2e test (1.5 to 2.5 days) for a path no
judge will use while the demo reports are baked and the key is present. Removing it is 1 to 2 hours and makes the
product honest: Helius is required and `docs/research/why-both.md` says why.
**Rules out.** Keeping a banner for a mode that cannot happen; claiming a "CoinGecko-only mode" anywhere a judge reads.

## D-020 · 2026-12-02 · The look lives in `docs/design/style.md`; parts come from the libraries, the look does not
**Decision.** Every front-end lane follows cube's method (VISION 2026-12-02): parts fetched from ui.shadcn.com, beui.dev
and rareui.com; the look from three references the orchestrator described in `docs/design/style.md` (space, type,
contrast, five lines each) which no build agent ever sees by URL. One typeface (Bricolage Grotesque, static 400/600/800),
one accent (`#FF4F00`, one block per screen, never text under 40px), paper `#F4F1EA` and ink `#111111`, radius 0, no
shadows, hairline horizontal rules only, no card grids, no hero with two buttons. The graveyard slide and the final
card may invert ink and paper; nothing else does. `lib/design/tokens.ts` is the single source for the screens and the
share image. The exit gate for every screen is the screenshot loop: list five things a default shadcn page also has,
fix each, repeat until the list is empty; the final screenshots land in `docs/media/screens/`.
**Why.** cube: "it's VERY easy for agents to re-skin a component once they have the code and a rule to re-skin it
against. the parts are everyone's, the look is mine". A paper-and-ink editorial look is distinct from the dark neon of
every crypto dashboard, screenshots well on X, and does not fight the CoinGecko lockup (green and yellow) the way a
chartreuse or green accent would.
**Rules out.** Dark mode as default, gradients, glass, a second typeface, Geist in the stack, colored badges, shimmer
skeletons, icon buttons, recoloring the CoinGecko logo (an inverted slide puts the lockup on a paper plate instead).

## D-021 · 2026-12-02 · The SOL counterfactual code moves to the per-buy formula; D-018 stands
**Decision.** `lib/report/stages/assemble.ts` and `summarize.ts` compute one aggregate (all buys × SOL change from the
first event day to the last daily point). D-018 and the slide's own drawer copy define the per-buy version (each buy paid
in SOL, SOL/USD on the buy day versus the sell day or the as-of date). The code is the thing that changes, with a test
that fails on the aggregate; until it lands the SOL slide is not shown in the demo video.
**Why.** The slide currently claims more than the code does; a judge reading the drawer and recomputing would catch it.
**Rules out.** Rewriting D-018 to match the shortcut; shipping the slide with the aggregate under per-buy copy.

## D-022 · 2026-12-02 · Security posture before the URL is shared
**Decision.** Apply tonight, from `docs/research/security-review.md`: demo wallets never skip the limiter or breaker
unless their fixture loaded, with the fixtures traced into the functions (HIGH-1); IPv6 bucketed by /64 and a daily
Helius call budget (`DAILY_HELIUS_CALL_BUDGET`, default 2000) next to the CoinGecko one (HIGH-2); the breaker checked on
every step and one running job per wallet (MEDIUM-1); `POST /api/share` rate-limited (MEDIUM-2); unknown share ids on the
image routes cached for an hour at the edge (MEDIUM-3); CSP, nosniff, referrer and permissions headers (MEDIUM-4);
atomic INCR+EXPIRE, body size and content-type checks, server-side address validation, `server-only` markers. Judges
and the submission use the open alias `https://solana-wrapped-rosy.vercel.app` only; per-deployment and team URLs
stay behind Vercel login. Both provider keys rotate after the hackathon because the repo is public. LOW-2, LOW-5 and
LOW-7 stay as they are.
**Why.** The review found no key path to the client or logs and no guessable ids; the remaining risk is cost and
availability against two provider keys on a public URL, which is exactly what the hackathon week cannot absorb.
**Rules out.** A Vercel password or SSO on production (judges must open it anonymously); a Pro plan for firewall rules
unless the free limits fail (cube's call); exposing per-job call counts to users (LOW-7 stays internal).

## D-023 · 2026-12-02 · Seven slides, in the order of `docs/design/screens.md`
**Decision.** The deck is the seven slides of `docs/design/screens.md` section 1 (Your year, In numbers, Best and
toughest trade, The graveyard, What if, How you compare, Your card), at most ten for a full wallet, with the cut list in
section 2. screens.md is the authority for order, copy slots and the provenance line on each slide; `lib/slides/*` and
`lib/content/*` follow it. A slide without data is skipped, never filled with a placeholder; "How you compare" renders
only from a real sample (D-014). Pending cube's confirmation in `docs/WAITING-ON-CUBE.md › Design and product`.
**Why.** The two real wallets showed what a retail year holds (screens.md section 0); twelve slides diluted it. One idea
per screen is the look (D-020).
**Rules out.** Re-ordering in code before screens.md changes; a percentile slide from the 20-wallet placeholder.

## D-024 · 2026-12-02 · Swap-reference price tolerance uses the candle range
**Decision.** When a Helius trade is reconciled against the CoinGecko OHLCV candle for its interval, the trade price is
accepted if it falls inside the candle's high-to-low range, in addition to the earlier rule (within 25% of the close).
The rule that matched and the candle used are recorded in the trade's provenance.
**Why.** Memecoin candles move more than 25% inside one interval; the close-only rule rejected real trades on the
second real wallet.
**Rules out.** Accepting a price outside the candle range (the trade is flagged and kept out of the counterfactuals);
silently widening the tolerance further.

## D-025 · 2026-12-02 · Percentile sample in two steps: 300 wallets tonight, 1,000 by Dec 8
**Decision.** The sample runs locally tonight to 300 wallets at 3 requests per second under a daily cap of 8,000
CoinGecko calls (`SAMPLE_RPS`, `SAMPLE_DAILY_CAP`), then to 1,000 by Dec 8, on AWS if cube starts the server or locally
overnight if not. The percentile slide ships only once the artifact holds at least `MIN_SAMPLE_SIZE` (100) real wallets,
with the method and sample size on the slide (D-014). Pending cube's confirmation (`docs/WAITING-ON-CUBE.md › Data`).
**Why.** AWS did not answer on Dec 1 night and the orchestrator never starts EC2; 300 wallets already clear the minimum
and let the slide ship, while 1,000 gives the "real percentile" its weight for judging.
**Rules out.** Any percentile from the 20-wallet placeholder in production (guard landed in `731b76e`); starting EC2
from a subagent; the sampler sharing the app's daily budget counter.

## D-026 · 2026-12-02 · cNFT is not built for the submission; it is named as next
**Decision.** The cNFT mint is not built for Dec 15. README and the video name it as the next step. The spike's
conditional go is parked, not withdrawn. Pending cube's confirmation (`docs/WAITING-ON-CUBE.md › Data`).
**Why.** The judge review rates it optional polish with devnet-only value while disqualification-class gaps and the
seven-slide deck still need the hours.
**Rules out.** A mint button in the submitted build; "mint" copy anywhere in the deck.

## D-027 · 2026-12-02 · The share card leads with the strongest real moment
**Decision.** The card picks its moment in this order: missed at 2x or more, dodged, best trade at 2x or more, graveyard
with three or more tokens, SOL comparison, percentile only from a real sample and only in the top half. Dollar amounts
are shown by default; a `hideAmounts` option exists (default false) for cube to flip (`docs/WAITING-ON-CUBE.md › Design`).
The card uses the inverted tokens (ink background, paper type) and the CoinGecko lockup on a paper plate.
**Why.** Judge review gap 1: the card led with the placeholder percentile. The card is the screenshot people share; it
must carry the long-tail moment.
**Rules out.** Percentile first on the card; a card with no real moment (the generic card is served instead).

## D-028 · 2026-12-02 · Handoff to a less capable orchestrator
**Decision.** From about 02:15 UTC on Dec 2 a new session orchestrates (Opus orchestrating, Sonnet workers, haiku for
mechanical sweeps, one opus reviewer at a time, never fanned out). Its working state is
`.claude/handoffs/2026-12-02-orchestrator-handoff.md`; ready-to-launch briefs are `docs/plans/next-lanes.md`; the
critical review of the state is `docs/research/state-review.md`. Lanes running at handoff committed their work, partial
work with the subject prefix `wip(<lane>):`. Uncommitted files found in the tree at handoff belong to a lane that did
not finish; they are re-launched from the matching brief, never deleted or reverted.
**Why.** cube's instruction (VISION 2026-12-02 about 01:50 UTC) and the end of the weekly usage window.
**Rules out.** Re-deriving decisions already in this file; starting a lane without a brief in the next-lanes format;
reading subagent output files instead of their reports; the orchestrator grinding through volume itself.

## D-029 · 2026-12-02 · The 3x "missed" line holds until the missed audit reports
**Decision.** The scout criterion "missed: ratio at least 3x within 30 days" (`MISSED_MIN_RATIO = 3` in
`scripts/scout-wallets.ts`) is not loosened to 1.5x/$50 yet, and no lead demo wallet is picked from the seller-first run.
The `missed-audit` lane compares each seller-first wallet's discovery claim (2026 peak at least 3x the average sell price)
with what the engine computed for the same sell, from cached data, and writes `docs/research/missed-audit.md`.
**Why.** Discovery picks wallets that sold at least 3x under the peak, yet the engine finds no miss of 3x or more in any of
them (best: 44S7, 1.8x, $76). That gap is either expected (the peak falls outside the 30-day `CF_WINDOW_DAYS` window, or
discovery and the engine read different prices) or the engine under-detects the product's headline moment. Loosening the
line first would hide a bug in the headline feature.
**Rules out.** Changing `MISSED_MIN_RATIO`, `CF_WINDOW_DAYS` or the engine before the audit; lane 6 (`bake-demo-wallets`)
baking a new lead wallet before this decision is revisited.

## D-030 · 2026-12-02 · After the missed audit: fix the mint cap and the scout, keep the 3x line and the 7-day gate
**Decision.** Per `docs/research/missed-audit.md` (`f7fcf33`): (1) the engine's priced-mint cap keeps its size
(`MAX_PRICED_MINTS` = 60) but `chooseMints` ranks by traded USD instead of event count, so a wallet with more than 60
tokens never loses its biggest sells to `no-price-history` (lane `mint-rank-fix`); (2) the scout anchors on a real sell:
a sell at least 7 days before asOf, the peak after that sell and inside its 30-day window, measured on daily closes
against that sell's own price, the same rule the engine applies (lane `scout-sell-anchor`); (3) `MISSED_MIN_RATIO` (3x),
`CF_WINDOW_DAYS` (30) and `MIN_PARTIAL_DAYS` (7) stay. Fk42KRyrdwMWxbjgTNnpfEZgcYT1SbBAqfP21SbGbQo8 is re-checked
through the real engine once its 2026-11-26 sells are 7 days old (Dec 3 UTC); lane 6 picks the lead demo wallet only
from wallets whose miss the engine itself shows.
**Why.** 44 of 45 audited sells were under 7 days old, so the scout and the engine were filtering for opposite things.
With the gate lifted the engine does find large misses (Fk42 at 14x and 16x on closes), so it is not blind; it is the
scout that picked tokens too young to judge. A miss shown after fewer than 7 days of prices would be a guess, and the
product promises real numbers. The cap bug is real: on 44S7 the top token by dollars was not priced.
**Rules out.** Lowering `MIN_PARTIAL_DAYS` for fresh-token regrets; reading intraday highs for the miss (closes only);
baking a lead demo wallet from the scout's claim alone.

## D-031 · 2026-12-02 · Two example-wallet labels, by place
**Decision.** The landing link reads "See an example wallet" (`components/slides/LandingForm.tsx:64`); every error
state's fallback action reads "Try an example wallet" (`lib/slides/copy.ts`). The docs follow each location
(`docs/design/ux-flows.md`, `docs/design/landing.md`, commits `cf71c9c`, `da64ad7`).
**Why.** On the landing the example is an offer next to the main action (look first); on an error it is a recovery
(this one failed, try that one). The verb carries that difference in two words.
**Rules out.** Forcing one label across both places for consistency's sake; a third variant.

## D-032 · 2026-12-02 · Fill the percentile punchline gaps in content; Rule 1 stays
**Decision.** Every band of `percentile.bestTopPct` (≤1, ≤10, 10–25, 25–40, 40–60, 60–75, ≥75) gets at least one warm
and one non-warm line, plus neutral fallbacks for the percentile pool; `skipFallback` comes off the percentile slide.
A punchline that names a rank uses the same phrase and rounded number as the slide's `rankText` ("Top X%" up to 25,
"Ahead of N%" beyond). The empty card line is diagnosed and fixed or proven intended. Lane `punchline-gaps`.
**Why.** Lane 6's dry runs of five real wallets (Dec 2) gave an empty percentile line every time: the what-if slide
always opens warm, every top-band percentile line was warm, Rule 1 blocked them, and the pool had no neutral fallback
(the rule's own escape). FKey (Top 18%) and 28K (Top 16%) matched no template at all. The lead example wallet ranks
Top 3% and said nothing about it.
**Rules out.** Softening Rule 1 (tone variety is the point of the deck); hand-editing `templates.generated.ts`;
a punchline rank that disagrees with the slide by a rounding step.

## D-033 · 2026-12-02 · Lead example wallet is mihao; bake through `pnpm demo:bake`
**Decision.** The third baked example is `5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ`: the engine shows its sell of
mihao on 2026-11-10 at 12.2x and $9,672 missed (same figures as the scout), real content on all 7 slides, Top 3% on
volume against the 300-wallet sample. FKey and 28K are re-baked with it. The bake runs the production path
(`pnpm demo:bake`), not lane 6's cache-reusing scratch script, after `whatif-polish-2` and `punchline-gaps` land.
**Why.** Bot check set before the numbers (bot if ≥40 trades per active day, ≥25% sub-minute round trips, or ≥200
active days): mihao 10.3 per day, 1% sub-minute, 62 days, passes. SIDOOR (`ESzv…UWs5`) fails on rate (43.9). SI
(`DM5C…4fWq`, 183 tokens, 32 qualifying sells) passes the thresholds but keeps a bot flag open, so it is skipped.
Baked fixtures store rendered punchline text, so baking before the rounding and punchline fixes would freeze old text.
The production path costs an estimated ≤250 CoinGecko and ≈90 Helius calls, inside the lane budget (1,500 / 300).
**Rules out.** SIDOOR or SI as the lead; writing fixtures from a scratch script that production never runs.

## D-034 · 2026-12-02 · Plan dates are latest-by dates; lanes start when their inputs exist
**Decision.** The dates in the finish map and in `docs/plans/next-lanes.md` become latest-by dates. Remaining lanes run
in three waves: A now (9 `freeze-review`, 12 `final-scan` as a pre-scan, 19 `style-exit-gate`); B when the wave A fixes
are live (8 `readme-screens`, 10 `video-rehearsal`); C after B (11 `video-record`). Whatever is tied to the submitted
commit (final-scan, the honesty script, `smoke:prod`, full gates, an optional re-bake) is rerun on that commit.
**Why.** VISION 2026-12-02 13:25 UTC. The dates were scheduling; only the inputs order the lanes: README screenshots
and video must show the final UI, so they follow the review fixes. An early scan finds problems while they are cheap.
**Rules out.** Waiting for a date with inputs ready. Treating an early scan or video as final if the product changes
afterwards. Still blocked, not by the plan: Fk42 until Dec 3 UTC (D-030), the 1,000-wallet sampler and cNFT (cube,
D-025, D-026), the Earn submission, the video upload and the X post (cube).

## D-035 · 2026-12-02 · The baked wallets are the default when `DEMO_WALLETS` is unset; a missing key has its own error
**Decision.** With `DEMO_WALLETS` unset, the app serves the committed reports in `fixtures/report/<address>.json`; an
explicitly empty value turns that off, and a set value overrides it. `POST /api/report/start` answers a missing
`HELIUS_API_KEY` or `COINGECKO_API_KEY` with its own error code before a job exists, and the UI shows the `missing-key`
copy. The landing gets its own OG and Twitter tags.
**Why.** Lane 20 followed the README on a clean clone (`docs/research/first-run.md`): without a copied `.env` the
landing's own example link ends in "Something went wrong on our side", with a retry that cannot succeed. D-019 promised
the dedicated key error and nobody built it. The landing link shared on X would unfurl with no image.
**Rules out.** An env line as the only thing between a judge and a working example; a generic error for a setup
problem the person can fix.

## D-036 · 2026-12-02 · Dust wallets leave the percentile sample; the slide hides until 100 real wallets remain
**Decision.** The sampler gains rule B4: a wallet whose average trade is under $1 (volume in USD divided by trades) is
dropped as a bot, published with the other rules. The artifact is rebuilt offline from the cached run (zero calls). The
expected result is about 59 wallets, under `MIN_SAMPLE_SIZE` (100), so the percentile slide, its punchline and every
"how you rank" sentence hide on production until more wallets are sampled. Topping the sample up spends CoinGecko calls,
and cube has not confirmed D-025, so it waits in `docs/WAITING-ON-CUBE.md` with its command and estimate.
**Why.** The freeze review found about 220 of the 300 wallets in three bot-like clusters (dollars per trade from $0.02 to
$0.45), confirmed on `data/percentile-sample.json`. The ranks on production (mihao Top 3%) mostly measure those bots. The
$1 line comes from the clusters and from the network fee being a visible share of a sub-dollar trade. The review also
printed the ranks at that line before this decision: they are worse for all three baked wallets, so the line was not
picked to flatter a rank, but it was not blind either. A dollar line is one rule; a cluster cap would be a second and is
not added, because B4 alone removes all three clusters.
**Rules out.** Showing a rank from fewer than 100 wallets that pass B1 to B4; picking a different line after seeing the
topped-up ranks; a live sampler run from a lane.

## D-037 · 2026-12-02 · Slide 1 and the share card lead with the same missed sale as the what-if slide
**Decision.** When a report has a missed sale, slide 1's hero names it ("You sold mihao 5 days before a 12x. Tap to see
what it cost.") and the share card's hero is that same sale, with the same date, multiple and dollars as the what-if
slide (the sale with the most dollars left behind). A sale split across days is labelled as such ("The part you sold on
November 10 was 5 days before a 12x."). Without a missed sale, both keep the D-027 order.
**Why.** Freeze review: the $9.7K missed sale is slide 5 of 7 and a judge may be gone by then; and the mihao card says 38x,
November 9, $6.8K while the slide says 12x, November 10, $9.7K. Two different "strongest moments" read as a bug.
**Rules out.** A card and a slide that name different missed sales for one wallet; a hero for a sale the engine did not
detect.

## D-038 · 2026-12-03 · The deck becomes an immersive animated story; the Dec 1 "cut, quiet" motion spec is replaced
**Decision.** Per cube (VISION 2026-12-03 16:00): the report stops reading as slides. `docs/design/motion.md` v1 (cuts
between slides, six-word vocabulary, nothing loops, slide-over and cross-fade banned) is superseded by a v2 experience
spec written after two inputs: lane 28 `wrapped-study` (how the reference actually moves: in-between animations,
transitions, pacing, auto-advance, reveals, ambient motion, sound, interaction) and lane 29 `full-pass` (every screen,
ranked weak points). The flat look stays (style.md: no gradients, blur, shadows or rounded corners); motion is where the
immersion comes from. v1's valid concerns carry into v2 as constraints: two hero numbers never share the screen
mid-transition, every settled frame is a legal screenshot with tone, sign and attribution, reduced motion gets a full
non-animated path, tapping through stays fast. Two fixes go ahead now in lane 30 `end-and-mark`: a way to replay or try
another wallet at the end of the deck, and the CoinGecko lockup on ink slides as the brand kit's own dark-background file
instead of the light file on a paper plate. The demo video (lane 11) is re-shot after v2 lands.
**Why.** VISION is the highest authority, and the reference format's appeal is the motion between data, not the data
cards alone. The plate made an official vector file look like a pasted image. A dead end at the last slide stops a
judge from trying a second wallet.
**Rules out.** Copying the reference's art, brand, colors or layouts; adding gradients, blur or shadows to get
"immersion"; any motion that shows a number before it is final or overlaps two different numbers.

## D-039 · 2026-12-03 · Mimic the reference's motion closely; count-ups and ambient loops are allowed; its assets stay out
**Decision.** Per cube (VISION 2026-12-03 16:15), the v2 experience spec mimics the reference as literally as the
constraints allow. That covers its motion patterns and their timing, measured from the article's clips frame by frame
(lane 28, second pass): count-ups that decelerate into the final value, staged reveals (number, then caption, then
action), objects that enter and morph, portal and wipe hand-offs between screens, card stacks that shuffle, and ambient
backgrounds that keep moving. It also covers the reference's story structure and interaction. This amends D-038 in two
places. A hero number may count up from zero, provided it lands on the true value and its sign, unit and attribution are
on screen from the first frame. A tap jumps to the final value, and reduced motion shows only the final value. Ambient
looping layers are allowed, flat color only, transform and opacity only, and static under reduced motion. Two different
numbers still never overlap mid-transition.
**Why.** cube asked to "really mimic more" after seeing the reference. The motion is what reads as immersive, and the
clips give real timings instead of guesses. The look is cube's own (the 2026-12-01 front-end method: "the look is mine"),
so mimicking applies to how things move, not to how they are painted.
**Rules out.** Shipping or committing any reference media, art, photos, 3D objects, logos, typefaces or palette; the
word "Spotify" in product copy or the README; gradients, blur, glow or shadows to imitate the reference's rendering;
a count-up that stops anywhere but the true value.

## D-040 · 2026-12-03 · v2 motion defaults: the reader drives, `motion` for the wipe and the count, a centered stage on desktop
**Decision.** The orchestrator answers lane 28's open questions (`docs/research/wrapped-motion-study.md` section 7) with
defaults. Each one is parked in `docs/WAITING-ON-CUBE.md` so cube can flip it.
- **Pacing.** The reader drives with tap, swipe and keys. There is no auto-advance and no Autoplay switch in the first
  pass.
- **What if.** No guess-before-reveal in the first pass.
- **Sound.** None.
- **Library.** `motion`, at an exact pinned version checked against the registry, with LazyMotion and domAnimation and
  `MotionConfig reducedMotion="user"`. It loads on the report and share routes only and drives two things: the wipe
  between screens and the count to value. Everything else is CSS on transform and opacity.
- **Reduce motion.** The OS setting always wins. An in-app toggle is stored in `localStorage` inside try/catch, and the
  page works without it.
- **Finger-follow drag.** Second pass, only after the first pass clears the screenshot loop and the frame check.
- **Desktop stage.** At 1280 the story sits in a centered phone-ratio stage, with the ambient band filling the window
  behind it. This replaces the 520 px column pinned left (lane 29, finding 2).
**Why.** Lane 28 measured that the reference is swipe-driven and nothing in it runs on a timer, so tap-through is the
literal mimic and needs no WCAG timing exception. I spot-checked the g-1 count against the frames: zero holds through
240 ms, 1 at 280 ms, and it lands on 20 at 1,760 ms. Motion's interruptible tweens and its reduced-motion switch cost
less build time than hand-rolled Web Animations eight days before freeze. About 34 KB gz after first paint, on the
report route only, is acceptable. Finger-follow is a guess the clips do not show.
**Rules out.**
- Auto-advance by default.
- A timer that moves a screen while a number is still counting.
- A second animation library.
- Canvas or WebGL.
- Shipping the reference clips or frames.

## D-041 · 2026-12-03 · The demo video waits for cube's visual sign-off on the v2 build
**Decision.** Per cube (VISION 2026-12-03 15:40), the demo video is re-shot only after cube signs off the v2 build as
visually complete. Until then, lane 11's captions-only cut of `51f0d91` (`c6b791a`) is a fallback and is not
re-recorded. The v2 lanes run at full parallelism. The sign-off is an item in `docs/WAITING-ON-CUBE.md`.
**Why.** The video is the judges' first look. Shooting it before the motion and layout settle would waste a recording
and show a build cube does not stand behind.
**Rules out.**
- Re-shooting on a build cube has not signed off.
- Treating the orchestrator's screenshot loop as the sign-off.
- Submitting without a video. If the sign-off lands too late for a re-shoot before Dec 14, the fallback cut goes in and
  cube decides.

## D-042 · 2026-12-03 · v2 build: the card keeps the missed sale, share and not-found stay CSS-only, spec defaults apply
**Decision.** The orchestrator settled three points from lane 32's v2 spec (`docs/design/motion.md`, `0f1331c`).
- **The card keeps the missed sale.** D-037 stands. Its moment is the missed sale, the same one as slide 1 and What if.
  `motion.md` section 7's "the card moment skips the missed hero" is overruled and edited there.
- **No `motion` library on share and not-found.** The library loads on the report route only. Share and not-found use
  CSS (`motion.md` section 8). This amends D-040's library line.
- **Spec defaults apply.** `motion.md` section 13's choices are used until cube flips one. Examples: stage sizing,
  scroll over shrink, band drift, halves hold 900 ms, seen screens mount settled, the 4:5 DOM card face, the "Tap to
  continue" hint. They are listed in `docs/WAITING-ON-CUBE.md`.

The build runs as lanes V1 to V7 (`docs/plans/v2-lanes.md`).
**Why.**
- **The card is what people post.** Its slide and the share image say the same thing (lane 31 pinned that with
  `headline-parity.test.ts`). A card without the year's strongest fact makes the posted image weaker. A summary card
  repeating the top moment is the reference's own pattern.
- **Share is the first page a stranger opens from a post.** It has no count and no wipe, so it should not carry the
  library.
**Rules out.**
- A card slide that names a different moment than the share image.
- Loading `motion` on the share route.
- Holding the build for answers on section 13.

## D-043 · 2026-12-03 · One money precision everywhere: whole dollars under $100K, K or M above
**Decision.** Lane V6 (`a43cb47`) set one rule in `formatMoney` (`lib/content/format.ts`), and every slide, punchline,
card and share image goes through it:
- cents under $10;
- whole dollars with separators under $100K ($5,666, $65,010);
- K or M with one decimal from $100K up ($123.5K, $3.4M).

The SOL figures read their rounding back from `formatMoney`, so the two can't drift. The count steps in the final
string's unit, so a figure under $100K counts in $1 steps.
**Why.** Lane 31 put What if on whole dollars ($9,672) while slides 2 and 6 and the card stayed on K, so one report
showed the same kind of figure two ways. A count that lands on the true value (D-039) reads better on whole dollars at
the sizes this app sees.
**Rules out.**
- Mixed precision in one report.
- A K figure on a screen whose neighbour shows whole dollars.

Side effect being fixed by lane V2: a seven-character hero ("+$5,666") went over HeroNumber's display limit, and the best
trade dropped one size step. V2 restores the win/loss hierarchy.

**Exception (added 2026-12-03, found by lane V7b).** What if shows three SOL figures: you, held SOL and the difference.
When any one of them is under $10, `roundSolFigures` (`lib/content/sol-figures.ts`) shows all three in cents, so the
subtraction still adds up on screen. fkey shows "$77.53", "-$237.38" and "$237.66" because held SOL is +$0.28. Whole
dollars there would show a difference that doesn't add up.

## D-044 · 2026-12-03 · v2 exit fixes: what fits where, and what scrolls
**Decision.** From the screenshot loop of `d6846db` (`docs/design/v2-exit.md`):
- **375x812 and 1280x800, the main viewports.** The Intro, the card with Share and the end row must fit with no More
  cue. Lanes F1 and F2 fix that.
- **375x667.** Long screens scroll with the More cue, as D-042 says ("scrolls rather than shrinking"). There is one
  exception: on the card, Share must sit whole above the fold (lane F2). Text running under the cue at 667 is not a
  defect. No type steps down by viewport height to avoid it.
- **The Intro hook keeps the headline size.** When the teaser ends with the call to action ("Tap to see what it cost."),
  that line drops to body size on its own line (`INTRO_CTA` in `lib/slides/copy.ts`, `7d1886f`). Lane F1's first take
  made the whole teaser body size; it fitted, but it left the lead wallet's hook at 17 px over 200 px of empty space.
**Why.** The 812 and 1280 screens are the ones the demo and the judges see first. The 667 rule was already cube's
default (D-042). Shrinking type there would add a third size rule to every screen for a viewport the video doesn't use.
**Rules out.**
- Height-based type steps on Graveyard and What if.
- A teaser smaller than the title it follows.

## D-045 · 2026-12-03 · v2 exit fixes F7 to F9: entrances on T0, the tap hint, What if and the card line
**Decision.**
- **Staged entrances start at T0 (lane F7, `47c5795`).** The incoming body carries `data-run="false"` during the wipe
  and `"true"` from T0. While false, every `[data-m]` inside it is `animation-play-state: paused`, which also freezes
  the delay clock, so each `--d` counts from the wipe end as motion.md line 14 says. The header label is exempt
  (motion.md section 5: it is there on arrival). The What if halves' JS timers wait for `useScreenActive()`.
- **Tap hint (lane F8, `8429ea4`).** It appears at T0 + `BEATS.intro.hintStartMs` (3,000 ms) on the first visit only.
  The flag key is `sw:tap-hint-done`, read and written inside try/catch. Touch screens read "Tap to continue". Mouse
  screens read "Click or press → to continue": a lane choice made with no source. The hint sits in the body's bottom
  padding and hides when the body overflows, because the More cue takes that spot.
- **Intro hook at 667 keeps the headline size (`727856f`).** F8 stepped it to body size under 720 px tall. That broke
  D-044 and cube's D-042 rule ("scrolls rather than shrinking"), so the orchestrator reverted it. At 375x667 the Intro
  scrolls with the More cue. The briefs for V7c's item M2 and lane F8 both assumed the hook was bigger than headline
  size; it already was headline size.
- **What if never restates the hero sale (lane F9, `adb3c81`).** A counterfactual punchline that names the token of the
  hero's first sale is dropped (punchlines.md rule 13).
- **Card dead-token line counts what it does not name (lane F9).** It shows as many names as fit and ends with " +N"
  for the rest: 36 characters, or 28 on screens under 720 px tall (`cardTokensText` in `lib/card/model.ts`).
**Why.** V7a measured 36 of 52 timing checks failing because `data-m` ran from mount, under the wipe. V7c saw What if
repeat the Intro's sale and the k28 card name 2 of 5 dead tokens with no count.
**Rules out.** JS timers for staged entrances; a type step by viewport height on the Intro.

## D-046 · 2026-12-04 · The look moves to the Wrapped genre; three visual research lanes first
**Decision.**
- cube's 2026-12-04 input (VISION 14:18 UTC) overrides the part of D-039 that kept the look on `docs/design/style.md`.
  The report experience must read as the Wrapped genre in its look as well as its motion: color fields, display type,
  shape language, texture, in-between animation and story chrome.
- Order of work: three research lanes in parallel, each on one axis of the reference only, then an orchestrator
  synthesis into a new direction doc, then build lanes, then the screenshot loop and frame check, then cube's sign-off.
  - `wv1-art`: art direction (color, type, shape, composition, texture, data as graphics).
  - `wv2-motion`: layered and in-between motion, transitions, kinetic type, web recipes and their cost.
  - `wv3-ux`: screen anatomy, chrome, story craft, personalization devices, the share moment, a concept per screen.
- A thin wallet gets a full-strength screen: the design carries the screen when the data is thin ("beyond the data we
  can get"). Every number shown still comes from the real report; a device that would need an invented number is out.
- Still in force: no "Spotify" in product copy or the README; no Spotify logo, typeface, artwork, photos or exact
  layouts; reference media stays in the scratchpad; the CoinGecko attribution with its SVG logo on every data screen
  (D-015); the D-043 money format; the reader drives (D-040); the video waits for cube's sign-off (D-041).
**Why.** cube saw the v2 build (`deb8651`) and said it does not look like the reference at all. The v2 lanes copied
the reference's timing onto a flat black-on-paper magazine look.
**Rules out.** Shipping the v2 look as final; restyling with only new motion on the old look; fonts, art or files from
the reference.
**Open until the synthesis:** which parts of `style.md` survive (type tokens, the 2 px focus ring, contrast rules), and
whether a runtime such as Rive or Lottie is worth adding against code-drawn SVG, CSS and canvas.

## D-047 · 2026-12-04 · The Wrapped direction: color fields, Anton heroes, our own motifs
**Decision.** `docs/design/wrapped-direction.md` is the look and the screen spec for the report, the landing and the
share card. It wins over `style.md` and `motion.md` where they disagree.
- **Field.** One saturated field per screen, in a fixed order with no repeated neighbors: night for Landing and
  Loading, then ultraviolet, sun, coral, night, mint, (pink, hidden), lime. Contrast was checked by the orchestrator.
- **Type.** Three OFL families, self-hosted: Anton for heroes, Bricolage for sentences, Space Mono for tags, data
  and the footer. The hero is sized by character count (`heroFit`) and never drops below 96 px.
- **Motifs.** Our own:
  - the candle flood transition;
  - the comet tail;
  - ring stacks, bursts, dot grids, tilt slabs and a 6.5 fps scribble;
  - static grain;
  - object metaphors: the receipt, tombstones and the trading card.
- **Chrome.** The segment bar is kept. New: close, hold to pause, a 36 px footer band with the attribution on
  every data screen, and a share pill.
- **Screens and data.** Every screen runs setup, loud beat, reveal. A thin wallet gets the same field, shapes and
  hero size, and no number is padded.
- **Rive or Lottie:** no. Everything is code-drawn SVG and CSS.
- **What survives from style.md:** the focus ring, the contrast rules, mobile-first, Bricolage, D-043 money, the
  screenshot loop and the parts rule. Its paper-and-ink palette, the single accent, the old type tokens and radius
  0 as an absolute are superseded.
- **Tests.** Tests that pin the old look are rewritten against the new file, and each lane names what it changed
  and why. Data, honesty, attribution, money, navigation and accessibility tests stay.
**Why.** cube's Dec 4 input (D-046): it must look like the genre. The three research lanes agree on the invariants
(wv1 sections 3 and 6, wv2 section 1, wv3 sections 3 and 8). The motifs are our own because the reference's
artwork is off limits.
**Rules out.** Reusing the reference's stairs, polygons, rings in its colors, checkerboard or doubled year;
Unbounded as a fourth family; raising the card font cap; any device that needs a number the report does not hold.

## D-048 · 2026-12-04 · Motion rules lifted and kept for the Wrapped build
**Decision.**
- **Lifted from `motion.md` constraint 5:**
  - loops in the ambient layer;
  - several accents and shapes per screen;
  - `clip-path` for the receipt, the tombstones and the flood;
  - hard offset shadows without blur;
  - gradients as masks and halftone fades only.
- **Kept:**
  - transform and opacity, plus stroke draw-on;
  - no blur, overshoot or bounce;
  - exit before enter;
  - counts that land exactly on the engine value;
  - the T0 gate;
  - the settle rule (a tap settles, the next tap moves on);
  - reduced motion with a full path;
  - the reader drives, with no auto-advance.
- **New:**
  - a persistent Backdrop replaces the Band;
  - the candle flood is the transition between every two screens;
  - hold to pause;
  - everything pauses on a hidden tab.
- **Budget:** at most 8 KB gz of added JS and no new runtime dependency.
**Why.** wv2 found the genre's motion lives in loops, transitions and shapes that constraint 5 banned. The kept rules
are the honesty and accessibility rules, not the look.

## D-049 · 2026-12-04 · Archetype on the card, from fixed rules over real fields
**Decision.** The card's title is an archetype from `lib/slides/archetype.ts`. The first matching rule in
`wrapped-direction.md` section 9 wins:
1. One That Got Away
2. Sniper
3. Escape Artist
4. Gravedigger
5. Grinder
6. Token Tourist
7. Fallback: The Quiet One

Method shows the matched rule as a "why" line. Nothing is assigned from a placeholder or hidden section. "Night
Owl" is out because the busiest hour is UTC only. The names and tone are a cube taste call, listed in
WAITING-ON-CUBE; the defaults apply until cube answers.
**Why.** wv3 section 7: the genre's strongest share device is a named persona, and ours can be built honestly from
fields the report already holds.

## D-050 · 2026-12-04 · Wave A as built: four contract calls made at the gate
**Decision.**
1. **Cutouts on dark fields.** Night and ultraviolet get an `onAccent` value: the field color itself, cut out of the
   accent slab (9.32 and 8.20 to 1). Section 3 of the direction file had no text-on-accent value for dark fields;
   without one, a token on a lime slab had no legal text color.
2. **`--receipt-paper`** names the cream (`#FFF3C4`). `--paper` stays the old look's variable until Wave C removes
   it, so Wave A could not break the old screens still on main.
3. **One shared big number.** `components/slides/WrappedHero.tsx` does the count, the hidden-until-reveal slot and
   the settle for every screen. Five screen lanes would otherwise write five counters. A clock that reaches the
   settled phase keeps the hero shown and lets its count finish; only a tap or reduced motion jumps to the end.
4. **Shared old test files** (`early-slides-motion`, `later-slides-motion`, `deck`, `story-shell`): Wave B lanes
   edit only their own screen's blocks and never commit them; the orchestrator commits them at the gate.
5. **Intro hero** (A4): the multiple or drop behind a missed or dodged sale when one exists, else the trade count.
   A taste call, listed in WAITING-ON-CUBE.

**Why.** Each one either filled a hole in the direction file or stopped eight parallel lanes from colliding.

## D-051 · 2026-12-04 · The backdrop moves: generated grainy forms and a live grain (cube input 16:10 UTC)
**Decision.** This amends section 5 "Grain" and section 6 "Backdrop" of `docs/design/wrapped-direction.md`.
1. **Grainy forms.** Each field gets two or three soft forms behind the screen, with stippled, grainy edges. They
   drift, turn and breathe on slow CSS loops (transform and opacity only).
2. **Generated in grayscale, colored by tokens.** The forms are generated with gpt-image through the Codex CLI. They
   are grayscale only, turned into alpha masks and colored with per-field glow tokens. So the palette stays exact, and
   one asset serves every field.
3. **Glow contrast.** Each glow token keeps the field's ink at 4.5 to 1 or better, pinned by a test.
4. **A live grain.** The grain becomes a tileable generated texture that boils (a few stepped offsets per second),
   stronger than before. It stays under the text and never crosses the footer band.
5. **Motion rules.** Reduced motion shows everything static. Hold-to-pause stops every loop. No new client JS beyond
   markup.
6. **Weight caps.** At most 80 KB per texture and 300 KB in total, as WebP.
7. **Owner.** Lane B9 owns `components/stage/Backdrop.tsx`, `stage.css`, the grain block of `app/globals.css`,
   additive glow tokens in `lib/design/fields.ts`, `public/textures/*` and `docs/design/textures.md`. The last one
   holds the prompts and the post-processing, for provenance.

**Why.** cube asked for more movement in the backgrounds and the grain of the genre, with images made by gpt-image.
Grayscale masks keep the contrast pairs of section 3 true, whatever color the model would have drifted to.

## D-052 · 2026-12-04 · No green fields; one unified look (cube input 16:35 UTC)
**Decision.**
1. **The mint field is removed.** What if moves to another field. **Lime stops being a full-screen field** (card and
   End move off it). Lime stays only as a small accent where it reads crisp, such as the comet on ultraviolet. The muddy
   olive ring highlight on the night landing is replaced.
2. **One unified system,** written as an amendment to `docs/design/wrapped-direction.md` by the unification lane (U1):
   - a tighter palette: night, ultraviolet, sun, coral and pink, plus at most one new field, which must not be green;
   - one type scale and one spacing rhythm, used by every screen;
   - one shape language and the same chrome everywhere.
   The new field set lands in `lib/design/fields.ts` and `app/globals.css` at the Wave C gate. Lanes keep reading color
   only through CSS variables, so a field swap moves no screen code.
3. **Taste call for cube** (`docs/WAITING-ON-CUBE.md`): which green they meant, and whether the lime accent stays.

**Why.** cube does not like the green and asked for a higher, unified look. Both greens go, because the input did not
say which one; that is the conservative reading.

## D-053 · 2026-12-04 · Ten screens or more, a story arc, designed transitions, a data review per wallet type (cube input 16:40 UTC)
**Decision.**
1. **The deck becomes a story of at least 10 screens for every wallet type.** It moves through a hook, a build, a
   peak, an identity reveal, then the card and End. A thin wallet also gets 10 or more strong screens. Its beats come
   from what it does have: its first trade, its rhythm, what it held while others sold, SOL against its picks, the
   market around it. A screen is never padding and never a made-up number.
2. **Transitions are designed, not defaults.** Each screen hands an element to the next: a shape, a number, a color or
   a token. The flood stays the base. Motion rules of D-048 hold: transform and opacity only, reduced motion,
   hold-to-pause.
3. **A full data review comes first.** It covers what we fetch, what we compute and what we drop, and it is done per
   archetype (heavy trader, memecoin degen, holder, graveyard-heavy, thin or new). New beats must come from data we
   already pay for, or from a cheap and justified extra CoinGecko call (logged in `docs/research/cost-model.md`).
   Helius extras get the `why-both.md` justification.
4. **Planning first.** Three research lanes run in parallel: data per archetype (S1), story arc (S2) and transitions
   (S3). U1 runs the visual unification at the same time. The orchestrator then writes `docs/plans/wave-c.md`. One plan
   review runs in a subagent, and then Wave C lanes build it. Wave B lanes that are still running finish their screens.
   Those screens are kept and re-slotted into the arc.

**Why.** cube asked for at least 10 screens, better storytelling with a focus on transitions, and a review of the whole
process to get more out of the data for each type of wallet.

## D-054 · 2026-12-04 · Generated raster art replaces decorative SVG; three full-deck options to pick from (cube input 16:50 UTC)

**Context.** cube: "don't use any svg, do a full generated with codex", loop until there are full slides, and "give me
multiple options". The B9 backdrop forms are procedural ImageMagick masks because Codex image generation failed on a
stale login (HTTP 401, re-tested 16:50 UTC, still failing).

**Decision.**
1. Decorative art is generated raster (gpt-image through `codex exec` in the scratchpad, `--sandbox workspace-write`).
   SVG stays only for the official CoinGecko logo file, icons inside shadcn parts, and focus/UI chrome. The kit's
   hand-drawn SVG shapes (comet, rings, halves, scribbles) are replaced screen by screen in Wave C.
2. Text, numbers, labels and attribution stay live HTML type over the art. Generated images never contain text or
   numbers, so nothing shown can drift from the data.
3. Three art directions are built as full 10+ screen decks in the scratchpad (option lanes O1, O2, O3), each with real
   fixture numbers, screenshotted at 375x812 and critiqued at least twice. The orchestrator publishes a comparison page;
   cube picks one (WAITING-ON-CUBE). Wave C ships the pick.
4. Asset budget per screen: one hero image ≤120 KB WebP (≤1080 px on the long side) plus at most two small overlays
   ≤40 KB each; the next screen's art is preloaded during the current one. Whole deck ≤1.2 MB of art. Full-color
   assets are allowed (not only grayscale masks), but each must sit on its field color without a visible edge.
5. No green fields (D-052), no brand or artist names in prompts, no shape that reads as a known logo (the K1 swoosh
   lesson), no copied artwork from any reference.
6. Until `codex login` is redone, option lanes build composition, the per-screen asset plan, the prompt sheet and a
   one-command generation script, and use clearly labeled procedural raster placeholders. Generation runs as soon as
   the login works; a monitor watches for it.

**Rejected.** Spending another image service's credits (Higgsfield, the Gemini/OpenAI API keys) without cube saying
so: cube named Codex.

## D-055 · 2026-12-04 · Share images join D-054; the story places the wallet inside Solana's year (cube input 17:00 UTC)

**Context.** cube sent a screenshot of the B7 lime share poster ("still SVG, very poor quality"), a GitHub wrapped link
(git-wrapped.com), and asked for Solana's annual narratives to be researched and used.

**Decision.**
1. The share poster (1080x1350), the OG card (1200x630) and the landing OG use the picked option's generated raster
   art (Satori embeds it as an image). No flat vector shapes on any image a user shares. The option lanes add a share
   poster frame to their decks.
2. Research lanes: R1 Solana's 2026 year (narratives, sectors, launches, events, with dates and sources); R2 the
   CoinGecko join (categories per token from the `info` call we already make, category performance, what can be
   computed per wallet at zero or small cost); R3 year-in-review references (git-wrapped and others: structure,
   devices, how they use outside context), reference media kept in the scratchpad only.
3. The Wave C arc gains narrative beats only if they are real for the wallet: "the narratives you rode" from
   CoinGecko categories, and "where you were when" from the dated timeline. A wallet with no category matches skips
   them (D-053 floor still holds). Timeline facts are cited in `docs/research/solana-2026-narratives.md`.
4. Every narrative claim shown to a user is either computed from the wallet's trades joined to CoinGecko data, or a
   dated, sourced fact about the market. No vibes copy presented as data.

## D-056 · 2026-12-04 · The visual layer comes first (cube input 17:02 UTC)

**Context.** Right after D-055 (narrative research), cube added that the visual layer is still the first thing.

**Decision.**
1. Priority order for Wave C: (a) the generated art and the option pick (D-054); (b) every screen reskinned in the
   picked direction, with the transitions from `docs/design/transitions.md`; (c) the share poster, OG and landing OG
   in the same art (D-055 item 1); (d) only then the narrative beats (D-055 items 2 to 4).
2. R1, R2 and R3 keep running in the background (cheap, no build lanes). Their beats are planned as a later lane and
   never block or delay a visual lane, a screenshot loop or cube's visual sign-off (D-041).
3. While Codex is blocked, the art-option lanes keep raising layout, type and transition quality with placeholders, so
   generation drops into a finished frame.

**Rejected.** Pausing the narrative research (it costs no build time and feeds the story later); starting narrative
screens before the visual pick (it would spread review attention).

## D-057 · 2026-12-04 · SOLYEAR is SOL's year, not the wallet's (orchestrator)

**Context.** D1 (`7409d62`) built `solYear` from the first daily SOL/USD point of the year to the end of the wallet's
window. The plan row said "over the wallet's window", which could mean starting at the wallet's first swap.

**Decision.** Keep D1's version: SOL's own daily price from Jan 1 to the end of the wallet's window (the last day we
have trades for, so a truncated wallet like 5FZf ends at its last data day, not today). The screen labels it "SOL's
price, not your chart" (N3 row) and the Method drawer states the window. One call to `coins/solana/market_chart/range`.

**Why.** It is the same backdrop for every wallet, which makes the comparison half ("SOL did X, you did Y") fair, and it
matches the narrative framing of the year (D-055). Starting at the first swap would give each wallet a different SOL
story and hide the early-year moves.

**Rejected.** Starting at the wallet's first swap (different baseline per wallet, harder to explain on one screen).

## D-058 · 2026-12-04 · One owner per fact; the hook teases without a number (orchestrator)

**Context.** The orchestrator's review of all three art options found the same 12x spent three times (hook, What if,
persona). RS1 then found the app does the same: the Intro hero is the missed multiple and the hook sentence ends "...5
days before a 12x." `docs/design/story-arc.md` §1 specified that.

**Decision.**
1. Every number in the deck has one owner screen. The Intro shows no number that another screen owns (multiple, days
   early, trade count, token count, dead count, PnL). What if owns the multiple.
2. The Intro hero ladder:
   - First choice: the lead sale's ticker as a word hero, uppercase, with a sentence that teases without a number
     ("One sale this year still stings. Hold that thought.").
   - When there is no lead sale: the best win's ticker.
   - For a thin wallet: the year.
3. The persona why-line does not restate the multiple.
4. V1 owns the change in `view-model.ts` and `copy.ts`, with a test that the Intro hero and hook share no digit sequence
   with What if, Totals or Graveyard for the same wallet.

**Why.** cube asked for better storytelling (D-053). A reveal works once. Spending the payoff on screen 1 empties What if.

**Rejected.** Keeping the multiple on the hook (story-arc §1 as written); a trade-count hero (Totals owns it).

## D-059 · 2026-12-04 · The look returns to the 2026 reference: dark grain base, iridescent edge aura, foil objects (cube)

**Context.** cube, ~17:30: "volvé bien a esta refe" ("go back properly to this reference"), with the article link again.
The orchestrator re-studied the article's stills and clips (`docs/research/wrapped-motion-study.md`; media kept in the
scratchpad, never shipped). The flat bright color fields (D-047, D-052) are not the 2026 look; they read as slides.

**Decision.**
1. **Base.** Every screen sits on one dark, warm near-black with animated film grain on top. Ink is light (cream for
   body, white for heroes). `FieldSpec.dark` becomes true everywhere and the logo variant is `white` everywhere.
2. **Aura.** A blurred iridescent glow lives at the screen edges as concentric arcs, edge bands or a glowing pill rim.
   - A calm, dark middle zone is kept for content.
   - It breathes (slow scale and drift), follows the pointer a little and shifts hue per screen.
   - Under reduced motion it is a still plate.
   - No text sits on the bright part of the aura, and a test pins the calm zone.
3. **Field keys become aura hue sets.** `FieldName` and the neighbor rule stay; each key now names a hue set instead of
   a flat background (night violet and blue, ultraviolet violet and teal, sun amber and coral, coral coral and pink,
   pink pink and violet, sky teal and blue). There is no green and no acid lime anywhere, accents included (D-052).
4. **Type.** Headlines and giant numerals use a wide, rounded, bold grotesque, with pastel numerals (lavender, peach,
   sky), coral headline accents and small outlined coral tag chips.
   - Unbounded (OFL, Google Fonts) is the candidate, judged on the slice.
   - `CARD_FONT_BYTES_CAP` is not raised: the card subsets or keeps its current face.
5. **Objects.** Token art becomes holographic foil cards and chips (a violet to blue to yellow foil edge) instead of flat
   color slabs. Buttons are pills.
6. **Art source.** Aura plates, grain and foil objects are raster, generated with Codex when its login works (D-054).
   - Until then, procedural placeholders sit at the same paths.
   - No SVG. Motion is transforms, opacity and filter on the raster layers (WAAPI or CSS).
   - A WebGL shader is a fallback only if raster plates cannot reach the look.
7. **What stays.** Layouts, type scale steps, margins, chrome positions, the transition kernel, deck contracts, slide
   keys and beat builders.
8. **What changes.** Field backgrounds, inks, accent use, glow colors (`GLOWS`) and art content.
9. **Option lanes, re-based.** O1 becomes the thermal aura (closest to the clips). O2 becomes print and photo plates
   (the campaign's poster wall). O3 becomes foil objects. cube picks on the slice.

**Why.** It is cube's direct input, and the article is the 2026 edition. A dark, calm middle also makes every number
readable without per-field contrast exceptions.

**Rejected.**
- Keeping flat fields and adding grain only: the base is still wrong.
- A full-bleed bright gradient: the reference keeps the middle dark.
- Lime as a small accent on dark: D-052 already said no green.

**Note.** The article says the campaign team chose real photography over AI imagery. D-054 (generated with Codex)
stands because cube asked for it; it is flagged in WAITING-ON-CUBE.

## D-060 · 2026-12-04 · After a re-bake, tests about a real wallet follow its data; branch coverage moves to derived fixtures (orchestrator)
**Decision.** When a re-bake changes a demo wallet's numbers:
1. Expected values in tests about that wallet are re-derived from the new fixture, with the derivation shown in the
   lane report. Assertion logic, thresholds and matchers do not change.
2. When the new data no longer exercises a branch (FKey stopped being graveyard-heavy at 3 of 10 dead, gained a first
   swap, gained `solYear`), the test about the real wallet asserts the new outcome, and the branch keeps its own test
   on a derived fixture: a deep clone of the real fixture with one named mutation, or an existing synthetic fixture.
3. A test whose name states a fact that is now false may be renamed; every rename is listed in the lane's name diff.
4. A test must never pin a defect the re-bake introduced (the truncated token names of Dec 4). That is fixed in code
   and re-baked, not pinned.

**Why.** The Dec 4 re-bake moved FKey from The Gravedigger to The Token Tourist and broke nine tests' intent. Pinning
the new values alone would drop coverage of the graveyard shape; bending the thresholds would fabricate a wallet type.

**Rejected.** Freezing the demo wallets at their Dec 2 data (stale numbers on a live product); editing fixture JSON by
hand (fabricated results).

## D-061 · 2026-12-04 · A slur in a ticker is masked on screen; the data stays whole (orchestrator)
1. A ticker or token name that is a slur is shown masked wherever it is displayed: word heroes, punchlines, the card,
   share and OG images (`TARD` → `T*RD`). The mint, the counts, the ranking and every figure stay untouched, and the
   Method drawer still links the mint.
2. One short explicit list in `lib/content/ticker-guard.ts`, matched on the whole ticker or name, case-insensitive.
   Slurs only: crude but not hateful words (FARTCOIN, PNUT) stay as they are.
3. Tests first: the 28K7 Intro hero, its card and its punchlines never carry the unmasked word.

Why: 28K7's top token is `TARD` (two real mints, `EB8y…pump` and `8GXB…pump`). The D-058 word hero prints it at
display size on a demo wallet a judge will open, and a share card should never put a slur in giant type.

Rejected: dropping the token (it changes the results), showing the token name instead (it can carry the same word),
dropping 28K7 as a demo wallet (real users would still hit it).

## D-062 · 2026-12-04 · Every mint shown on screen carries a real name (orchestrator)
1. A displayed token never shows a truncated mint as its name when a name exists. Today the bake names only the ~12
   mints in its lookup set, so FKey shows `353b…pump` as its last swap and three top tokens, 28K7 two top tokens, and
   HfzG's top holding shows `1111…1111` (native SOL).
2. Names come from CoinGecko where the call is already made (the OHLCV response carries the token meta). The remaining
   displayed mints get one Helius DAS `getAssetBatch` call. Native SOL and wSOL map to `SOL` with no call.
3. The baked fixtures get their names through a names-only pass over the same client code (no re-bake, figures
   untouched), with the calls added to each `.meta.json`.

Why: a judge reads a top-tokens list with mint fragments in it as broken. Per mint, CoinGecko costs one call each on
Analyst (`tokens/multi` is Enterprise-only); Helius names them all in one call. `docs/research/why-both.md` gets the row.

Rejected: raising `SYMBOL_LOOKUP_CAP` (one CoinGecko call per name, and it still leaves a cap), a full re-bake (the
wallets have traded since, so every figure and test would move again).

## D-063 · 2026-12-04 · The quiz skips a question whose answer is a tie (orchestrator)
When the top tokens tie on swap count, "which token did you trade most?" has two right answers, so Q2 is skipped and the
quiz moves on. A tie-broken clone keeps the kind-order test; the real FKey data (a 3-swap tie) keeps the skip test.

## D-064 · 2026-12-04 · Generated motion objects, made with Google's models through a pipeline in the repo (cube)
1. The reference animation is one glossy 3D object per screen in a heat-map iridescent finish that rises out of a
   blurred glow, transforms into a second object and settles in a halo while the glow pulls back to the edges.
2. Google's models make every generated asset: a Gemini image model for the object stills, Veo for the motion (image to
   video, first and last frame for the transforms). This replaces Codex as the generator in D-054. D-054's other points
   stand: no SVG art, iterate in loops, show options. Higgsfield stays out.
3. The palette is ours, not the reference's: hot coral, pink, magenta, violet, electric blue, amber highlights. The
   reference's green and teal rims are dropped (D-052, D-059); the no-green hue check runs on every frame.
4. The pipeline lives in `scripts/motion/` with a manifest of every prompt, model, seed, cost and output. Clips ship
   from `public/motion/` as small muted inline video with a still poster; reduced motion gets the poster.
5. Layout on an object screen: headline above, the object in the middle, the body below. The middle is calm except for
   the object.
6. The key is `GEMINI_API_KEY` from the shell. It is used only by the pipeline, never at runtime, never on Vercel, sent
   as a header and never in a URL, and never printed.

Why: cube, Dec 4: "use Google to generate everything", with a whole workflow, after pointing at the clip.

## D-065 · 2026-12-04 · Motion objects ship by tier; the recurring coin is a plain coin (orchestrator, from VISION)
1. The full run follows `docs/design/motion-objects.md` by tier: P1 (17 clips) after the orchestrator passes MO's pilot,
   then P2. P3 (ticker, fees, solmoments, percentile) and the quiz get no clip unless time and the spend cap allow; they
   keep the aura alone. A screen with nothing to show is better than an object that says nothing.
2. The recurring coin (C0) is a plain glossy coin with an embossed ring and no mark. No real token's logo, ever (D-064).

Why: MS named quiz, percentile and ticker as the weakest screens for an object. cube asked for the clip's kind of motion
on the story, not for an object on every screen.

## D-066 · 2026-12-04 · Placeholder art never ships (orchestrator)
1. In a production build, an art id not listed in `GENERATED_IDS` renders nothing: no hero, overlay, carried element or
   kit shape. The screen stands on the aura base (D-059) alone.
2. Labeled placeholders stay in development builds and on `/dev/*` pages, where they mark the empty slots.
3. A test pins both cases. It checks that no rendered production markup contains `ph-` or the word PLACEHOLDER.

Why: `GENERATED_IDS` is empty, and every art slot shows a "PLACEHOLDER" sticker (RS3b contact sheet, Dec 4). Generated art
waits on Google billing (D-064). Main must be able to ship the aura base without showing judges an unfinished slot.

## D-067 · 2026-12-04 · Tickers display in uppercase (orchestrator)
Every token label shown to a person (slide, hero, chip, punchline, card, share image, OG) is uppercase. The change
happens at the display boundary that already applies the slur mask (D-061), uppercase first and the mask second.
Stored data, fixtures' raw fields and mint addresses keep their source casing. Baked punchlines are re-rendered
offline (`pnpm demo:rerender`, zero calls).

Why: the deck showed `MIHAO` in a hero, `mihao` in a chip and `Hypurr` in a list on the same wallet (review notes, Dec 4).
One rule reads as one product.

## D-068 · 2026-12-04 · Nothing drawn is ever shown; every visual is generated and moves (cube)
**Context.** cube on the intro comet (VISION 2026-12-04 ~18:47 UTC). The comet is `ph-comet.webp`, a procedural
placeholder, and every art slot is one: `GENERATED_IDS` is empty. Both generators are blocked on cube. Codex's stored
session fails its token refresh with HTTP 401 (re-tested 18:49 UTC); the Google key is on the free tier (429, 18:38 UTC).

**Decision.**
1. Every visual on a screen is generated raster that moves: a Google motion clip (D-064), or a short frame sequence
   generated with Codex's image model. Both play through one player, `components/motion/MotionObject.tsx` (mp4, webm,
   poster), so a screen does not care which generator made its object.
2. Placeholders render nowhere outside `/dev/art`, the dev server included. Until an id is in `GENERATED_IDS`, its slot
   renders nothing and the screen is type on the aura. This amends D-066 point 2.
3. Kit shapes and procedural masks never ship and never show in review.
4. A Codex frame sequence must hold the object's shape from frame to frame. If the frames wobble, that object ships as a
   generated still with CSS motion (float, slow turn, glow breathing), and the review says so.
5. No prompt names a brand, artist, product, service or the reference (as in D-054 and D-064).

**Why.** cube reviews on the dev server, and a labeled placeholder there reads as cheap vector art, which is exactly what
cube keeps rejecting (D-054). One player keeps the two generators interchangeable while both wait on cube.

## D-069 · 2026-12-04 · The card's rows have one owner: the share model (orchestrator)
**Context.** Reviewing lane S1's contact sheet, the third row of the card on screen and of the share PNG differed on
three of four baked wallets (HfzG: "You traded on 6 different days…" on screen, "$174 saved by selling NKT on July 4…"
in the PNG). The screen face built its rows from the slide view (`chips`, `moment`); the PNG from `buildCardModel`
(`lib/card/model.ts`). `CardSlide` received the share model and ignored it.

**Decision.**
1. The share model's `rows`, title, short address and period are the card's content, on screen and in the PNG. What
   you see on "Your card" is what Share sends.
2. The slide view's card `chips` and `moment` are only the fallback when there is no share model.
3. `/dev/deck` passes the same share model as `/w/`, so review shows the real card.
4. The drawn comet is gone from both server images (share PNG and landing preview, lane S1 `42fa979`); `lib/card/comet.ts`
   is deleted (D-068).

**Why.** D-058 (one owner per fact) applied to the card: two builders drifted apart without anyone deciding it. The share
model's rows are the richer set (dead tokens named, the dated sale with its figure), and they are what leaves the app.

## D-070 · 2026-12-09 · One story per wallet: slides never contradict each other (orchestrator, from reviewer R1)
**Context.** Reviewer R1 walked the four baked wallets on production. The receipt's "top token" was the top by dollars
while Top five and the quiz ranked by swaps (FKey: ART vs a Top five without ART; 28K7: quiz answer T*RD EB8y, Top five
led by SI); graveyard death dates fell before the wallet's own trades (5FZf DOOD died May 3, first traded May 4) and
"lived N days" counted from the wallet's first trade; the card said "stopped trading" where What if said "fell 78%"; the
SOL comparison appeared word for word on two screens; HfzG was "The Escape Artist" while still holding the token at a loss.
**Decision.**
1. "Most traded" means most swaps. One ranking (`extras.topTokens`); the top token is its outright No. 1, none on a tie
   (as D-063); labelled "Most swaps" (or "Only token"). The busiest day shows only that day's own leader.
2. A token's death date is the later of the last day with $100+ volume and the wallet's own last trade of it; a token the
   wallet traded within 30 days of the report date is not dead. The span reads as what it counts ("dead N days after your
   first trade"). A dodged sale's wording matches What if ("before it fell" when a drop was measured).
3. The "against just holding SOL" rows live on What if; SOL's year drops them when What if shows them.
4. Escape Artist never applies to a token the wallet still holds ($1 or more).
Stored reports (the baked four included) go through `reconcileReport` (`lib/report/consistency.ts`), which applies the
same rules from dates the report already holds, so no re-bake is needed.

## D-071 · 2026-12-09 · Busy wallets: slim cached months, resumable fetch, honest "too busy", refunded starts (orchestrator)
**Context.** Reviewer R3 on production: three busy non-trader wallets (about 1,000 transactions a month) failed in
fetch-events with 503 `CACHE_UNAVAILABLE` ("the service is busy right now"), reproducibly. The busy-wallet lane measured
the cause: each month was cached whole as raw transactions plus Parsed Events, 28.2 MB for a 1,000-transaction month
(135.8 MB at the 5,000 cap) against Upstash's 10 MB request limit; a 5,000 month also ran 67 s in one step (limit 60 s).
**Decision.**
1. Cached months keep only the fields normalize and the signer check read (`slimTransaction`, `slimParsedEntry`; key
   `helius:txs:v2`); 1,000 months are 0.94 MB, 5,000 months 5.35 MB. The month cache is best effort.
2. fetch-events advances one paid call at a time and checks a 40 s step budget before each; a month resumes from a cursor
   in the job state across steps. Paid calls per wallet are unchanged (same pages, same label batches, same 5,000 cap).
3. A value over 8 MiB is refused before sending; a size refusal reads as `WALLET_TOO_LARGE` ("too busy for us"), never as
   "the service is busy".
4. A start that ends as not-a-wallet, `STAGE_FAILED` or `REPORT_INVALID` is given back, once per job, while its hour is
   open. `WALLET_TOO_LARGE` and `BUDGET_EXHAUSTED` keep the charge. The step limiter and the daily breakers still bound spend.
5. The not-a-wallet screen's button goes back to the focused address field.

## D-072 · 2026-12-09 · The opener, persona and card point only at what a screen showed (orchestrator, narrative lane)
**Context.** Reviewers R1 and R3 on production: the intro said "KMNO carried your year" for a 1x trade worth $0.20 that no
later screen paid off; a farmer was "The Escape Artist" for an airdrop claim-and-dump no screen showed; HfzG's card led with
a sale no screen showed; staking-only and dormant wallets got "come back after your first trade" and a share pill with no
card; swap-only counts ("Active days", "when you showed up") read as all activity.
**Decision.**
1. The intro opens on a moment the deck pays off: a best trade of at least 2x and $20, a dodged sale that saved $20 or
   more, or the missed sale What if leads with; otherwise a line for the deck's shape. Its hero tag names the moment
   ("your toughest sale", "your best trade", "your best-timed sale") and never repeats the sentence under it.
2. Persona reasons and card rows reference only facts a screen of the same deck shows; a dodged sale What if does not
   show never makes an Escape Artist or a card lead; a one-token holder's card shows what is still held.
3. Counts built from swaps say so ("Days traded", "You traded on N days", "Your first trade"); the drawer says transfers
   and staking are not counted. A wallet with transactions and no swaps gets intro, a transactions receipt, SOL's year and
   an honest card screen, no share pill; a wallet with nothing in 2026 says so.
4. The SOL comparison leaves out stablecoin-to-stablecoin conversions (USDC, USDT, or a token whose own price stayed within
   5% of $1 for 14+ days). SOL's year starts on January 1. Drawers count the amounts that had no purchase price.
5. Truncated reports say why ("we stop reading a wallet at 5,000 transactions").
Open, not built: stake detection (normalize would keep program ids), a last-active date for dormant wallets (one extra
Helius page per wallet), a no-purchase-price flag for airdropped tokens.

## D-073 · 2026-12-09 · Cut reports name their window and drop what the cut makes untrue; Sniper is not a Grinder (second lead, from reviewer R2)
**Decision.**
1. A report cut at the 5,000-transaction cap names its real window on the persona setup ("So, who were you from
   January 1 to January 4?") and on the share card's fallback leads ("trades from Jan 1 to Jan 4", "dead tokens you
   traded from Jan 1 to Jan 4"). The fetch still reads oldest first; reading newest first would change every busy
   wallet's numbers six days before submission.
2. A cut report shows no "If you had kept the SOL instead" comparison (What if row, card lead, share moment, metrics).
   Verified in code: the pipeline prices at request time and `holdSolResultUsd` runs every lot with no visible sale to
   the as-of day, so lots sold after the cut ran to today on both sides. `solyear` already gated its comparison this
   way. Known and left open: the card's "Result through <date>" still includes those lots' unrealized value at today's price.
3. D-049's order stands, but The Sniper does not fire for a wallet at Grinder pace (20+ trades per active day): one quick
   2x among hundreds of daily trades is no pattern. Such a wallet falls through to Escape Artist, Gravedigger, Grinder.
4. Layout: the rhythm calendar caps each week column at 1.25rem; a word hero (no digit) drops the 96 px number floor.
5. Loading note: "Busy wallets can take up to two minutes" (R2 timed 76 to 111 s).

## D-074 · 2026-12-09 · Art provider is OpenAI through Codex (cube)
**Decision.** Generated art comes from OpenAI through the Codex path (`scripts/art/frames/runner.ts`), not Gemini; D-064's
Gemini video plan is set aside. Status at decision time: the VPS Codex auth-check fails (401 token refresh failed); a
device login was started and its code sent to cube through the coordinator. Next: auth-check, then the art pipeline with
a modest budget, checked on the live site.

## D-075 · 2026-12-09 · Cut reports value holdings at the cut day; LST conversions are swaps; "Failed" is fee-paid only (third lead, from R4a/R4b)
**Decision.**
1. A report cut at the 5,000-transaction cap values what it still holds at the cut day's close (`valuationCutoff` in
   `lib/report/stages/pipeline.ts`, the `valueAt` argument of `priceAndMeasure`), not today's price: every sale after
   the cut is unseen. Counterfactuals and the graveyard keep the request date, because a token's price after a sale and
   its death are market facts (What if already says "Prices up to 30 days after each sale"). The SOL comparison stays
   off cut reports (D-073). Reports cached before b700a3e keep the old valuation until their 7-day TTL.
2. SOL to and from liquid-staking tokens through Marinade (`MarBms…`) and the SPL stake-pool program (`SPoo1…`, JitoSOL
   and others) is a swap: a priced token exchange, not native staking. Before, they read as "unrecognized exchange".
3. The receipt row is "Failed, fee paid" and counts only failed transactions this wallet paid the fee for. A failed swap
   someone else sent that only listed the wallet no longer counts. The chain-wide figure R4b compared against counts
   every failed signature that mentions the address, so it stays higher by design.
4. A cut report's slide 1 and receipt never say "year": "Your stretch", "Part of your 2026", "One sale in this stretch
   still stings", "Your stretch, itemized" (`INTRO_CUT`).
5. Totals caps its hero at 17svh and tightens gaps up to 820 px tall: measured with Playwright on HfzG, overflow went from
   0/91/74 px to 0/0/0 at 375x812/375x667/1280x800, and on 5FZf (cut line shown) 0/0/0.

## D-076 · 2026-12-09 · Cut reports never say "year"; multiples land whole; spent quiz options advance (fourth lead, from R4a/R4b)
**Decision.**
1. A report cut at the transaction cap names its stretch everywhere a "year" was left: the Share button ("Share your
   stretch"), the In numbers headline ("Your stretch in numbers") and trades tag, the day-one tag, six sublines (quiz,
   day one, rhythm, story, persona, card), and the share page explainer ("Jan 1 to <date> of one Solana wallet's
   trading"). One constant, `CUT_COPY` in `lib/slides/copy.ts`; SOL's own year slides keep "year" (it is SOL's).
2. A multiple hero (best trade, What if) lands whole and never counts: counted from 0.0x it showed values under 1x next to
   a profit (R4a: "0.9x" beside "Profit $19").
3. Once the quiz answer shows, its options carry `data-advance-tap`: the shell reads a tap on one like a tap on the body.
4. The rhythm slide drops a longest streak that holds every active day (it only repeated the hero on short cut windows).
5. What if: "Against just holding SOL" is a real `h3`, bold, with a rule, above the result rows.
6. A no-swap wallet's receipt and sentence count the transactions that brought in free tokens (only when that count fits
   inside the transactions counted).
**Why.** Reviewer passes R4a/R4b; the cut-report copy was the last place a cut report claimed a year it did not read.

## D-077 · 2026-12-09 · The intro clip ships from Codex frames; review 5 leftovers (fifth lead)
**Decision.**
1. Codex 0.160 (ChatGPT login) does generate images: its image tool saves them to
   `$CODEX_HOME/generated_images/<session>/exec-<id>.png` (default `~/.codex`), never into the working directory, and the
   sandboxed model cannot copy them out. That was the whole "no-image" failure. `runner.ts` now copies the newest image
   written there during the call (`newestGeneratedImage`). One frame takes about 1.5 minutes; the 12 intro frames took
   about 17 minutes on the ChatGPT plan (no per-image bill).
2. The assembler normalizes every frame to 1080x1920 before interpolating (Codex returns odd, varying sizes such as
   941x1672 and 941x1671, which libx264 refuses) and encodes WebP posters through ffmpeg's libwebp (no `cwebp` here).
3. The intro clip (12 frames, gift box to coin, 6 s; mp4 332 KB, webm 491 KB, poster 25 KB; no green, shape jump
   0.52 against 0.6) plays in the intro's middle band in place of the comet (which never rendered in production: kit art
   is not generated). It is sized from the band's height and its frame fades out through a radial mask, because the
   screen blend cannot reach the aura from inside the slide's stacking context (a dark rectangle showed). The band's floor
   drops from 176 px to 120 px (112 px under 700 px of height) so the hook fits at 1280x800.
4. Review 5 leftovers: the graveyard's tombstones read in death order (same cap, the most-traded dead tokens); the shell
   measures the More cue again once it reserves the footer, and on content resize, so 8 to 52 px overflows show MORE;
   a wallet whose trades priced nothing (a Jupiter Perps wallet) drops the receipt's "Tokens 0" and "Volume $0.00" rows
   and the "against just holding SOL" comparison when both sides round to $0.00; the small print never says "worth about
   $0.00"; the quiz's lowest chip reads "1" instead of "Under 2".
**Why.** cube's D-074 (art via OpenAI) and reviewer 5. Perps are not named in the deck: the report holds no perps data,
and adding it needs Helius probes this VPS cannot make (no keys).

## D-078 · 2026-12-09 · Motion objects ship through one clip band; Jupiter Perps named by transaction count; RALPH's 61x holds (sixth lead)
**Decision.**
1. Every screen's generated clip renders through `components/motion/ClipBand.tsx`: a `flex-1` band between the words
   above and below, so it fills only the space they leave; under 64 px of band the object is hidden (container query);
   the band cancels its parent's gap, so a screen with no room lays out exactly as before. The intro keeps its 120 px floor.
2. Measured free space on the four baked decks (a temporary manifest pointed every wired screen at a real clip): persona
   185 to 431 px, ticker 153 to 377, day1 96 to 263, SolYear 0 to 217 have room at 375x667 or 375x812; busiest, top5,
   held and totals only at 812 tall; quiz (63 px at most) and rhythm almost never. Codex time goes to the screens with
   room first. Card and graveyard get no clip: the real card and the real tombstones are those screens' objects.
3. Codex runs are serialized by a private lock, not the machine-wide heavy lock (they are network calls, and holding the
   heavy lock for 6 minutes per object starved tests and builds). Two Codex runs must never overlap: the runner takes the
   newest image across all Codex sessions, so parallel runs would swap frames.
4. Jupiter Perps: `coverage.perpsTxCount` counts the wallet's own successful transactions (signer or fee payer) that call
   `PERPHjGBqRHArX4DySjwM6UJHiR3sWAatqfdBS2qQJu`, from the program list the Helius fetch already keeps (no new calls).
   Transactions, never positions: an open and a close request look alike without instruction data. Shown once: a ticker
   fact, or a second sentence on a no-swap deck's totals. A token the Perps program pays out is a transfer in, never
   "free tokens". Cached reports lack the field and show nothing until rebuilt.
5. RALPH's 61x on DNfuF1L6… (cut Jan 21) is correct: highest daily close with volume in the 30 days after a launch-day
   sale (Jan 5), divided by that sale's own USD price; counterfactuals price to the request time, not the cut day, and the
   same report has other tokens' lows after Jan 21. Jan 21 being the cut day is a coincidence. Not independently priced:
   GeckoTerminal's free API refuses data older than 180 days and RALPH has no CoinGecko coin id.
**Why.** The brief for the sixth lead (rest of the motion art, RALPH, perps) and cube's D-074.

## D-079 · 2026-12-09 · Critic loop round 1: a dark persona card, the win leads, no repeated facts, faster reveals (seventh lead)
**Context.** cube: "multiple rounds to make it look amazing overall and enter a loop where you have an improver and a
critique". Round 1's critic (fresh agent, 28K7 / HmGu / DNfu at 375x667 and 1280x800) ranked 18 findings.
**Decision.**
1. The card (slide face, 1080x1350 poster, 1200x630 OG) is dark with the persona's chrome object (settled frame 8 of its
   clip, `public/card-art/persona/`, each file under 120 KB) and one hero line taken verbatim from an existing row (D-072
   holds). Supersedes D-068's cream, type-led face; the flip's cream back stays.
2. Trades ends on two equal halves, win on top (chip, multiple, profit in $), loss below; the end frame settles by ~2 s.
3. One shared reveal clock: hero visible by ~600 ms, screen settled by ~1.6 s (phases 200/400/1500 ms, count-up 1 s).
4. No fact twice in one deck: rhythm leaves out the busiest day when the busiest screen shows; the small print drops
   facts the receipt or busiest screen showed and leaves the deck under 2 facts; the fees screen stays out when the
   receipt shows fees; the Perps line then moves under the receipt (shown exactly once).
5. Rhythm grid: a 7-column calendar up to 6 weeks, week columns beyond, dots capped at 14 px.
6. The cover no longer promises the next tap ("We'll get to what it cost."). The quiz answer shows inside the picked
   option. The missed-sale What-if names its method (highest daily close in 30 days, left behind = sold × rise) and the
   $ sold (left behind ÷ (multiple − 1), exact from stored fields). Graveyard list rows say "Dead on day one" too. An old
   stored SOL year that starts after Jan 1 names its real start date.
7. Percentile stays hidden: the sample has 59 wallets after the bot filter, under the 100 minimum (honesty rule).
**Why.** Round 1 findings R1-01, 03, 04, 05, 06, 07, 08, 09, 12, 13.

## D-080 · 2026-12-09 · Critic loop round 2: honest averages, an explained SOL result, a full-width card, a portrait download (seventh lead)
**Decision.**
1. Averages say "about N a day on average", never "at least". The What-if SOL block explains "Your result" as realized
   plus paper gain on held tokens (two parts that add to the row); figures were correct (4DaB: -$221 + -$898 = -$1,119).
2. The missed-sale cover tag is "the one you let go too early" ("toughest" belongs to Trades only); when it is also the
   best trade, What-if says "Even your best trade: …".
3. No fact twice, wider: the small print drops the busiest-day count when busiest or rhythm shows it; DOA folds into the
   graveyard's Method when its token is already a tombstone (deck keeps ≥ 10 screens); persona reasons call back
   instead of restating the screen before. Top-1 > 80% of trades: top five shows No. 1 only. No win and a loss under
   $50: no Trades screen (≥ 10 screens kept). The Perps line adds "We count swaps, so perps aren't in these numbers."
4. Card face fills the column; a hero with a figure shows figure + label (missed sale reordered, same facts, D-072);
   the persona's own reason wins the hero where the card has it. Share: one id per report (session and server index,
   90 days, same rate limit); a contained link field with Copy; Download saves the 1080x1350 poster; the share page
   shows the poster under 768 px.
5. Layout: Trades keeps its header; the cut disclosure sits under the receipt's setup (on 5FZf the receipt's last row
   now sits under MORE: the honesty line wins over "Most swaps"); rhythm under 14 days is one dated row; cuts of ≤ 31
   days say "N days of your 2026"; graveyard keeps its title, shows 4 graves as a 2x2; slides crossfade (no black
   flood); the What-if doors are frosted; a hidden clip band leaves no gap; "Tap to continue" unless a mouse and ≥ 768 px.
**Why.** Round 2 findings R2-01 to R2-12, R2-14, R2-15, R2-17, R2-18.

## D-081 · 2026-12-09 · Critic loop round 3 fixes: What-if hero is the saved/missed $, a real landing, a framed desktop (eighth lead, AWS)
**Decision.**
1. What-if: when a sale exists, the saved or missed dollars are the hero ("saved by selling before the fall" / "left
   behind by selling too early"); the vs-SOL rows no longer render there. SOL's year carries the comparison with its
   window named: "Against just holding SOL, over the days you held each token". SolYear drops the "SOL fell N%" line
   that restated its hero.
2. No line restates its hero: the Trades loss sentence drops the $; Top five drops the token chip; the intro hook names
   no token (the token appears once, in the hero). SOL moments shows the worst day only, and only when it is negative
   and high and low differ (SolYear already shows both).
3. Landing: no "No wallet found" headline. "Connect wallet" (opens Phantom when no wallet is detected; "Works with
   Phantom") sits beside "Show my year" so both are above the fold at 375x667; one primary button. One persona still
   (`got-away.webp`, existing art) beside the subline; sample chips carry the persona title from each baked report.
4. Desktop ≥ 1024 px: the phone column is framed (radius, border, soft shadow), Previous/Next beside it, type 1.15x when
   the window is ≥ 760 px tall. Phone layout unchanged (all rules inside the media query).
5. Minors: top-five ties by trade count then $, copy says "trades"; zero receipt rows hidden; one graveyard kicker
   size; rhythm dots tinted by trade count, unlit dot 28% ink; card figure is the share images' lavender in the deck
   too; Share full width; share-page privacy line is small print.
**Why.** Round 3 findings R3-02 to R3-12 (R3-01 shipped in a3a0829). cube: "multiple rounds to make it look amazing".

## D-082 · 2026-12-10 · Critic loop round 4 (final) fixes: no sale before its buy, one "Your result", Share on desktop (eighth lead, AWS)
**Decision.**
1. A trade half's buy date is the latest buy on or before its sale, or none ("sold April 17"). Guarded three times:
   summarize, `reconcileReport` (drops a buy date after the sale), and the view-model at render (cached reports).
2. What-if names the sale's own day when it differs from the best trade's sale day ("you sold $494 of MUMU on May 12,
   2 days before it went 1.5x"). The vs-SOL fallback keeps one definition of "Your result" and says "against just
   holding SOL" once; its setup is "Your year, next to SOL."
3. The card face's desktop max height follows the 1.15x frame, so Share shows at 1280x800 and 1440x900.
4. No restating: Volume row dropped when it is the hero; rhythm line starts at "Your busiest was…"; day one says "It was
   TOKEN." under the "first trade of the year" kicker. "Most swaps" → "Most traded". Card dead tokens follow the
   graveyard's order. Day one: "Your last trade came N days later." (no "still going").
**Not done.** R4-07/08 mint suffix on ambiguous or copycat symbols across every screen (the view-model and card use raw
symbols; invasive this late), R4-11 landing still on a black square (needs a new crop: VPS art run), R4-12 top-five
truncation, R4-13 share page "Make yours" under the poster at 375, R4-14 empty lower half on desktop What-if.
**Why.** Final critic round 4 (Ciee2D3n…, 2ixx1swq…, EQmbv2nE…): 1 blocker, 3 majors.

## D-083 · 2026-12-10 · Leftovers: keyed landing poster, one token label everywhere, share CTA on phones, centred desktop What-if (ninth lead, VPS)
**Decision.** R4-11: the landing poster is new Codex art (open capsule and coin, got-away still as reference), keyed so
its ground is transparent (alpha = brightest channel, colour un-premultiplied: equals a screen blend on any background),
240x360 webp, `scripts/art/make-landing-poster.sh`. No black square. R4-07/08: one labelling rule for every screen, the
card, the share payload and the OG image (`lib/content/token-label.ts`): a ticker gets a space and the first four mint
characters when another mint in the report has the same ticker, or when the ticker is in `lib/content/canonical-mints.ts`
and the mint is not the real one. The table holds only mints proven by a CoinGecko response (stored fixtures for SOL,
USDC, WIF, PIPPIN; public `coins/orca` and `coins/solana/contract/<mint>` for ORCA, JUP, BONK); RAY, PYTH, JTO, POPCAT,
USDT stay out until proven. Caps keep the suffix whole and shorten the ticker. R4-12: top five rows take up to 20
characters and wrap. R4-13: the share page puts a phone-only "Make yours" in its top row (the poster fills the first
screen). R4-14: desktop What-if centres its block in the frame (as quiz and DOA do); phones unchanged.
**Why.** Round 4 leftovers. A copycat shown as "ORCA" or two different MUMU shown alike reads as a wrong fact.

## D-084 · 2026-12-10 · Critic round 5 (ninth lead): feathered poster, "one sale … rose another", "Quiet after your trade"
**Decision.** Critic round 5 (fresh agent, live app, new wallets 44S7K1pt… and G5L1CEjT…, 375x667 and 1280x800): 0
blockers, 3 majors, 4 minors, 3 polish. Fixed the majors. R5-01: the keyed landing poster's glow ended on hard vertical
edges; its alpha now fades to zero over the outer 14% (x) and 10% (y) of the frame. R5-02: G5L1's What-if said "Even your
best trade: you sold $105.84 of GEEG 1 day before it went 3.6x" next to a 4.5x, +$341 best trade; it now reads "Even your
best trade kept running after one sale: you sold $105.84 of GEEG 1 day before it rose another 3.6x" (one sale of the
trade; the multiple counts from that sale). R5-03: when a dead token's death date is the wallet's own first-trade day (no
$100 day after it; the method's "or your own last trade if later"), stones say "Quiet after your trade", rows "Quiet from
<date>", notes "had no $100 day after the day you first traded them", instead of "Dead on day one" / "Day one, <date>".
Left (minor/polish, per the brief): R5-04 SOL block's "Your result" and "-$2.29 if kept SOL" under "Down 50%"; R5-05 fees
"not counted" vs "$11" between wallets and "Failed, fee paid 79"; R5-06 graveyard "+12 more" line hidden under MORE at
375; R5-07 taps ignored for ~2 s during a slide's intro, and the quiz's first press reveals the answer; R5-08 card face
has no attribution of its own (exports do); R5-09 "WINSTON 7Y2C" wraps, ANSEM (often copied) has no suffix (not in the
proven table); R5-10 card "3.6X" close to its line. Also seen: `/w/<address>?at=…` posts a new report start.
**Why.** Brief: one short critic pass, fix anything above minor, then stop.

## D-085 · 2026-12-14 · The demo pool lives in code; "Surprise me" leads the landing's examples; DEMO_WALLETS only adds
**Decision.** The landing's examples are a demo pool in `lib/report/demo-pool.ts`: the four baked wallets (5FZf, FKey,
28K7, HfzG), each with the persona its own deck picks and a one-line, third-person label written from that deck's
persona reason ("Let go of MIHAO too early."). The pool is always served; `DEMO_WALLETS` adds wallets after it instead of
replacing the list (D-035's "set but empty means none" and "a value replaces the list" are withdrawn). The landing block
stays a 2x2 grid of the same height: "Surprise me" (filled; a random served wallet, never the previous pick in the
session, its persona and line shown for 550 ms before the deck opens; a plain link to 5FZf without JavaScript) and head
to head on the first row, the two featured wallets (5FZf, 28K7) as persona chips on the second. No pool wallet shows a
`.sol` name: on 2026-12-14 none of the four owned an SNS domain (`sdk-proxy.sns.id/domains/<address>` returned `[]` for
each; the same endpoint lists domains for toly.sol's owner, so the empty answers are real).
**Why.** Production's `DEMO_WALLETS` was set on Dec 2 to the three wallets baked then; HfzG was baked later and the value
was never updated, so `/w/HfzG…` on the live app started a paid Helius and CoinGecko job although its report is
committed. With the pool in code, landing and report route read one list and a stale env value cannot turn a baked
wallet into a paid run. The brief asked for 2 to 3 named wallets and a pool of 6 to 8; this VPS has no provider keys
(no `.env` in any worktree, none in the environment), so no new wallet could be baked, and an unbaked pool wallet would
start a paid job. A verified pool of four beats an unverified pool of eight. Labels are claims: `tests/lib/report/demo-pool.test.ts`
holds each persona equal to the deck's pick, each named token inside the deck's own reason, and no digit in any label.
**Rules out.** A pool wallet without a committed fixture; a `.sol` name not checked to resolve to the address; a label
that states a number or fact the deck does not; an env value that removes a baked wallet from the served list.

## D-086 · 2026-12-14 · One NFT screen: what the wallet holds now and its top collection, nothing about the year (nft-slide lead)
**Decision.** A new `nfts` screen, built from one Helius DAS `getAssetsByOwner` page (limit 1,000) fetched in the render
stage. It makes two claims only: how many NFTs the wallet holds now (non-burnt items with an NFT `interface`), and the
verified collection with the most items, by name, when it holds two or more. The screen skips by the existing rule (no
view data, `planDeck` drops the slot) when the call failed, the page came back full (the count would be a floor), any
item failed the schema, or the wallet holds fewer than three. It sits after `held` (holder, thin) or `top5` (heavy,
degen, graveyard), is one of the no-swap screens, is no reserve, and has no card moment. The call runs inside
`counted(ctx, "render", [helius.budget])`, so it counts toward the per-client cap and the global daily Helius breaker;
the daily budget (2,000) is unchanged. `pnpm demo:bake --nfts-only` patches the field into existing demo fixtures
with one DAS call per wallet and no other provider call. Each wallet gets its own budgeted client (3 calls: the call
plus retries), never one budget shared by the list. A failed call (budget, HTTP, key) writes and promotes nothing for
that wallet and makes the run exit 1. A full or malformed page writes the fixture without `extras.nfts` and says so
(PR #4 review: a shared 3-call budget let the fourth wallet be promoted silently with no NFT data).
**Why.** The brief asked for one NFT screen backed only by the real response. DAS carries no acquisition or disposal
dates, and the year's transaction history sees only standard SPL NFTs through token balances (not compressed or Core
NFTs), so "picked up this year" and "let go" would silently understate: those claims are skipped, not guessed. DAS also
cannot tell a chosen NFT from an unsolicited airdrop, so the copy says "in this wallet", never "collected", and the drawer
says airdrops count.
**Rules out.** Acquisition or "let go" counts; "collector" or taste language; NFT values or floor prices; the word "mint"
(D-026); a second DAS page or any raise of the Helius daily budget for this screen.
**Collection names are untrusted.** DAS "verified" only means the collection's own authority signed, so a spam airdrop
can be the top verified collection and carry a phishing link as its name. A name that looks like a link or a domain is
never shown (the screen falls back to the plain count line), and slurs in a name are masked as D-061 masks tickers
(`showableCollectionName` in `lib/slides/beats/nfts.ts`). The stored `extras.nfts` keeps the name whole.
**Open.** No Helius key on the VPS: the four demo fixtures are not patched yet, so the screen is skipped on the demo
path until cube runs the patch (WAITING-ON-CUBE › Data). `collection_metadata` and the `options` parameter name are
from Helius docs, not a live probe.

## D-088 · 2026-12-14 · The ledger and "your books": hybrid source, one flagged write, a screen not linked from the deck (ledger-v1 lead)
**Decision.** A versioned ledger (`lib/ledger/*`, `schemaVersion: 1`) per wallet: per-token positions on moving-average
cost basis, daily rows with the SOL-hold counterfactual, and the Report's `coverage` block verbatim. Two sources (cube,
hybrid): live reports run with `LEDGER_V1=1` thread the in-memory pricing ledger out of the price stage (optional
`ledgerSeed` on the price state) and get full positions; anything else, the four baked fixtures included, gets a
Report-only ledger (`source: "report"`) where everything the Report does not carry is null, never zero. One write,
`wallet:<address>:ledger` with a 90-day TTL, after assembly, behind `LEDGER_V1 === "1"`; a failed write is logged and never
fails the report. `/w/<address>/books` and `/w/<address>/books/ledger.json` read the stored ledger, else build one on the fly
from the finished report, and never write. `pnpm ledger:check` fails when a rendered number is not a tagged ledger field
or the ledger/export lacks coverage.
**Why.** The wrap is the door; the record is the utility. A Report-only ledger cannot carry per-token PnL (the Report keeps
five headline tokens), and a re-bake would spend credits on the last day, so the fixtures show dashes and say why.
**Rules out.** Using `win`/`loss` as token PnL (evidence sales, not totals); a daily portfolio value (no per-day balance
series); a link from the deck (no deck changes in this lane); writing the ledger from the books page.

## Amendments
- **D-006 (amended 2026-12-02).** The trade list is built from Helius parsed events (D-009) and the CoinGecko-only
  fallback is removed (D-019). The D-006 wording that reads as "CoinGecko wallet trades are the primary trade source" is
  superseded for trade listing. CoinGecko stays primary for everything priced: OHLCV, death dates, SOL/USD, the
  percentile sample and the mint-to-coin lookup. `docs/research/why-both.md` carries the evidence.
- **D-066 (amended 2026-12-04 by D-068).** Point 2 no longer holds: placeholders render only on `/dev/art`, not in development
  builds or other `/dev/*` pages.
- **D-064 (amended 2026-12-04).** The video model is `gemini-omni-1.2-flash` (first and last frame, 3 to 10 s), not Veo. Lane MO
  reported Veo 3.1 shut down on 2026-10-22, and the orchestrator's models list (Dec 4) shows no Veo model. Stills stay on
  a Gemini image model. Generation waits on billing for the key's project (WAITING-ON-CUBE › Accounts).
- **D-035 (amended 2026-12-14 by D-085).** `DEMO_WALLETS` no longer overrides the baked list and an empty value no
  longer turns it off: the pool in `lib/report/demo-pool.ts` is always served and the env only adds wallets.

## D-087 · 2026-12-14 · Keep the content readable while motion shows what changed

The landing's title, form and sample are present at first paint. The poster and underline settle,
and Surprise me reserves the space of its longest pick before the user clicks. The 550 ms reading
window stays, and a second activation opens the revealed wallet immediately. Address resolution
uses the existing hint space. Loading text reflects the real job stage immediately, while the
progress track sweeps while indeterminate and steps when the server reports progress. The intro figure and the complete itemized receipt
are readable on arrival. The deck card and public poster share a short landing. Share and replay
controls appear with the card, and the public actions are available during image decode.

The new motion uses transforms and opacity, with 160, 320 and 640 ms steps and the deck's existing
deceleration curve. Reduced motion renders the final presentation with no new animations. The
existing WAAPI deck transition and all report figures and windows carry through.

## D-089 · 2026-12-15 · "Your books" from a saved wrap: say what it cannot compute, show only what it kept (books-real)

A judge pass found `/w/5FZf…/books` on production rendering Bought, Sold, PnL and Held as dashes for every row. Every
production books page today is built from the committed report alone (`source: "report"`): no stored ledger exists for
the demo wallets, the price stage's seed is kept only on `LEDGER_V1=1` runs, and there is no provider cache on disk. The
report keeps swap count and volume for its top five tokens, death and first-trade dates for the graveyard, and single
sales (win, loss, counterfactuals), never per-token buy and sell totals. Computing the four columns would need the
per-swap amount and price, which means new provider calls. So we take the honest path: a report-only ledger opens with
one sentence naming what it cannot compute and the missing field ("the amount and price of each swap"), then shows three
fully populated lists (most traded, graveyard, also in your wrap) with no money column at all. A missing cell says why
("not kept"; "no price" or "no swap" on a full ledger), never a bare dash. A full ledger (`pricing-ledger`) keeps the
sortable table. `pnpm ledger:check` enforces all of it: no bare dash, no money column on a report-only ledger, the
limits sentence present and verbatim, every position on screen.

## D-090 · 2026-12-15 · A token the wallet traded after its death date is not dead for this wallet; hydration must not depend on the engine (dood-hydration lead)

**Graveyard.** Rule 2 of `lib/report/consistency.ts` used to move a stone's death date forward to the wallet's last trade
when the wallet traded the token after its candle death (DOOD on 5FZf: died May 3, sold ~$3.3K on May 5, so the stone
read "May 4 → May 5, Dead after 1 day"). That claimed a token "stopped trading" on a day the wallet itself traded it,
and it disagreed with `/autopsy`, which excludes exactly that case (`death-date-before-a-wallet-trade`). Now the token
leaves the graveyard instead, in both places that decide it: `reconcileReport` (baked reports, deck, card, receipt) and
`tokenStatus` in `lib/report/graveyard/status.ts` (live pipeline returns `alive`). A trade on the death day itself
still counts as dead. The Method line says so: "last day with $100+ volume; a token you traded after that day is not
counted". The dodged-sale counterfactual keeps its own clamp (`diedAt` 2026-05-05), unchanged.

Deliberate pinned changes on 5FZf, nothing else moves: graveyard hero "4 of 25" → "3 of 25"; DOA quickest DOOD 1 day →
MANDO 2 days; gy-quick punchline "1 day" → "2 days" (`pnpm demo:rerender`, zero calls, one line); the receipt drops
DOOD's graveyard row (no `lib/receipt/*` edit). `/autopsy`'s published data is byte-identical (rebuilt, only
`generatedAt` differed, reverted).

**Hydration (#418).** Two causes, both fixed at the source. (1) `useMotionPreference` read `matchMedia` and
`localStorage` in `useState` initializers, so with reduced motion on (device or the Method drawer) the Aura's
`data-motion` was "live" on the server and "still" on the first client render, on `/` and `/w/<address>`. It is now
`useSyncExternalStore` with a `false` server snapshot, the repo's existing pattern (ConnectButton, WalletProvider); a
client-only mount (the deck) still reads the real value on its first render, and one toggle now reaches every user of
the hook. (2) Production `/autopsy` threw #418 on every load: `DeathTable` (a client component) formatted the peak with
`Intl.NumberFormat` compact notation, which printed `$88K` in Vercel's server runtime and `$88.0K` in Chrome for the same
88,011. The peak is now plain arithmetic, one decimal with a trailing `.0` dropped (the product's `trimDecimal` rule):
`$8.4K`, `$88K`, `$1.4M`. Rule going forward: text in an SSR'd client component never goes through ICU features whose
output varies by engine (compact notation, locale collation for display); plain digit grouping with an explicit
`"en-US"` stays allowed.

## D-091 · 2026-12-15 · Busy wallets: keep oldest first, let a flag raise the cap to 15,000, label three batches at a time (busy-wallets)

**Problem.** A judge's busy wallet (about 66 kept transactions a day) gets "January 1 to March 16": D-013 stops reading at
5,000 transactions, oldest first.

**Options weighed.** (1) Raise the cap, faster fetching. (2) Newest first, positions held at the window start valued at
that day's CoinGecko close. (3) Two-ended: the oldest slice plus the newest. Chosen: **(1)**. Why:
- It keeps D-013's basis correct by construction. A raised cap only moves the cut later: every transaction before the old
  cut is read exactly as before (`busy-wallet.test.ts` asserts the first 5,000 give the same events), so no number can
  change for a wallet under 5,000 transactions, and the four baked wallets are served from fixtures anyway.
- (2) changes the cost basis for every position opened before the window (an assumed buy at the window-start close), a
  new method on submission day with no real-run verification; cube closed PR #24 today calling newest-first "the right
  post-submission fix, but not today".
- (3) leaves a gap in the middle that every metric (moving-average basis, graveyard, counterfactuals) would have to
  understand. Too much surface for a freeze day.

**What changed.**
- `BUSY_WALLET_TX_CAP` (env) sets the cap for new reports, clamped to 5,000..15,000; unset keeps 5,000 (**off by
  default**: not yet verified on a real busy wallet with the new code). The cap is fixed in the job's fetch state at its
  first step, so changing the env mid-job cannot move a running report's cut. 15,000 is a size bound: 10,000 signed
  transactions in one month normalize to a 3.7 MB events blob, 15,000 to 5.6 MB, under the 8 MB cache-request guard.
- Parsed Events batches go `LABEL_CONCURRENCY = 3` at a time inside a month. Same 60-signature batches, same calls, same
  labels in the same order; the Helius limiter (5 a second) still bounds the rate. One failed batch in a group drops the
  month's labels exactly as before. This speeds every new wallet, cap or not.
- fetch-events yields after `MAX_FETCH_CALLS_PER_STEP = 150` calls as well as after 40 s (the client refuses call 201),
  and labels go to a blob every 1,800 entries so one step never builds one oversized value.
- Copy needs no change: the cut line reads the report's own count ("we stop reading a wallet at 10,000 transactions").
  The receipt JSON schema's description no longer says "5,000".

**Cost and time (estimates, not measured with the new code).** Prod run of today's code on a 3,088-transaction wallet:
73 s total, fetch-events 27.3 s for 78 Helius calls (13 pages, 65 Parsed Events), price 39.7 s (118 CoinGecko calls at
3 a second, bounded by 60 priced mints, so it does not grow with the cap). With three batches in flight the fetch is
limiter-bound at about 5 calls a second: a 5,000-transaction wallet about 110 calls / 22 s, a 10,000-transaction wallet
about 220 calls / 45 s, so roughly 65 s and 90 s end to end. 15,000 would be about 115 s; that is why the recommended
setting is **10,000**, not the maximum. Each 10,000-transaction report spends about 220 of the 2,000 daily Helius breaker
calls.

**To turn it on:** set `BUSY_WALLET_TX_CAP=10000` on Vercel production, run one busy wallet, check the job diagnostics
(fetch-events ms, Helius calls, no error) and the deck's cut line. Listed in `docs/WAITING-ON-CUBE.md`.

## D-092 · 2026-12-15 · Wallet names through SNS `.sns`; the primary name is display only; the Blink waits (solana-native lane)

**Names in.** The landing input takes `name.sns` and, for typed `.sol`, looks up the same label under `.sns`. SNS moved
every existing `.sol` name to `.sns` in 2026 with the same accounts and owners, paused `.sol` resolution at slot
452,825,395, and keeps newly registered `.sol` names on a new registry no SDK resolves yet. So a typed `.sol` says so
("SNS moved .sol names to .sns in 2026. toly.sns is 86xC…2MMY. Press Show my year again to open it.") and opens on the
second press; a `.sol` with no `.sns` twin says newer `.sol` names cannot be read yet. Not found, owned by a program
(not a wallet) and lookup failure each have their own sentence; none of them guesses an address.

**No SDK dependency.** `@solana-name-service/sns-sdk-kit` 1.0.1 does not run on our `@solana/kit` 8.4, so the reads are
a hand port (`lib/solana/sns.ts`, 272 lines), pinned against the SDK run on kit 6.9 for 10 names (bonfida, toly,
solana, raj, phantom, a, sol, mihao not found, jup and mert not wallets) and one primary name. The landing bundle only
gains the fetch helper (~2.4 KB minified); the chain reads run server side (`/api/sns/resolve`, `/api/sns/primary/[address]`)
on the Helius key when set, the public mainnet RPC otherwise, cached (1 h found, 10 min miss, 6 h primary) and limited to
240 lookups per IP per hour.

**Primary name: display only.** The cover tag and the card show the wallet's SNS primary name when it has one, in place
of the short address on the card. The deck asks once with a 1.5 s ceiling in parallel with the report and renders
without it; a stale primary (the name no longer owned by the wallet) is treated as none. The share PNG looks the name up
server side from the stored share's own address, never from the client; a failed lookup renders the short address with
the short cache. No number moves; none of the four baked wallets has a primary name today.

**Blink held.** `actions.json` and GET/POST `/api/actions/mint/[shareId]` (devnet, reusing `buildMintTransaction`
unedited) pass their tests and a devnet simulation with a funded payer, but no signed mint went through: the devnet RPC
faucet is closed and no funded key exists on the box. Branch `solana/blink`; `docs/WAITING-ON-CUBE.md` lists what ships it.

## D-093 · 2026-12-15 · The deck opens on the finding: intro, quiz, What if, graveyard, then the rest (wave-2 deck-open, PR #40)
**Supersedes** D-023's slide order, the wave-c / story-arc order per shape (`docs/plans/wave-c.md` 2.1,
`docs/design/story-arc.md` §4–5: receipt first, the peak near the end) and D-053's "build then peak" arc. Also D-076
item 1's wording: the cut-report share pill "Share your stretch" is now "Share" (still never "year").
**Decision.** Every shape runs intro → quiz → What if → graveyard → the rest of the year in master order → percentile,
persona, card (`DECK_ORDER` in `lib/slides/deck-shape.ts`). Thin and holder decks have no What if and open intro → quiz →
graveyard (HfzG keeps intro → quiz → totals, because it has no graveyard). The quiz asks about the sale the next screen
answers: mihao gets the regret quiz ($9,672), 28K7 the saved quiz ($339), FKey and HfzG the trades quiz.
**Why.** cube's 2026-12-15 positioning (VISION): lead with the finding, "Find the sale that cost you the most." The old
order put What if and the graveyard at screens 9–10, past where most readers stop.
**Holds.** Only order and copy changed. No deck number moved, and `git diff` on `tests/lib/golden` and `fixtures` was
empty. The read-through checked that no line refers to a screen not yet shown. The heavy-wallet pins (PR #35) were
written before this order landed and are realigned in PR #43.

## D-094 · 2026-12-15 · One tap settles and advances; the quiz keeps its gate; heroes never count up (wave-2 one-tap, PR #42)
**Supersedes** D-040's two-step tap ("first tap settles, next tap advances", `docs/design/motion.md` §5.1) and D-040's
"count to value" on hero numbers.
**Decision.**
1. A tap, Space, Enter or ArrowRight settles the current screen and moves on in the same gesture (`StoryShell.forward()`).
   The mid-transition queue, the back tap, the swipe and Previous/Next are unchanged.
2. The quiz keeps its gate (`WAITS_FOR_ANSWER`): an unanswered quiz would otherwise be skipped without its reveal, so the
   first press reveals and the next moves on. Under reduced motion the quiz mounts settled and one press moves on.
3. `WrappedHero` and `HeroNumber` render the final string and never count up, so no screen ever shows a zero or a
   partial number (before this, mihao's hero read "19" or "3" at 600 ms).
4. `?still=1` forces the reduced-motion path for that page view (`components/stage/use-motion-preference.ts`), for
   screenshots and captures. It is not persisted. The OS `prefers-reduced-motion` setting is untouched and still wins.
**Why.** The wave-2 brief made every press move the story forward, with nothing to wait through. A hero that counts up
can be seen or captured mid-count. The beats and the wipe stay as they were.
**Tests.** `tests/components/stage/one-tap.test.tsx`: single-press advance for keys and taps, a whole deck at one press
per screen, the queue, the quiz gate, the last screen, `data-slide-key`/`data-settled`, `?still=1`.

## D-095 · 2026-12-15 · A missed-sale card leads with the dollars left behind (wave-2 share-loop, PR #39)
**Supersedes** D-072 for `missed` cards only. Other card kinds keep D-072's rules.
**Decision.** On a card whose lead is a missed sale, the hero is the dollar figure: mihao reads "$9,672" / "left behind" /
"Sold part of MIHAO 5 days before it went 12x." The multiple appears once, in that line. "part of" because the sale is
split, as on the What if screen (D-037). The days come from the report's `daysBetween`, which is optional, so old `/s`
payloads still render. One model drives the slide, the poster and the `/s` preview image.
The last screen carries three actions, all working with no wallet connected and no job running: Share (the poster file
through the phone's share sheet, else the link, else copy with "Link copied"), Post on X (a draft with the card's own
numbers) and Challenge a friend (opens head to head). Pasted `/w/<address>` and `/s/<id>` links unfurl with the card.
**Why.** The dollar figure is what a reader screenshots. D-072's rule that a card points only at what a screen showed
still holds: the figure is the What if hero two screens earlier.
**Holds.** No deck number moved: headline, label and rows are unchanged.
