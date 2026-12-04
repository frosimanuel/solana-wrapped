# Wave C: the story deck, unified look, generated art, designed hand-offs (D-052 to D-055)

Draft by a planning subagent on Dec 4 2026, for the orchestrator to review. Freeze is Dec 11. Inputs: `docs/VISION.md`
(16:35, 16:40, 16:50 and the D-055 input), `docs/DECISIONS.md` D-046 to D-055, `docs/research/story-data-audit.md` (S1),
`docs/design/story-arc.md` (S2), `docs/design/transitions.md` (S3), `docs/plans/wave-b.md`, and the Wave B gate notes.
Research inputs, read in the Dec 4 eng review: `docs/research/solana-2026-narratives.md` (R1, mints and some dates unverified),
`docs/research/narratives-from-coingecko.md` (R2, no category history), `docs/research/year-in-review-references.md` (R3).
Where this file and `docs/VISION.md` disagree, VISION wins and this file gets fixed.

**Order (D-056, cube): visual layer first.** (a) generated art and the option pick, (b) every screen reskinned in the picked
direction with the transitions, (c) share poster, OG and landing OG in the same art, (d) narrative beats last. Narrative work
(NARR, WHEN, lane N4) is **Phase 5**: it blocks no visual lane, no screenshot loop and
no sign-off by cube. The visual gate (section 8) is complete without it. Rows marked **[late]** below are Phase 5.

Notation: `$S` = `/private/tmp/claude-501/-Users-cube-casa-solana-wrapped/53d10ebd-0f95-4564-9be3-96468b6b997f/scratchpad`.
**ART = the picked option's assets and prompt sheet in `$S/options/oN/`** (N chosen by cube). Nothing in this plan
depends on which N wins.

## 1. Goal and invariants

Goal: every wallet gets a 10-to-16-screen story (hook, build, peak, identity, card) in one unified look, with generated
raster art, designed hand-offs between screens, and share images in the same art. Wave B screens are kept and re-slotted.

| Invariant | Rule | Pinned by |
|---|---|---|
| Real numbers only | Every number comes from the Report or a field added in section 3. Never parsed out of a sentence. Narrative claims are either computed from the wallet joined to CoinGecko data or a dated, sourced market fact (D-055.4). A beat with thin data is skipped, never padded or zeroed | per-beat unit tests with the three-state rule (present, thin, absent); `tests/lib/slides/honesty.test.ts` extended |
| Narrative honesty (eng review) | Categories are today's CoinGecko tags (no category history exists, R2): copy says "tagged X today", never "you rode X in March". "Pump Fun" is not a narrative and is excluded. Timeline facts enter `solana-2026.ts` only when R1 marks them page-read (`P`) with a URL and date; search-snippet (`S`) and single-source items stay out. R1's mints are never used in code. Holdings carry the bake date and "top five we could see" when truncated. SOL high, low and worst day are computed from the daily series before the weekly downsample, worded "daily" | `solana-2026.test.ts` (no `S`-only entry, no mint literal), `narr` copy test (no past-tense timing words), `held` truncated case |
| Attribution | "Powered by CoinGecko API" + official SVG logo, linked, on every data screen and card (D-015), from `lib/content/attribution.ts` only. Logo file never redrawn or recolored | existing attribution tests, extended to every new slide key |
| Mobile first | 375x812 and 375x667 are the design sizes; 1280x800 is the column. A screen that scrolls at 667 says so in its report | screenshot matrix |
| Motion | Transform and opacity only; no blur, overshoot or bounce; exit before enter; reader drives; hold pauses; hidden tab pauses; reduced motion mounts settled and transitions become a cut (D-048) | kernel tests, `reduced-motion` test per transition kind |
| No green | No mint, no lime field. Lime is an accent on small shapes only (D-052) | `tests/lib/design/fields.test.ts` asserts no field hue in the green band |
| No SVG art | Decorative art is raster (D-054). SVG stays for the CoinGecko logo, shadcn icons, focus ring. Share images included (D-055.1) | `tests/lib/art/art-budget.test.ts` greps `public/art` for `.svg` and `lib/card` for `svg` or `path` JSX; it also asserts the folders are not empty and equal the manifest, so an empty folder cannot pass |
| Text is live | Generated images contain no text, letters, numbers or logos. Text is HTML (Anton, Bricolage, Space Mono); on share images it is Satori text over the raster | prompt-sheet checklist, A1 critique pass |
| **JS budget** | D-048: transitions add at most 8 KB gz (S3 estimate: 3.8 eager + 3.5 lazy), no new runtime dependency, no `motion` import. New screens: measure the Wave B `next build` route table first (K0 step 0), then total first-load growth for Wave C is capped at baseline + 30 KB gz (proposal, flag to cube if it moves). Lever when over: `next/dynamic` for screens from slot 4 on, then drop T-ticker and zoom | K0 records baseline in `docs/research/gates-log.md`; gate compares |
| **Art budget** (D-054.4) | Per screen: one hero WebP at most 120 KB and 1080 px on the long side, plus at most two overlays at most 40 KB each. Whole deck at most 1.2 MB of art. Full color is allowed, every asset sits on its field with no visible edge. Share art (poster, OG, landing OG) lives apart in `public/art/share/`, at most 400 KB total (proposal), never loaded by the deck | `tests/lib/art/art-budget.test.ts` |
| Tests | Spec first, tests first. Tests that pin a removed look are rewritten against the new clause and named in the report. Never relax a test, tsconfig or eslint to pass | per lane |

## 2. Final screen list per deck shape

### 2.1 Deck-shape selector (pure, `lib/slides/deck-shape.ts`, owner V1)

`pickArchetype` stays unchanged and still names the persona. The shape only chooses which screens appear. First match wins:

| Order | Shape | Rule (all inputs exist or are added in section 3) |
|---|---|---|
| 1 | graveyard-heavy | dead tokens at least 40% of the tokens the graveyard check covered, and at least 3 dead (the Gravedigger constants, imported, not copied). Decided by cube's answer: wins over every other shape |
| 2 | thin | `tradeCount < 10` |
| 3 | holder | `pnlUnrealizedShare >= 0.5` and no realized win. A deck shape only; persona stays The Quiet One, no new archetype id |
| 4 | heavy | `tradeCount >= 200`, or trades per active day at least 20 (the Grinder rule) |
| 5 | degen | everything else (covers Token Tourist, Sniper, Got Away and Escape Artist personas) |

Test: a table-driven file `tests/lib/slides/deck-shape.test.ts` over the five baked wallets plus boundary cases (39.9% vs 40%,
2 vs 3 dead, 9 vs 10 trades, 199 vs 200 trades, share 0.49 vs 0.5) and a check that `pickArchetype` output is identical
before and after (golden over every fixture).

### 2.2 Master slot table

Fields are **provisional**: card = sun, End = night, final after the art pick. F6 from S2 is dropped: five fields
(night, ultraviolet, sun, coral, pink) are enough, which also serves "one tighter palette". Neighbors never repeat; V1's
`assignFields()` re-runs the rule after skips (next unused field in palette order). "Shapes" lists the shapes the slot appears in:
H heavy, D degen, G graveyard-heavy, O holder, T thin.

| # | Slot (view key) | Field | Hero | Data source | Handoff (what the next screen receives) | Shapes |
|---|---|---|---|---|---|---|
| 1 | HOOK (`intro`) | ultraviolet | multiple or drop of the lead sale, else trade count | Report (`IntroSlide`); add `data.token` | art element: the comet head (generated) parks as the quiz "?" disc (carry) | all |
| 2 | QUIZ (`quiz`) | pink | the real answer, counted after the tap | Report `tradeCount` (Q1), `totals.topToken` plus the wallet's own tokens as decoys (Q2) | text: the real number slides into the receipt row (fly-text, same value only) | all with at least 2 trades. Q1 for H, O, T. Q2 for D, G |
| 3 | RECEIPT (`totals`) | sun | volume at $1,000 or more, else trade count | Report (`TotalsSlide`) | flood | all |
| 4 | DAY1 (`day1`) | night | first-swap date ("OCT 6") | new `extras.firstSwap` | flood | D, G, O, T. Not H (BUSIEST instead) |
| 4b | BUSIEST (`busiest`) | night | busiest day's trade count | Report `extras.busiest` | flood | H; also the pool fallback for RHYTHM and DAY1 |
| 5 | RHYTHM (`rhythm`) | pink | active days, over a dot calendar of real days | new `extras.rhythm` | flood | all with 2 or more active days |
| 6 | TOP5 (`top5`) | coral | the number-one token, ranks 5 to 1 stepping up | new `extras.topTokens` | token: the #1 logo (same mint) rides into the next screen only when it appears there, else flood | H, D, G (top 3 when under 5 tokens). Skipped under 3 tokens |
| 6b | HELD (`held`) | coral | tokens still held, top five | new `extras.holdings` (C2) | flood | O, T (when C2 returned). Also replaces TOP5 for O |
| 7 | TICKER (`ticker`) | ultraviolet | none: 3 to 5 stepped plain facts (fees, failed, free tokens, busiest) | Report `fees`, `airdrops`, `busiest` | flood | all with at least 2 facts. Cut first (section 8) |
| 7b | NARR **[late]** (`narr`) | pink | the narrative you rode most ("AI tokens", "Animal") with its share of your traded tokens | new `extras.narratives` from `info` categories; recipe slot **N-RECIPE** (R2) | flood | conditional: at least 3 matched tokens and one category covering 2 or more. Skipped otherwise |
| 8 | SOLYEAR (`solyear`) | sun | SOL's move over the wallet's window, drawn as a real line | new `extras.solYear` (series already fetched); comparison half from `solStory` when complete | flood | all (market half is universal) |
| 8b | WHEN **[late]** (`when`) | night | "WHERE YOU WERE": one dated market fact beside one dated wallet event | `lib/content/solana-2026.ts` (cited, from R1) joined to `firstSwap`, `busiest`, `win`; recipe slot **W-RECIPE** (R1) | flood | conditional: a wallet event falls within 7 days of a timeline fact. Skipped otherwise |
| 8c | SOLMOMENTS (`solmoments`) | night | SOL's high, low and worst day, and whether you traded that day | new `extras.solYear` | flood | thin reserve only (used when the deck is under 10). Cut first |
| 9 | BESTWORST (`trades`) | coral | best multiple, then the toughest loss slides through | Report `win`, `loss` | token: the loss chip (same mint) drops into GRAVE when dead (fly-token is stretch, so flood) | H, D, G (loss only), O (on paper) |
| 10 | GRAVE (`graveyard`) | night | "N of M" | Report `graveyardDetails`, `allAlive` | flood | H, D, G. O gets SURVIVORS (`survivors`, same file, `allAlive` variant) |
| 10b | DOA (`doa`) | night | shortest life in days | Report `graveyard.shortestLifeDays`, `longestLifeDays` | flood | G only |
| 11 | WHATIF (`what-if`) | sun | the multiple or the drop | Report `counterfactuals`; SOL card leaves for SOLYEAR | flood | H, D, G. Needs a priced counterfactual, else skipped (THENNOW is stretch) |
| 12 | VSALL (`percentile`) | pink | "Top N%" | Report percentile (hidden under 100 sampled wallets, D-036) | flood | none today; never counted toward 10 |
| 13 | PERSONA (`persona`) | ultraviolet | archetype title in Anton | Report `archetype` (title and why), unchanged | text: the title scales into the card title (fly-text, same string) | all |
| 14 | CARD (`card`) | sun | archetype title on the trading card | Report `CardSlide.data` | art element carried to End (carry), else flood | all |
| 15 | END row | night | none | unchanged | none | all |

Neighbor check on the sequence H (no VSALL): uv, pink, sun, night, pink, coral, uv, [pink narr], sun, [night when], coral,
night, sun, uv, sun, night. A conditional slot can create a repeat; the resolver fixes it and a test covers every skip subset.

### 2.3 Screens per shape and the floor of 10

| Shape | Fixture | Slots | Count (min to max) |
|---|---|---|---|
| heavy | 5FZf | 1, 2, 3, 4b, 5, 6, 7, [7b], 8, [8b], 9, 10, 11, 13, 14 | 13 to 15 |
| degen | 28K7 | 1, 2(Q2), 3, 4, 5, 6, 7, [7b], 8, [8b], 9, 10, 11, 13, 14 | 13 to 15 |
| graveyard-heavy | FKey | 1, 2(Q2), 3, 4, 5, 6(top 3), 7, [7b], 8, [8b], 9(loss only), 10, 10b, 11, 13, 14 | 14 to 16 |
| holder | none until baked | 1, 2, 3, 4, 5, 6b, 7, [7b], 8, [8b], 9(on paper), SURVIVORS, 13, 14 | 12 to 14 |
| thin | none until baked | 1, 3, 4, 5 or 4b, 6 (if 3 or more tokens), 6b, 7, 8, 8c, 13, 14, plus 2 and 9 when they exist | 10 floor |

Floor rule (V1): assemble the shape's list, drop slots whose data is absent, then add reserve slots in this order until 10:
DAY1, RHYTHM, SOLYEAR, SOLMOMENTS, HELD, FEES, BUSIEST, LONGHOLD. If still short the deck is shorter and says nothing.
The floor of 10 is verified on the baked thin wallet (section 3.4). A one-swap wallet has no QUIZ or BESTWORST, so it reaches exactly 10 (HOOK, RECEIPT, DAY1, RHYTHM, HELD, TICKER, SOLYEAR, SOLMOMENTS, PERSONA, CARD) only if C2 returned holdings and TICKER has 2 facts; without either it has 8 or 9. `deck-floor.test.ts` asserts 10 on the thin fixture and fails visibly otherwise (D-053.1 wants 10 for every wallet type, never padded: if the baked thin wallet cannot reach it honestly, that goes to cube). The deck labels market and balance beats as such in Method. Zero trades keeps the empty state.
Pool screens FEES (ultraviolet) and LONGHOLD (pink) are built by N3 and N1 respectively and only appear through the reserve.

## 3. Data work

Everything below is zero new Helius calls. Beats that need no new fetch come first (S1 section 3).

### 3.1 `lib/report/extras-schema.ts` (owner D1): new optional fields

All optional so the three existing baked reports still parse. `.default()` only where a list is natural.

| Field | Shape | Feeds | S1 ref |
|---|---|---|---|
| `firstSwap` | `{ date, token: tokenRef }` first swap only, never a transfer or airdrop | DAY1, WHEN | Z1, Z30 |
| `lastSwap` | same | persona why, holder | Z2 |
| `rhythm` | `{ activeDays: [{ date, swaps }], longestStreak: {days, from, to}, longestBreak: {days, from, to}, monthly: [{ month, swaps }] }` (cap 366 days) | RHYTHM, Q3 later | Z5, Z7, Z8 |
| `topTokens` | up to 5 `{ token, swaps, volumeUsd? }`, ranked by swap count; volume only for priced tokens | TOP5, QUIZ Q2 | Z14 |
| `holds` | `{ longest: { token, days, from, to }, medianDays?, fastest?: {token, days, multiple} }` | LONGHOLD, BESTWORST | Z10, Z11, Z37 |
| `moves` | `{ biggestBuy, biggestSale }` each `{ token, usd }`, per transaction not per hop | TICKER, BESTWORST | Z12, Z13 |
| `sellStats` | `{ sells, winRate?, missedTotalUsd?, savedTotalUsd? }`, "of the tokens we could price" | WHATIF, PERSONA why | Z18, Z20, Z21 |
| `pumpShare` | `{ labeled, pumpfun }` counts, with the labeled denominator | NARR, TICKER | Z16 |
| `solYear` | `{ first, last, high: {date, usd}, low: {date, usd}, worstDay: {date, pct}, points: [[date, usd]] (weekly, at most 60), windowEnd }`. **All end points taken at the wallet's window end** (`truncatedAt` or the report date), not the bake-time price | SOLYEAR, SOLMOMENTS | Z28, Z32 |
| `tokenFacts` (capture only, D1, so one bake serves Phase 5) | per looked-up token (max 12): `{ mint, categories[], holders?, graduatedAt? }` from the `info` response we already pay for. No screen reads it before Phase 5 | NARR, TICKER | Z34, Z35, Z36 |
| `narratives` | **Not stored.** Derived in `lib/slides/beats/narr.ts` (Phase 5) from `tokenFacts`, so Phase 5 needs no second bake. R2 measured 24% of long-tail tokens with a theme tag, 1 of 7, 1 of 6 and 0 of 3 on the three demo wallets: NARR will skip on most demo wallets and that is correct | NARR | D-055.3 |
| `peerBest` | `{ token, bestPeerPnlUsd, yourPnlUsd }` from C1 | BESTWORST sub-line (optional) | C1 |
| `holdings` | `{ totalValueUsd, count, top: [{ token, valueUsd }], truncated: boolean }` from C2 | HELD, holder selector | C2 |
| `coverage.windowStart` | date the data really starts | every "first" claim | S1 Z2 |

`tipsUsd` stays 0 and unshown; Jito tips (Z38) are out of scope (no verified tip-account list).

### 3.2 `lib/report/stages/assemble.ts` and the stages feeding it (owner D1)

- `computeTotals` and `summarize` already hold first and last trade, streaks, busiest hour and the ledger. Stop dropping them:
  map them into the fields above inside `buildExtras`. Keep `reportExtrasSchema.parse(raw)` as the single gate.
- `lib/slides/extras.ts` mirror: re-export the schema (the TODO in the schema file) so there is one copy.
- Hold and fastest-round-trip use the "first buy to last sell" definition, stated in Method (moving-average basis caveat, S1 Z10).
- `solYear.points` is a weekly downsample of the daily `market_chart/range` series already fetched; no new call.
- `tokenFacts` keeps `categories` and `holders.count` from the existing `info` response (cap of 12 per report stays). The `info` mapping lives in `coingecko.ts` (D2): D2 exposes it on the typed input, D1 stores it.
- Tests: `tests/lib/report/extras-wave-c.test.ts` (each field from a synthetic event set, plus "absent when thin"), and
  the existing `report-extras.test.ts` keeps passing on the three old fixtures. Synthetic rich fixture
  `tests/fixtures/extras-rich.ts` is delivered in D1's first hour so screen lanes can build before the bake.

### 3.3 New CoinGecko beats (owner D2), each justified in `docs/research/cost-model.md`

S1 listed seven (C1 to C7). Allowed: at most those seven. Plan uses **two** in the product and one as a selection probe.

| ID | Used? | Call | Per wallet | Why it earns its credits |
|---|---|---|---|---|
| C1 top traders | yes | `onchain/networks/solana/tokens/{mint}/top_traders?traders=50&sort=realized_pnl_usd_desc` | 1, only when a realized win exists | "The best trader of your best token made $X, you made $Y" is the one peer comparison no on-chain parse gives. Verified 200 by S1 |
| C2 balances | yes | `wallets/{addr}/balances` | 1, only for holder candidates and thin wallets | HELD and the holder shape need current holdings. Truncated snapshot (50 of 79): copy says "top five we could see" |
| C3 wallet PnL | probe only | `wallets/{addr}/pnl` | 1 on each of 3 scout wallets, once | Picks which scouted wallet to bake as the holder fixture (highest unrealized share). Not shipped |
| C4 to C7 | no | | | Weak or unverified (S1 section 4). Z28 uses the daily series we already fetch. C6 (category performance) is reconsidered only if R2 shows it is needed for N-RECIPE and costs one global cached call per day |

Wiring: new fetch stages in `lib/report/stages/market-extras.ts`, called from `pipeline.ts` (D2 owns both and
`lib/clients/coingecko.ts`), cached per token or wallet and day behind the existing cache interface, counted by the budget
wrapper. D1 reads the results through a typed optional input on `AssembleInput`. **D1 merges that type and `extras-rich.ts` first (first hour); D2 starts wiring only after it lands.** D1 never imports from `coingecko.ts`.
No Helius change. Test: pipeline test with a fake client asserts call counts (0 extra for a wallet with no win and no holder signal).

### 3.4 Fixtures: bake five (owner D2, after D1 and the pipeline wiring)

Why five, not two: the three existing baked reports predate every new field (S1 section 1), so the demo wallets cannot show
DAY1, RHYTHM, TOP5, SOLYEAR or NARR. The two new ones are the orchestrator's answer to S2 Q5. Calls are already priced in
the cost model: 5FZf 133 CoinGecko / 51 Helius, 28K7 32 / 17, FKey 17 / 16 (baked in memory-cache mode).

| Wallet | Why | Est. CoinGecko calls |
|---|---|---|
| 5FZf, 28K7, FKey | re-bake with the new fields | about 183 in total if cold; far fewer with the file cache on (token candles are shared) |
| thin: `HfzGPZXFHfu1qfp73yAhiyY5J4Ah2UR9WoLXPSRpYgMS` (1 swap, 6 active days) | the under-10-trades fixture; may also be the holder | about 15 to 20 |
| holder: whichever of `HfzG…`, `44S7K1ptfUWKPQ5PbU1ZT1B48Q8E16V38t3Ud5RADa45`, `G5L1CEjT49GfxW3zx4ZzQ96GNFaeEYHbLChBNKiNvDMS` the C3 probe shows with unrealized share at least 0.5. If none does, the holder shape is covered by the synthetic fixture only, and this is reported, not hidden | about 20 to 40 | 

Re-baking the three old wallets is necessary: their reports hold no trade list, so DAY1, RHYTHM, TOP5, SOLYEAR and TICKER cannot be derived offline, and a deck from the old files has 9 screens for 5FZf (below the floor). Reuse of old numbers is not possible either: the bake also moves SOL's price and token states, so tests that pin fixture values are expected to change and are named in D2's report with an old-versus-new diff of every pre-existing field.

Ceiling: 300 CoinGecko calls total. Cold estimate is about 250 (183 + 20 + 40 + C1 and C2), so headroom is small. Procedure (D2, `scripts/demo-bake.ts` gets `--out <dir>` using the existing `outDir` option):
1. Pipeline test with a fake client first (call counts, no extra calls without a win). Then a **canary**: bake the thin wallet alone into a scratch dir, check against its cost estimate, parse with the schema, look at the fields.
2. Order cheap first, expensive last: thin, holder, FKey, 28K7, 5FZf. Per-wallet cap 1.25x its cost-model estimate; a wallet over its cap aborts that wallet only, and the running total stops the run at 300.
3. Output goes to the scratch dir. A wallet is copied into `fixtures/report/` only as a validated pair (report plus meta, both written, schema parse passes, new fields present). `bakeWallet` writes the report and then the meta, so a crash between them leaves a mismatch: never copy a lone file.
4. A wallet that fails keeps its old fixture. The other four still land. It is not retried blindly: D2 reports calls spent and the reason, the orchestrator decides.
5. Demo chips and `fixtures-wave-c.test.ts` read the fixture directory, not a constant, so a missing fixture can never send a chip to a paid live job (HIGH-1). The test fails per wallet, which is the alert.
6. Cube's visual sign-off never waits on the bake: screens are shot on the old fixtures plus `/dev/deck` over `extras-rich`, and re-shot on the baked ones when they land.
After the bake: `/w/<addr>` for the two new wallets must serve baked data (no live job), B8's demo chips list all five.

## 4. Lanes

Shared brief for every lane prompt (the Wave B shared brief still applies and is not repeated): read `CLAUDE.md`, this file's
sections 1, 2, your lane row and the docs it names; English; real numbers only; new tests first and seen RED for the right
reason; no `git checkout/restore/stash/reset/rebase/mv/amend`, never `git add -A`, never push, never read `.env`; commit only your
paths with the Co-Authored-By line; one `next dev` on port 3100 belongs to the orchestrator; your own headless Chrome on your CDP
port, killed by PID; only open `/`, `/dev/*` and the baked addresses (any other address starts a paid job). **Shared old test
files** (`deck`, `story-shell`, `early-slides-motion`, `later-slides-motion`, `report-runner`, `turn-reveal`, `shell-v2`,
`wipe-theme`): edit only your own blocks, do not commit them, list the edits; the orchestrator commits at each gate.
Final report: files touched, tests added or rewritten with clause, vitest line and typecheck exit with `pwd` and branch,
screenshots and what each shows, what was seen outside scope, questions for cube.

### 4.1 Ownership of shared files (exactly one owner each)

| File or area | Owner | Others |
|---|---|---|
| `lib/design/fields.ts`, `app/globals.css`, `components/slides/WrappedHero.tsx`, `docs/design/wrapped-direction.md` amendment | **U1** | ask U1 through the report |
| `lib/slides/view-model.ts`, `lib/slides/copy.ts`, `lib/content/types.ts` (`SLIDE_KEYS`), `components/slides/Deck.tsx`, `lib/slides/deck-shape.ts`, `lib/slides/field-order.ts` | **V1** | V2 writes beat builders in its own files, V1 imports them |
| `lib/slides/beats/*` (new beat builders and their data types) | **V2** | |
| `components/slides/StoryShell.tsx`, `components/stage/*` (including `Backdrop.tsx`, `stage.css`), `lib/motion/transitions/*` | **K0** | T1 adds runners under `lib/motion/transitions/runners/` only |
| `components/kit/*`, `components/art/*`, `lib/art/*`, `public/art/*`, `scripts/art/*`, `docs/design/art.md` | **A1** | screen lanes import `kit` and `ArtLayer`, never edit them |
| `lib/report/extras-schema.ts`, `lib/report/stages/assemble.ts`, `summarize.ts`, `lib/slides/extras.ts` | **D1** | |
| `lib/clients/coingecko.ts`, `lib/report/stages/pipeline.ts`, `market-extras.ts`, `fixtures/report/*`, `docs/research/cost-model.md` | **D2** | |
| `lib/content/solana-2026.ts` (cited timeline) | **N4** | |

### 4.2 Lane table

CDP ports 9871 to 9886 (S3 reserved 9871 for frame checks; K0 uses 9871).

| Lane | Scope | Owner files (new files named) | Never touch | Inputs | Named acceptance tests | Screenshots | Exit gate |
|---|---|---|---|---|---|---|---|
| **D1** Data fields | section 3.1 and 3.2 | `extras-schema.ts`, `assemble.ts`, `summarize.ts`, `lib/slides/extras.ts`, `tests/fixtures/extras-rich.ts` | `components/*`, `view-model.ts`, clients, `fixtures/report/*` | S1, this file section 3 | `extras-wave-c.test.ts` (one case per field: present, thin, absent), `report-extras.test.ts` unchanged and green, truncated-window case (5FZf-like) | none | tsc 0, vitest report suite, schema parses the three old fixtures |
| **D2** Fetch, bake | 3.3 and 3.4 | `coingecko.ts`, `pipeline.ts`, `market-extras.ts`, `scripts/demo-bake.ts`, fixtures, cost-model | `assemble.ts`, `components/*` | D1 types, wallet-scout, S1 C1 to C3 | `market-extras.test.ts` (call counts: 0 extra without a win, C2 only for holder or thin), cache-key test, `fixtures-wave-c.test.ts` (each baked report parses, has the new fields, meta calls logged) | none | bake done once, `docs/research/cost-model.md` has per-wallet calls and the 300 ceiling check, `git status` shows only intended fixtures |
| **V1** Deck assembly | selector, reserve, field order, slide keys, Deck wiring, hero copy | `deck-shape.ts`, `field-order.ts`, `view-model.ts`, `copy.ts`, `types.ts`, `Deck.tsx` | screen components, `extras-schema.ts` | S2 section 4 and 5, 2.1 and 2.3 here, V2 builders | `deck-shape.test.ts`, `deck-floor.test.ts` (built on synthetic `extras-rich` variants per shape first, red then green; baked-fixture cases added by D2 after the bake, red because the fields are absent; a shorter deck is not padded), `field-order.test.ts` (every skip subset, no equal neighbors), archetype golden unchanged, `view-model` gate-note cases below | none (a `/dev/deck` listing of slide keys per fixture is allowed) | tsc 0, deck and view-model suites green; contract types merged first so screen lanes start (section 5) |
| **V2** Beat builders | pure builders for DAY1, BUSIEST, RHYTHM, TOP5, HELD, TICKER, FEES, SOLYEAR, SOLMOMENTS, QUIZ, PERSONA, NARR, WHEN, DOA, SURVIVORS, LONGHOLD | `lib/slides/beats/*.ts` (one file each) and `tests/lib/slides/beats/*.test.ts` | `view-model.ts`, components | S2 section 3 copy, extras-rich, U1 type scale for hero text length | one test file per beat: skip rule, copy from real fixture values, UTC wording, "of the tokens we priced", window named when truncated, two same-name tokens (28K7 TARD) disambiguated, quiz answer position stable per address hash | none | tsc 0, beat suites green |
| **U1** Unify | step 1 (Phase 1): new palette and tokens, `mint` and `lime` kept as deprecated aliases of unified fields so no other lane's typecheck breaks; step 2 (Phase 4, after RS1 to RS3, K0 and SH report no use): delete the aliases. One palette, one type scale, one spacing rhythm, one shape language; `PREFERRED_FIELD`; amend direction file | `fields.ts`, `globals.css`, `WrappedHero.tsx`, `/dev/type`, `wrapped-direction.md` amendment (fields, type scale, 24 px margin, chrome position, invariant text fixed to six receipt rows) | `components/stage/*`, screens | D-052, wv1 art-direction research, `/dev/type` | `fields.test.ts` (no green in any field the deck can resolve, contrast pairs 4.5 computed from the tokens not hard-coded hexes so the art pick can retune them, neighbors by `PREFERRED_FIELD`), `type-scale.test.ts`, `wrapped-hero.test.tsx` (short hero "14" fits at 375x667, no unit and tag repeating the same word, tag clear of the comma descender, count lands exactly), `wrapped-type.test.ts` rewritten | `/dev/type` and `/dev/kit` at 3 sizes; 5FZf Totals at 375x667 | tsc 0, vitest fields and hero suites; the `FieldName` aliases are removed only in step 2 (a gate item, grep shows zero users) |
| **K0** Kernel and shell | S3 K0: types, plan, machine, handoff, flip, TransitionLayer, flood, cut and fade runners, one pause handle; shell fixes; art preloader hook-up; QUIZ tap hook | `StoryShell.tsx`, `components/stage/*`, `lib/motion/transitions/{types,plan,handoff,flip,machine}.ts`, `runners/{flood,cut,fade}.ts`, `tests/helpers/fake-waapi.ts` | screens, `fields.ts` | S3 sections 2 to 5 | `resolve-transition.test.ts` (every ordered pair of slide keys: finite `t0Ms <= totalMs`, `layers <= 2`, fallback flood), `machine.test.ts` (T0 once, paused time excluded, finish, cancel), `flip.test.ts` (scale at most 1, three viewports), pause-gap test (hold during a flood: T0 does not fire), `reduced-motion` (cut, no `[data-transition]` node), existing `story-shell`, `wipe-theme`, `deck`, `use-beat` green | `transition-frames` scenario frames at 0, 120, 240, 400, 560 ms and T0 for the flood, 3 sizes | tsc 0, kernel suite, 4x CPU trace on the flood has no frame over 33 ms, JS baseline recorded |
| **T1** Transitions | P1 grow and iris, P2 fly-text (no ticker unless under 0.5 day), carry of one art element per pair; declarations (P8) are applied by the screen lanes | `runners/{grow,fly-text,carry}.ts`, `use-handoff` attrs and its docs. **T1 never edits `components/slides/*`**: each screen lane adds its own `handoffAttrs` or `receiveAttrs` spread from the section 6 table (one owner per file) | kernel files, view-model | K0 merged, A1 manifest ids, section 6 pair table | `grow.test.ts`, `fly-text.test.ts` (carried value equals receiving value, else flood; one `.type-hero` above 0.05 opacity at any frame), `carry.test.ts`, `pairs.test.ts` (table in section 6, each pair kind or fallback) | `transition-frames` per pair at 3 sizes, 4x CPU trace per new kind | tsc 0, all transition suites, eager JS under 4 KB gz, full set under 8 KB |
| **A1** Art pipeline | pre-pick: manifest, `ArtLayer`, preloader, budget test, kit shim (Comet, RingStack, Burst, DotGrid, Scribble, Tombstone keep their props and render raster); post-pick: import ART | `lib/art/manifest.ts`, `components/art/*`, `components/kit/*`, `public/art/<screen>/*.webp`, `scripts/art/import-option.sh`, `docs/design/art.md` | screens, stage | D-054, `$S/options/BRIEF.md`, ART | `art-budget.test.ts` (per image 120 or 40 KB, long side 1080, total 1.2 MB, no `.svg`, every manifest file exists, every file referenced), `art-manifest.test.ts` (every slide key and next-screen mapping), `kit-raster.test.tsx` (props unchanged, `alt=""`, `aria-hidden`), TiltSlab offset shadow clears the next word (B1 gate note) | each screen's art over its field at 375x812, edge check | tsc 0, budget green, `art.md` lists every asset with prompt, tool, date, size |
| **N1** Day, busiest, rhythm | DAY1, BUSIEST, RHYTHM (dot calendar of real days), LONGHOLD | `Day1Slide.tsx`, `BusiestSlide.tsx`, `RhythmSlide.tsx`, `LongHoldSlide.tsx`, `tests/components/slides/{day1,busiest,rhythm,longhold}-v3.test.tsx` | shared files | V2 builders, extras-rich | per file: setup, loud beat, reveal, settled; dots equal `rhythm.activeDays.length`; UTC label on any hour; reduced motion settled | 5FZf and FKey at 375x812, 375x667, 1280x800 at 300, 1200, 2200, 4000 ms | tsc 0, lane tests, attribution present |
| **N2** Quiz, top, held | QUIZ (interactive), TOP5 countdown (3 to 5 rows), HELD | `QuizSlide.tsx`, `Top5Slide.tsx`, `HeldSlide.tsx`, `*-v3.test.tsx` | `StoryShell.tsx` (K0 supplies `data-no-advance`) | V2 builders, K0 tap hook | quiz: tap selects, outside tap reveals and advances, answer correct, decoys are the wallet's own tokens or round buckets, no crowd statistic; top5: hold pauses stepping, tap jumps to settled #1, reduced motion shows all rows; held: "top five we could see" when truncated | 28K7 (Q2), 5FZf (Q1), FKey top 3, thin wallet HELD | tsc 0, lane tests |
| **N3** Small print, SOL | TICKER, FEES, SOLYEAR (real line), SOLMOMENTS, PERSONA | `TickerSlide.tsx`, `FeesSlide.tsx`, `SolYearSlide.tsx`, `SolMomentsSlide.tsx`, `PersonaSlide.tsx`, `*-v3.test.tsx` | `CardSlide.tsx` (RS3), `view-model.ts` | V2 builders, A1 `ArtLayer` | solyear: line points equal `solYear.points`, labeled "SOL's price, not your chart", "daily" wording, comparison half only when `solStory` complete; ticker: fewer than 2 facts skipped, `$0` airdrops never shown as value; persona: title and why from `pickArchetype`, text carried to card is the same string | all five baked wallets at 3 sizes | tsc 0, lane tests |
| **N4** Narrative beats **[late, Phase 5, blocks nothing]** | NARR and WHEN; the timeline module; copy recipes **N-RECIPE** (from R2) and **W-RECIPE** (from R1), left as slots until R1 and R2 land | `lib/content/solana-2026.ts`, `lib/slides/beats/{narr,when}.ts` (with V2's agreement), `NarrSlide.tsx`, `WhenSlide.tsx`, `tests/lib/content/solana-2026.test.ts`, `*-v3.test.tsx` | other beats | `docs/research/solana-2026-narratives.md`, `narratives-from-coingecko.md`, `year-in-review-references.md` | timeline: every entry has ISO date, text and a source URL, none undated or unsourced; join: only within 7 days, never implies causation ("that week: X", not "because of X"); narr: category counts equal the `tokenFacts` join, skipped under 3 matched tokens, coverage stated ("of the 12 tokens we looked up"); both skipped leave the floor intact | wallets with and without matches at 3 sizes | tsc 0, lane tests, R1 and R2 cited in the file header. **Blocked on R1 and R2** for copy. Starts only after the visual gate passes (or earlier on idle capacity, never taking a slot from a visual lane). `tokenFacts` is captured by D1 and baked once; `narratives` is derived, not stored (see 3.1). Nothing here touches `extras-schema.ts`. N4 may write `lib/slides/beats/{narr,when}.ts` only after V2 reports done |
| **RS1** Intro, Totals, Trades | re-slot and restyle Wave B screens to the unified look and art; their gate fixes | `IntroSlide.tsx`, `TotalsSlide.tsx`, `TradesSlide.tsx`, `TokenChip.tsx`, `TapHint.tsx`, `HeroNumber.tsx` (delete, now unused), their tests, `intro-v3`, `totals-v3`, `trades-v3` | shared files | U1 look, A1 art, V1 `data.token` | existing v3 suites rewritten only where they pin a removed look, named in the report; plus the section 7 fixes assigned here | 3 baked wallets at 3 sizes, FKey single-reveal Trades path included | tsc 0, lane tests |
| **RS2** Graveyard, What if | restyle; DOA and SURVIVORS variants; What if off mint | `GraveyardSlide.tsx`, `graveyard.css`, `WhatIfSlide.tsx`, `Halves.tsx`, tests, `doa-v3.test.tsx`, `survivors-v3.test.tsx` | shared files | U1, A1, V2 | section 7 fixes assigned here; halves keep their timings | FKey (DOA), 28K7, 5FZf, a survivors case from synthetic extras | tsc 0, lane tests |
| **RS3** Card, End, landing | card off lime, End row, Method drawer, landing and loading leftovers | `CardSlide.tsx`, `CardFace.tsx`, `TurnReveal.tsx`, `ShareReveal.tsx`, `ShareActions.tsx`, `EndRow.tsx`, `card-motion.css`, `ProvenanceDrawer.tsx`, `components/landing/*`, `LandingForm.tsx`, `states.tsx`, `states.css`, tests | `lib/card/*`, `app/s/*` | U1, A1, section 7 | section 7 fixes assigned here; Method lists the provenance of every new beat (endpoint, window, method) | card and End at 3 sizes for 3 wallets, landing and loading at 3 sizes | tsc 0, lane tests |
| **SH** Share and OG raster | poster 1080x1350, OG 1200x630, landing OG, 4:5 route use ART raster embedded as an image in Satori; no flat vector shapes (D-055.1) | `lib/card/*`, `app/s/[shareId]/*`, `ShareTurn.tsx`, `app/opengraph-image.tsx`, `app/twitter-image.tsx`, `landing-og/render.tsx`, `public/art/share/*`, **the `outputFileTracingIncludes` entry in `next.config.ts` (only that key)**, tests | deck art, `components/*` other than `ShareTurn` | ART share frames (option lanes add a poster frame), A1 import script, `lib/card/render.tsx`, font cap 307,200 B (never raised) | `share-art.test.ts` (assert on the JSX tree given to Satori: one `img` with the art, no `svg` or `path` element, text rows from the model. Do not grep Satori's SVG output: its glyphs are `<path>`), `share-budget.test.ts` (share art at most 400 KB; font cap test untouched, image bytes are counted separately and never added to `CARD_FONT_BYTES_CAP`), `share-load.test.ts` (second render does not re-read font or image: fs spy count 1 per process), existing card, font-cap and share tests green; fix section 7 B7 items | PNGs of poster, OG, landing OG for 3 wallets, viewed | tsc 0, Satori tests pass without raising timeouts or the font cap (load once per process, smaller art if a render is slow), 1200x630 and 1080x1350 dimensions asserted. **First-hour spike** (before any art work): one Satori render with a 300 KB raster as a data URI, timed warm and cold, in the test runner. Satori's raster support is PNG and JPEG: if WebP does not render, share art ships as PNG or JPEG inside the 400 KB. Functions read `public/` at request time, so `public/art/share/**` is added to the tracing includes of every card route (the poster, twitter and root OG routes are not in the list today: check each against the `.nft.json` of one `next build`, no dev server) |

## 5. Order and dependencies

```
Phase 0 (Dec 4, orchestrator): commit the Wave B leftovers (shared test edits, dirty tree), run baseline gate, record counts.
Phase 1 (a) ART, Dec 4 to 6: A1 pre-pick pipeline (manifest, ArtLayer, budget test, kit raster shim); cube's art pick (the
  first thing in WAITING-ON-CUBE); A1 import of ART. In parallel, no art dependence: U1 unify, K0 kernel, D1 data fields,
  V1 contract and selector, V2 beat builders (visual beats only).
Checkpoints: Dec 6 end, K0 flood green and the art pick in hand; **first sign-off slice for cube on Dec 6 or 7 (Intro, Totals, Card in the picked art, 375x812) before the other lanes fan out onto the look**; Dec 7 bake canary done; Dec 8 cut decision per section 9 (no lane is added after it).
Phase 2 (b) SCREENS + TRANSITIONS, Dec 5 to 9, as inputs merge:
  D1 -> D2 wiring -> D2 bake (once)
  N1, N2, N3 (V2 + U1 + A1 shim)     RS1, RS2, RS3 (U1 + A1 shim + V1 keys)     T1 runners (K0), then declarations
  screenshot loop and cube's sign-off run on this phase alone (5 wallets x 3 sizes)
Phase 3 (c) SHARE, Dec 7 to 9: SH (needs the art pick and A1 import; can start on the picked option's poster frame)
Phase 4: gate Dec 9 to 10, fixes, push, prod checks, freeze Dec 11. Complete without Phase 5.
Phase 5 (d) NARRATIVES [late], only after the gate or on idle capacity: N4 (R1 and R2 recipes; `tokenFacts` is already baked), its own
  screenshot pass, a second small push. No second bake. If it misses the freeze it is dropped, nothing else moves.
```

Parallel: Phase 1 runs six lanes (A1, U1, K0, D1, V1, V2); D2 joins when D1's type lands; N1 to N3 and RS1 to RS3 join as their inputs merge. N4 is Phase 5 and never runs in Phase 1. Keep at most 8 live
agents at a time (machine RAM: heavy commands go through `lockf -k /tmp/orca-heavy.lock`). Critical path (visual): the art pick to A1 import to every screen's final look, SH, and the gate. Data: D1 to D2 bake to
screenshots on real data (screens are built and shot on `extras-rich` and `/dev` pages before the bake lands, then re-shot);
and the art pick to A1 import to SH and every screen's final look. Screens use `ArtLayer` ids from the manifest with labeled
procedural placeholders until the import, so the pick blocks nothing in the code, only the final look.

### 5.1 How the picked option becomes production assets (A1, post-pick)

| Step | Action | Check |
|---|---|---|
| 1 | cube picks oN (WAITING-ON-CUBE). A1 reads `$S/options/oN/README.md`: manifest of assets, prompts verbatim, per-screen mapping | the README lists every asset with its prompt and output file |
| 2 | `scripts/art/import-option.sh oN` re-encodes each asset to WebP (hero quality about 80, long side at most 1080, overlays at most 40 KB), writes `public/art/<screen>/<name>.webp`, never copies SVG or PNG | `art-budget.test.ts` |
| 3 | Fill `lib/art/manifest.ts`: screen key to `{ hero, overlays[], field, focal }`, plus `next` map used for preload | `art-manifest.test.ts` covers every slide key in section 2.2 |
| 4 | Preload: `StoryShell` (K0) mounts `ArtPreloader` with the next slide's asset ids; it decodes an `Image` from the current screen's reveal beat on, and slide 1's hero is a `<link rel="preload" as="image">` from the report route. The art is never in the first-load JS | test with a fake `Image` asserts the next screen's ids are requested once, none for the last screen |
| 5 | Provenance in `docs/design/art.md`: per asset, the prompt (verbatim, no brand or artist names), tool and model (gpt-image through Codex, per D-051 and D-054), generation date, source file in `$S`, final bytes, screen, and the critique verdict (no text, no known-logo shape, no visible edge on the field). Regenerations are logged, not overwritten | doc lint: every file under `public/art` appears in the doc |
| 6 | Visual loop per screen (generate, composite in the real screen, screenshot, critique, regenerate) is owned by the screen lanes' screenshots plus one A1 pass over the whole deck at the end | contact sheet saved in the scratchpad |
| 7 | If Codex login is still failing at this point, assets stay the option lane's labeled placeholders and the gap is reported, not hidden | `art.md` marks each asset `generated` or `placeholder` |
| 8 | Share art: SH takes the option's poster frame assets, re-encodes to `public/art/share/`, embeds as base64 image in Satori | `share-art.test.ts` |

### 5.2 Share kit devices from the references (R3, owner SH)

From `docs/research/year-in-review-references.md` (git-wrapped, studied live, orchestrator viewed the screens): the
final share card offers a few colourways of the same card ("swipe for styles", five swatches), with Share, Save image,
Replay, a compare link and "Make yours". SH adopts the colourway idea only if the picked art sits on a transparent
background (one art file, field colour behind it): at most 3 colourways from the five fields, chosen on the card
screen, carried into the 1080x1350 poster. The rest of the row already exists (B6 End row). Copy nothing else; the
references' numbers also changed between loads, so our share card always renders a frozen report.

## 6. Transitions (scoped from S3)

Built: K0 kernel with T1 flood fallback, T12 cut and reduced motion; T1-lane P1 grow and iris, P2 fly-text (ticker only if
cheap), and one carried art element per pair. Deferred to the stretch list: zoom, doors, stack, stamp, fly-token, ticker, card dock.
Every pair resolves to the flood when a hand-off cannot be measured (S3 section 2.7).

| Pair | Plan | Carried | Honesty rule |
|---|---|---|---|
| landing to loading to HOOK | grow from the loading ring | art element (ring) | field changes |
| HOOK to QUIZ | carry | comet head to the "?" disc (art element) | shape only |
| QUIZ to RECEIPT | fly-text | the real answer into the receipt row | only when the receipt row shows the same value (Q1: trades; Q2: top token), else flood |
| PERSONA to CARD | fly-text | archetype title string | same string on both |
| CARD to End | carry | the card art element | End shows the slot, else flood |
| any iris candidate (BESTWORST to GRAVE) | grow or iris from the chip | none | only when the same token mint is dead, else flood |
| everything else | flood | none | S2's other hand-offs (dots to slots, tombstone to what if, multiple into the why line) are **not built**: they need shape morphs or a number embedded in a sentence |

## 7. Wave B gate-note fixes, assigned

Source: `$S/wave-b/gate-notes.md`. "Cube taste" items go to `docs/WAITING-ON-CUBE.md` by the orchestrator.

| Note | Fix | Lane |
|---|---|---|
| B2 short hero too big, thin receipt overflows 812; "trades" repeated in unit and tag | hero size by character count fix in `WrappedHero`; copy fix in view-model hero | U1 (component), V1 (copy) |
| B2 hero tag overlaps comma descender ("$2,085") | tag offset in `WrappedHero` | U1 |
| B2 `slide.setup` rendered per lane, check consistency | single setup source and a test that every slide key has one | V1 |
| B2 6-row receipt vs invariant 6 | fix invariant text (section 8 lists six) | U1 (direction amendment) |
| B2 dropped lines (free tokens at least $10, busiest day) | taste question | cube |
| B1 Intro token slab found by regex | structured `data.token` in the Intro view model; drop the regex | V1 then RS1 |
| B1 hero unit and tag redundant on thin wallets | as B2 | V1 |
| B1 TapHint only when no CTA | | RS1 |
| B1 and K1 Intro band clips comet head at left edge; poster comet must match K1 | comet becomes generated art; position checked at 375 | A1 (asset), RS1 (placement) |
| B1 "1x" mid-count at 4500 ms | `WrappedHero` count timing relative to T0, shot-step loadWait | U1 |
| B1 TiltSlab shadow touches next word | | A1 |
| B1 tests written after component | the TDD rule in the brief; reviewer spot-checks | all |
| K1 RED came from missing markers, not shape logic | kit shapes are raster now; new tests assert props and `aria-hidden` | A1 |
| B8 demo chips serve baked on prod (FKey, 28K7) | chips list the five baked wallets; verify at the gate | RS3, then gate |
| B8 olive ring highlight on night | replaced by art | RS3 |
| B8 ambient loops start at mount, headline crop depth | loops start at the marquee reveal; crop checked at 375 | RS3 |
| B8 `/dev/states` label bar | dev only, low priority | RS3 |
| B8 typecheck ran before a late tweak | full gates at the gate, not lane-level | gate |
| B5 "LEFT BEHIND $9,672" wraps with amount orphaned | nowrap span keeps amount with "LEFT BEHIND" | RS2 |
| B5 375x667 scrolls 119 px | trim rhythm or accept and say so | RS2 |
| B5 FKey What if has no hero | hero from `missedUsd` or `savedUsd` when no percent | V1 |
| B5 D-018 SOL provenance line vs "goes to Method" | move to Method (SOL card now lives on SOLYEAR) | N3 (screen), RS3 (Method) |
| B5 dropped punchlines, item rows, "Also sold" (invariant 11) | taste question | cube |
| B5 flaky Graveyard cases in `later-slides-motion` | run the file three times at the gate; fix the cause, not the timeout | gate, RS2 |
| B4 "+7 more, in Method" not visible, slides cannot open Method | `openMethod()` in the shell context | K0 (context), RS2 (use) |
| B4 `livedShort` instead of regex on the lived string | view-model field | V1 then RS2 |
| B4 tombstone sub-line wraps 3 lines | consistency check | RS2 |
| B4/B9 TS1501 regex flag in `backdrop-texture.test.tsx` | fix the regex, never tsconfig | K0 (owns Backdrop and its test) |
| B7 lime poster and lime share page | off lime, onto ART raster | SH |
| B7 OG row 2 double space "MOONCAT,  RUGGY"; row 1 indent | | SH |
| B7 4:5 poster route not linked anywhere | link from the share page | SH |
| B7 landing OG touched outside list | now in SH's list | SH |
| B7 Satori tests time out at 5 s under load | cache font and image loads; do not raise the timeout | SH |
| B6 duplicate Replay at 1280 | StoryShell Next label vs EndRow | K0 |
| B6 StoryShell must pass `archetypeWhy` and `profitLabels` to `ProvenanceDrawer` | | K0 (shell), RS3 (drawer) |
| B6 `ShareActions` duplicates B8's sharing-off notice | one notice | RS3 |
| B6 card on lime | card = sun (provisional) | RS3, U1 |
| B3 `HeroNumber` unused | delete file and its tests | RS1 |
| B3 TokenChip restyle hits Graveyard, Totals, WhatIf | visual check at the gate | gate |
| B3 slide-through on CSS delays does not pause on hold | drive from the beat clock or `kit-anim` pause | RS1 |
| B3 FKey single-reveal path not shot | in RS1's matrix | RS1 |
| Uncommitted shared test edits (early, later, deck, story-shell, report-runner, turn-reveal, shell-v2, wipe-theme) | orchestrator commits in Phase 0, so Wave C lanes start from a clean tree | orchestrator |
| Stray `undefined-4000.png` at the repo root | delete (untracked, mine to flag, not touched here) | orchestrator |

## 8. The gate (orchestrator, Dec 9 to 10)

Every number carries `pwd` and branch from the same command. Heavy commands run through `lockf -k /tmp/orca-heavy.lock`.
Typecheck and tests are separate gates. A lane's own report is not the gate.

| # | Gate | Pass condition |
|---|---|---|
| 0 | Baseline recorded in Phase 0: tsc, vitest per-file count list, eslint, `next build` route sizes | numbers saved in `docs/research/gates-log.md`; last known: vitest 1,692 passed and 2 expected failures over 158 files at `dc79555` (Wave A) |
| 1 | `pnpm typecheck` | exit 0 |
| 2 | `pnpm test` with a per-file count diff against the baseline (not just the total) | a per-file diff of test **names** (vitest JSON reporter), not counts: a replaced test with the same count still shows. No name lost unless the lane report names it with its clause; `skipped` is not pass; the 2 known failures are listed by name, not folded into "passed"; later-slides-motion run three times |
| 3 | `pnpm lint` | 0 errors, config unchanged (`git diff` on eslint, tsconfig, vitest config is empty) |
| 4 | Art and JS budgets | `art-budget` green; route table within baseline + 30 KB gz; transitions at most 8 KB gz; 4x CPU trace: no frame over 33 ms for the flood, grow and fly-text |
| 5 | Screenshot loop (visual scope only; narrative slots excluded, they get their own pass in Phase 5): **3 baked wallets (5FZf, 28K7, FKey) + 2 new (thin, holder or second), each baked or else `/dev/deck` over `extras-rich` and labelled synthetic** x 375x812, 375x667, 1280x800, every screen settled plus setup and beat frames on the changed screens, plus mid-transition frames for each built pair | every PNG viewed; a checklist per wallet: no overflow, hero not under the footer band, no text on busy art, no green, attribution visible, the same chrome position on all screens, screen counts match section 2.3 (13, 13, 14, floor 10; the three old wallets only count after the re-bake) |
| 6 | Honesty sweep on the five fixtures | every shown number maps to a Report or extras field; no narrative line without a joined source; timeline facts all cited |
| 7 | Push, then `git status -sb` shows no "ahead"; the Vercel deployment for that hash is Ready | orchestrator or a GitHub subagent pushes, once |
| 8 | Prod: `pnpm smoke:prod` and `scripts/check-prod-honesty.sh`; the two new wallets and the demo chips serve baked data with no live job | all PASS. Until then STATUS says "local only" |
| 9 | `pnpm smoke` (live, needs `SMOKE_LIVE=1` and `SMOKE_ADDRESS`) on one baked address only, cache on, cost logged | exit 0; credits added to the cost model |

## 9. Risks and the cut order

| Risk | Mitigation |
|---|---|
| Time: Dec 11 freeze, 16 lanes | five fields only, no F6; hand-offs limited to section 6; order below |
| Bake cost or a bake that fails halfway | one bake after D1 and D2 are green; file cache on; ceiling 300 calls; stop and report at the ceiling |
| Art pick late | code does not block on it (placeholders, manifest); SH and the final look do. Ask cube for the pick by Dec 6 |
| Thin wallet cannot reach 10 honestly | floor stated, deck shorter if so; never padded |
| R1 and R2 late or thin | NARR and WHEN skip; the floor of 10 never depends on them |
| Layer budget in transitions (grain, forms, candles) | K0 pauses ambient loops while `data-transitioning` (S3 risk 1); any failing pair falls back to the flood |
| Shared-file conflicts | one owner each (4.1); lanes report needs instead of editing |
| First-load JS | measure first; `next/dynamic` from slot 4 on |
| Share art at Satori | one load per process, size cap 400 KB, tests without raised timeouts |

**Cut order if time runs short (cut from the top; decided on Dec 8, no lane added after):**
0. All of Phase 5: NARR, WHEN, N4 (first to go, by D-056). Then the share colourways of 5.2 (nice to have, needs transparent art).
1. T1 declarations beyond QUIZ to RECEIPT and PERSONA to CARD; carry and grow stay only for HOOK to QUIZ.
2. LONGHOLD, then TICKER and FEES **for non-thin shapes only**. SOLMOMENTS, HELD and TICKER are the thin floor (section 2.3): cutting them reopens the floor of 10 with cube, not silently.
3. QUIZ Q2 (keep Q1 only), then QUIZ itself (floor of 10 re-checked; thin wallets have no quiz anyway).
4. C1 peer comparison; C2 and the holder shape (HELD, SURVIVORS fall back to the synthetic fixture and the deck uses the degen or thin shape; the thin floor then needs a cube call).
5. Re-bake reduced to 5FZf, FKey and the thin one (the chips list what exists).
6. Never cut: unify (U1), no green, attribution, art budget test, reduced motion, honesty tests, the kernel's flood fallback, share images off lime and vector.

## 10. Questions only cube can answer

1. **The art pick** (o1 riso grain, o2 cut-paper collage, o3 soft 3D objects), by Dec 6. Blocks the final look, A1 import and SH.
2. Taste carried from Wave B (default applies until answered): the dropped lines (free tokens at $10 or more, busiest day on Totals),
   the dropped punchlines, and the Wave A taste calls in `docs/WAITING-ON-CUBE.md`. Not blocking.
3. Thin floor: if the baked thin wallet cannot reach 10 honestly (no C2 holdings, under 2 ticker facts), accept 9 or add a beat? Default: accept the shorter deck, never pad.
4. Which green was meant and whether the lime accent stays (D-052.3). Default: no green, lime accent kept on small shapes only.

Answered by the orchestrator and applied here: S2 Q1 to Q6, the S3 scope cut, the S1 cost rule, and D-055.

## Review (eng, Dec 4)

Run by a subagent with no human. The `plan-eng-review` skill was not registered in the session, so the review was done by hand against the seven focus areas, reading CLAUDE.md, VISION, D-047 to D-056, S1, S2, S3, R1 to R3, wave-b.md and the code (`lib/card/fonts.ts`, `next.config.ts`, `lib/report/demo-bake.ts`, `lib/design/fields.ts`, fixtures). No code run, no API call.

### Findings and what changed
1. **Hidden ordering, U1 vs everyone.** `FieldName` still contains `mint` and `lime` and exhaustive `Record<FieldName, ...>` maps use them (`lib/design/fields.ts`). Deleting them in Phase 1 breaks the typecheck of K0, RS3, SH and landing while they run. U1 is now two steps: unify with deprecated aliases, delete after consumers report clean (lane U1, gate).
2. **Overlapping writers.** T1 phase 2 edited one line in every `components/slides/*` file owned by N1 to N3 and RS1 to RS3. T1 now owns runners only; screen lanes add their own spread. `next.config.ts` had no owner and SH needs it: SH owns the tracing key only. D1 must land the `AssembleInput` type and `extras-rich` before D2 wires. N4 was listed in the Phase 1 parallel group against D-056: removed. Lane count in Phase 1 is six.
3. **Bake.** Re-baking the old three is necessary (their reports hold no trade list; 5FZf would show 9 screens). Added: canary on the thin wallet, cheap-first order, per-wallet cap 1.25x, scratch dir with validated report+meta pairs (`bakeWallet` writes report then meta, so a crash leaves a mismatch), failed wallet keeps its old fixture, chips read the fixture directory (a missing fixture must not reach a paid live job), expected value-diff of old fields. Cold estimate is about 250 against the 300 ceiling: thin headroom, so no blind retry. `tokenFacts` is now captured by D1 and baked once, and `narratives` is derived, which removes the second 250-call bake Phase 5 needed.
4. **Share pipeline.** Font cap untouched, image bytes budgeted apart. Gaps fixed: the `<path>` test would be meaningless (Satori renders glyphs as paths), so it asserts on the JSX tree; `outputFileTracingIncludes` lists only the `/s/[shareId]` OG and twitter routes, not the poster, root OG or landing OG, and has no `public/art/share`; WebP support in Satori is not confirmed here, so a first-hour spike decides PNG or JPEG; a load-once test replaces timeout raising.
5. **Tests.** Count diff replaced by a name diff (a replaced test keeps the count). `budget.test.ts` vs `art-budget.test.ts` unified, and the no-SVG test cannot pass on an empty folder. Contrast pairs computed from tokens so the art pick can retune. Baked-fixture tests are written red before the bake. The "2 expected failures" in the baseline are named, not counted as passed.
6. **Calendar.** Eight live agents against 16 lanes in 7 days is tight; K0 is the single point of failure. Added checkpoints (Dec 6 K0 flood green and art pick; first cube sign-off slice Dec 6 or 7 on three screens; Dec 7 canary; Dec 8 cut decision). Cut order: Phase 5, then colourways, then T1 declarations. The old order cut SOLMOMENTS, FEES and TICKER first, which are the thin-wallet floor, and contradicted itself two lines later.
7. **Honesty.** NARR will skip on most demo wallets (R2: 1 of 7, 1 of 6, 0 of 3 tokens with a theme tag; categories are today's tags): copy must not claim timing, "Pump Fun" excluded. R1 timeline entries admitted only when page-read with URL and date; R1's memory-sourced mints never reach code. HELD carries the bake date. SOL high, low and worst day from the daily series before downsampling. A one-swap wallet reaches 10 only with C2 holdings and 2 ticker facts: now asserted by a test and a cube question.

### D-056 check
Nothing in Phases 1 to 4 depends on Phase 5 now. The remaining delay risks, addressed: the bake gating the screenshot loop (it no longer does), the art pick (placeholders and the manifest carry the code), and the single K0 lane.

### Answers given (source)
- Is re-bake of all fixtures needed? Yes for the three old ones (S1 section 1 and fixture keys: no events in the report; D-053.3).
- Narrative recipe depth? Minimal, skip-heavy (D-055.3 and .4, D-056.2; R2 section 2.4).
- Should Phase 5 get a second bake? No (D-056, cost: 250 calls).
- Floor of 10 vs no padding? Honesty wins, test shows it (D-053.1 "never padding", D-046).
- Raise any font cap, timeout or budget? No (D-047 rules out raising the card cap; CLAUDE.md never relax a test).

### Open, for cube
1. Art pick by Dec 6 (already item 1).
2. Thin floor if 10 is unreachable honestly (section 10 item 3).
3. Whether the share colourways (5.2) are wanted at all, given that they are first to cut.

### Not verified here
Satori WebP support; whether poster and root OG routes load fonts in production without tracing entries (they may be covered some other way); Wave B baseline numbers; the 1.25x per-wallet cap against real variance.
