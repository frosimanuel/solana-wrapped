# Status

Living tracker. The orchestrator updates it at the end of every turn that moved something.
Deadline: **Dec 15 2026, 23:59 UTC** (Superteam Earn submission). Today: Dec 4.
Master plan: `docs/plans/2026-12-02-finish-map.md` (D-014). Freeze Dec 11, submit Dec 14.

## Now

**Dec 15, busy wallets (D-091), local only until PR merge and deploy, branch `fix/busy-wallets`.** Oldest first kept;
`BUSY_WALLET_TX_CAP` (off by default, clamp 5,000..15,000, recommended 10,000) raises the per-wallet cap for new reports;
Parsed Events batches go three at a time (every new wallet's fetch gets faster); fetch-events also yields at 150 calls a
step. Baked wallets unchanged (served from fixtures; `check:receipt` and pinned deck tests pass). Turning the flag on is
cube's (WAITING-ON-CUBE › Busy wallets). Report: `/home/dev/reports/busy-wallets.md`.

**Dec 15, DOOD graveyard and hydration #418 (D-090), local only until PR merge and deploy, branch
`fix/graveyard-hydration`.** The deck drops a token the wallet traded after its death date (same exclusion as
`/autopsy`): mihao's graveyard loses DOOD, hero 4 of 25 → 3 of 25, DOA quickest MANDO 2 days. #418 had two causes:
`useMotionPreference` read `matchMedia`/`localStorage` during render (Aura `data-motion` mismatch on `/` and `/w/…` with
reduced motion on), and `/autopsy`'s `DeathTable` used ICU compact notation (`$88K` on Vercel, `$88.0K` in Chrome). Both
fixed at the source, with regression tests. README "Honesty and provenance" and `docs/submission/earn.md` risk 3 updated.
Report: `/home/dev/reports/dood-hydration.md`.

**Dec 15, "your books" made honest (D-089), PR #22 open, local only until merge and deploy, branch `books/real`.**
A report-only ledger (all four baked wallets) now leads with one sentence naming what it cannot compute (bought, sold,
PnL, held: the saved wrap keeps no per-swap amount or price) and shows three fully populated lists (most traded,
graveyard, also in your wrap) instead of a table of dashes. No bare dash anywhere; `pnpm ledger:check` extended.
Report: `/home/dev/reports/books-real.md`. `docs/submission/earn.md` 110–112 and 126 still say "all dashes" (cube).

**Dec 14, the ledger and "your books" (D-088), local only until PR merge and deploy, branch `ledger/v1`.** `lib/ledger/*`
(types, seed, build, store, books, load); one guarded write in `assemble.ts` behind `LEDGER_V1=1` (off in production);
`/w/<address>/books` and `/w/<address>/books/ledger.json`; `pnpm ledger:check`. Baked fixtures render a Report-only ledger
(swaps, dead tokens, dashes elsewhere). Gates (pwd ledger-v1, branch `ledger/v1`): typecheck 0; vitest 315 files, exit 0
(5 skipped, `frames.test.ts` without ImageMagick); lint 0 errors; build 0; ledger:check PASS (4 fixtures + synthetic seed).
Shots: `docs/media/ledger-v1/`. Report: `/home/dev/reports/ledger-v1.md`.

**Dec 14, landing demo pool (D-085), local only, branch `landing/pool-2`.** The landing's examples are a code-owned pool
(`lib/report/demo-pool.ts`, the four baked wallets with persona and a one-line label) behind a "Surprise me" button next
to head to head; 5FZf and 28K7 keep chips. `DEMO_WALLETS` now only adds wallets, which fixes the production defect where
the stale value sent HfzG to a paid job. No `.sol` names (none of the four owns one) and no new bakes (no keys on the VPS;
WAITING-ON-CUBE › Data). Gates (pwd landing-pool-2, branch `landing/pool-2`): typecheck 0; vitest 4,790 passed, 5 failed (only
`frames.test.ts`, no ImageMagick); lint 0 errors; build 0. Fit at all six viewports unchanged from prod (605/750/782/606/692/720);
local honesty 17 PASS / 0 failed. Shots: `docs/media/landing-pool/`.

**Dec 14, motion pass (D-087), local verification on `motion/pass`, stacked on PR #3.**
The landing, address handoff, intro, itemized receipt and share poster have shorter entrances,
with readable figures and available controls from arrival. Captures and benchmark data are in
`/home/dev/reports/motion-pass/`. The verification summary is in `/home/dev/reports/motion-pass.md`.

**Dec 14, nft-slide lead (branch `deck/nft-slide`): one NFT screen (D-086), local only until its PR merges and deploys.**
Key `nfts`: NFTs the wallet holds now and its top verified collection, from one Helius DAS `getAssetsByOwner` call in the
render stage (counted against the existing 2,000/day Helius breaker, not raised). Skipped when the call fails, the page is
full, an item is malformed or fewer than 3 NFTs are held. Collection names that look like links are never shown. The four
demo fixtures are not patched (no key on the VPS), so the demo path is unchanged until cube runs
`demo:bake --nfts-only` (WAITING-ON-CUBE › Data; one 3-call Helius budget per wallet, and a failed call is reported
FAILED with nothing written or promoted). Renumbered from D-085 (PR #3 owns D-085).

**Dec 10, ninth lead (VPS): critic round 5 and wave 6 live at c398554 (D-084). Vercel success, `smoke:prod` 10/10, honesty 0 failed; checked on prod (poster, G5L1 What-if, 44S7 graveyard). Handoff: `.claude/handoffs/2026-12-10-ninth-lead-handoff.md`.**
Critic (fresh agent; new wallets 44S7K1pt…, G5L1CEjT…; 375x667 and 1280x800): 0 blockers, 3 majors, all fixed: R5-01
poster glow ended on hard edges (alpha now feathered), R5-02 What-if read as a second multiple for the best trade ("kept
running after one sale … rose another 3.6x"), R5-03 graveyard "Dead on day one" dated on the wallet's own trade ("Quiet
after your trade"). Minors and polish R5-04 to R5-10 left, listed in D-084. Gate (pwd sw-ninth-lead worktree, branch
`frosimanuel/sw-ninth-lead`): typecheck 0; vitest 4,728 tests, 5 failed (only `frames.test.ts`, no ImageMagick on the
VPS); lint 0 errors (4 warnings); build 0. Before/after: `docs/media/review-loop/{landing-r5-*,whatif-r5-*,graveyard-r5-*}`.

**Dec 10, ninth lead (VPS): wave 5, the round-4 leftovers, live at a138ed9 (D-083). Vercel success, `smoke:prod`
10/10, honesty 0 failed.** R4-11 landing poster is new Codex art keyed to a transparent ground (no black square); R4-07/08 one token label
everywhere (mint suffix for shared tickers and for copycats of ORCA, JUP, BONK, WIF, USDC, SOL, PIPPIN); R4-12 top five
wraps instead of "COMMUNI…"; R4-13 phone "Make yours" in the share page's top row; R4-14 desktop What-if centred. Gate
(pwd sw-ninth-lead worktree, branch `frosimanuel/sw-ninth-lead`): typecheck 0; vitest 4,725 tests, 5 failed (only
`frames.test.ts`: ImageMagick is not installed on the VPS either); lint 0 errors (4 warnings); build 0. Before/after:
`docs/media/review-loop/{landing-r4-poster-*,whatif-r4-desktop-after-5FZf-1280}.png`.

**Dec 10, eighth lead (AWS): critic round 4 (final) and wave 4 live at 9688ea1 (D-082). Loop stopped.** Critic (Opus,
new wallets Ciee2D3n…, 2ixx1swq…, EQmbv2nE…, 375x667 and 1280x800): 1 blocker, 3 majors, 6 minors, 4 polish. Fixed:
toughest trade showed "Bought May 16, sold April 17" (R4-01: buy date = latest buy on or before the sale, guarded in
summarize, reconcile and at render for cached reports; prod Ciee now "Sold April 17."); What-if names its own sale day
when the best trade sold later (R4-02); vs-SOL fallback has one "Your result" definition (R4-03); desktop card shows
Share at 1280x800 and 1440x900 (R4-04); card dead tokens in graveyard order (R4-05); no restated heroes (R4-06);
"Most traded" (R4-09); honest day-one gap line (R4-10). Left: R4-07/08 mint suffix on ambiguous or copycat symbols on
every screen, R4-11 landing poster on a black square (VPS art/crop), R4-12, R4-13, R4-14, R3-07. Gate (pwd marakihau
worktree, branch `frosimanuel/marakihau`): typecheck 0; vitest 4,710 tests, 5 failed (only `frames.test.ts`,
ImageMagick: environment gap); lint 0 errors (4 warnings); build 0. Vercel success, `smoke:prod` 10/10, honesty 0
failed. Before/after: `docs/media/review-loop/{trades-r4-dates,whatif-r4,whatif-fallback,card-desktop}-*`.

**Dec 9, eighth lead (AWS): improver wave 3 live at c8dff22 (D-081).** Round 3's majors fixed: What-if hero is the
saved/missed $ and the vs-SOL rows move to SOL's year with their window named (R3-02/03); no line restates its hero,
SOL moments keeps only the worst day (R3-05); landing shows "Connect wallet" beside "Show my year" above the fold at
375x667, one persona still, chips named by persona (R3-04); desktop frames the phone column, Previous/Next beside it,
type 1.15x (R3-06); minors R3-08 to R3-13. Not done: R3-07 (Q1 underlined on a card hero; not reproduced on FKey).
Gate (pwd marakihau worktree, branch `frosimanuel/marakihau`): typecheck 0; vitest 4,700 tests, 5 failed (only
`frames.test.ts`, ImageMagick 7 missing: environment gap); lint 0 errors (4 warnings); build 0. Vercel success,
`smoke:prod` 10/10, honesty 0 failed. Before/after: `docs/media/review-loop/{landing,whatif,desktop}-*`.
`secret-scan.sh` exits 2 on AWS too (no env file; self-test passes). Critic round 4 (final, Opus): see below.

**Dec 9, seventh lead: improver and critic loop (cube: "multiple rounds to make it look amazing").**
- **Round 1** (critic: 28K7, HmGu, DNfu at 375x667 and 1280x800; 18 findings). Fixed and live at a4d768f (D-079;
  Vercel success, `smoke:prod` 10/10, honesty 0 failed): dark persona share card (slide, poster, OG) instead of the cream
  list (R1-01, rated near-blocker); trades end on equal halves with the win on top (R1-04); hero by ~600 ms, settled by
  ~1.6 s (R1-03); rhythm grid fixed for short windows (R1-09); no fact twice (rhythm vs busiest, small print vs receipt,
  fees screen; Perps line moves under the receipt) (R1-07); cover no longer promises the next tap (R1-05); quiz answer
  inside the picked option (R1-08); missed-sale What-if names its method and the $ sold (R1-06); graveyard rows say
  "Dead on day one" (R1-13); a stored SOL year names its real start (R1-12).
  Left alone, on purpose: R1-02 (clips hidden under 64 px of band: forcing a minimum height pushes words under MORE);
  R1-11 percentile (sample 59 < 100 minimum, the honesty rule; top-up is in WAITING-ON-CUBE); R1-10 small wallet's one
  trade, R1-14 desktop column, R1-15 landing, R1-16/17/18 (next rounds). Gate: typecheck 0; vitest 4,609 tests, 5 failed
  (only `frames.test.ts`, ImageMagick 7 missing); lint 0 errors (4 warnings); build 0.
- **Round 2** (critic: 5FZf, 3h65, 4DaB both sizes, DNfu at 375; 18 findings). Fixed and live at 1d1a91a (D-080; Vercel
  success, `smoke:prod` 10/10, honesty 0 failed): "at least 37 a day" from an average (false) → "about 38 a day on
  average"; 4DaB's "Your result -$1,119" was right but unexplained → split into sold (-$221) and still held (-$898);
  "toughest sale" on a cover whose token was the best trade → "the one you let go too early"; more repeats cut (ticker,
  DOA folded into graveyard, persona callbacks); one-token and tiny-loss wallets; full-width card with figure + label;
  share link field with Copy, one share id per report, Download = portrait poster; Trades keeps its header; cut
  disclosure moved up; short-window rhythm row; graveyard 2x2 and kept title; crossfade instead of a black flood;
  "Tap to continue" on phones. Checked under `next start` on 5FZf and 28K7 at 375x667.
  Left alone: R2-10 (clips at 375: hidden bands now collapse; no forced minimum), R2-13 token logos (long-tail tokens
  mostly have none), R2-16 desktop scale (next round). Gate: typecheck 0; vitest 4,684 tests, 5 failed (only
  `frames.test.ts`); lint 0 errors (4 warnings); build 0.
- **Round 3** (critic: FKey, HfzG, HmGu at 375 + FKey at 1280, 3h65 at 375, landing, share flow; 13 findings: 1
  blocker, 5 major). Fixed: R3-01 blocker, the card numbered its rows "01 … 03" once the hero took row 02 (slide face
  and share images now number the rest among themselves; test `tests/lib/card/row-numbers.test.ts`). **Open for the
  next lead** (briefs in `.claude/handoffs/2026-12-09-seventh-lead-handoff.md`): R3-02/03 the vs-SOL block still
  fights the What-if hero and reads as a contradiction (FKey "+$0.28 if kept SOL" after "SOL fell 51%"; HfzG holder
  "-$448"); R3-04 landing opens on "No wallet found"; R3-05 restating lines under heroes and solmoments repeating SOL's
  high/low; R3-06 desktop column needs a frame; minors R3-07 to R3-13 (Q1 underlined on the card, top-five tie order,
  rhythm grid faint, zero rows on the tiny receipt, card figure colour differs between deck and images).
  Before/after shots: `docs/media/review-loop/`.

**Dec 9, ~19:35 UTC (clock-checked): sixth lead, waves S1 (03154fa), S2 (e2dfd51) and S3 live (D-078): 18 motion clips
now ship (intro plus 17), through one clip band; Jupiter Perps named by transaction count; RALPH's 61x checked (correct).
S1 and S2: Vercel success, `smoke:prod` 10/10, honesty 0 failed. Gate on `frosimanuel/sw-final-push-2`: typecheck 0;
vitest 4,537 tests, 5 failed (only `frames.test.ts`: ImageMagick 7 is missing here, an environment gap); lint 0
(4 warnings); build 0.**
- Clips live: intro, quiz, totals, day1, busiest, top5, held, ticker, solyear up/down/flat, and all seven personas. Each
  was checked by eye from its frames (contact sheets), passed the green and shape checks (jumps 0.04 to 0.55 of 0.6), and
  was walked under `next start` on the baked decks at 375x812, 375x667, 1280x800 (no overlap; MORE cues unchanged).
- Rejected and redone: solyear-down's first run (green in the encoded clip). quiet-one's 8th frame jumped to another
  shape, so frame 7 holds as its last frame.
- Clip band (`components/motion/ClipBand.tsx`): fills only free space, hides under 64 px, cancels its parent's gap. Room
  measured per screen: persona, ticker, day1, SolYear show on most phones; busiest, top5, held, totals at 812 tall;
  quiz and rhythm rarely (rhythm's clip is not made). Card and graveyard get no clip (their real card and tombstones are
  the object).
- Perps: `coverage.perpsTxCount` from programs already fetched; "You also traded perps on Jupiter: N transactions." on the
  ticker (or the no-swap totals sentence). Cached reports show it only after a rebuild (7-day cache).
- Not made (no screen wired or no room): rhythm, percentile (SlideFrame has no flexible slot), trades, what-if, fees,
  solmoments, longhold, doa, survivors, graveyard, card.

### Earlier (Dec 9, fifth lead)
**Dec 9, ~17:10 UTC (clock-checked): fifth lead, waves R1 (0ab2e26, D-077) and R2 live: Vercel success, `smoke:prod` 10/10,
honesty 0 failed for both (R2 checked live on HmGu). Gate on `frosimanuel/sw-final-push-2`: typecheck 0; vitest 4,516 tests, 5 failed (only
`frames.test.ts`: ImageMagick 7 is missing here, an environment gap); lint 0 (4 warnings); build 0.**
- Art works (D-077): Codex saves images under `~/.codex/generated_images/<session>/`; the runner now reads them from
  there. Intro clip made from 12 Codex frames, checked by eye, plays in the intro's middle band (checked under
  `next start` at 375x812, 375x667, 1280x800: no overlap, no MORE). Frames: `/tmp/claude-1000/s/868922235274/scratchpad/art/intro`.
- Review 5 leftovers fixed: graveyard date order, MORE on small overflows, perps wallet's $0 rows and $0 SOL comparison,
  "worth about $0.00", quiz "Under 2". Checked live at 375x667 on HmGu, 3h65 (tombstones Jan 1, 2, 4, 5, Oct 27; MORE on
  its quiz and receipt), 4DaB, 5wnt; the intro clip plays (held at 6 s) on all five decks walked.
- R2: one trade reads "1 trade / this year", not "1 trade / trades this year" (HmGu, seen in the live walk).
- Handoff: `.claude/handoffs/2026-12-09-fifth-lead-handoff.md`.
- Open: the other 27 motion objects (plans exist: `pnpm tsx scripts/art/frames/runner.ts` dry run); the deck never names
  perps (no data for it); RALPH's 61x on Gake's cut day unchecked (no API keys).

### Earlier (Dec 9, fourth lead)
**Dec 9, ~16:05 UTC (clock-checked): fourth lead, waves Q1 to Q3 live at 1a72df6 (D-076): Vercel success, smoke 10/10,
honesty 0 failed. Gate on `frosimanuel/sw-final-push-2`: typecheck 0; vitest 276 files, 4,505 tests, 5 failed (only
`frames.test.ts`: ImageMagick 7 is missing here, an environment gap); lint 0 (4 warnings); build 0.**
- Cut reports never say "year" for their window: "Share your stretch", "Your stretch in numbers", trades and day-one tags,
  day one's sentence, six sublines, and the share page ("Jan 1 to Jan 5 of one Solana wallet's trading"). Checked live
  on 3h65… (cut Jan 5) by reviewer 5.
- R4a/R4b: a multiple hero lands whole (no "0.9x" next to a profit); a tap on an answered quiz option advances (live
  pass on 4 decks); the rhythm drops a streak that holds every active day; "Against just holding SOL" is a real heading;
  a no-swap wallet counts its free-token transactions.
- Review 5 (Kamino lender, JUP staker, Jupiter Perps user, Nov/Dec-only 791-trade wallet, cut 3h65): fixed "10 of 2
  stopped trading" (the graveyard now judges swapped tokens only; fresh runs only, cached reports keep it for 7 days),
  "1 trades" and a "busiest" day tied with another, and the holder teaser on a Grinder-pace wallet.
- Cut-day valuation, fresh live run 3h65… (cut Jan 5, generated 15:02 UTC): realized −$23,843, total −$23,418, so
  +$425 held value. Most of its tokens died within days, so at today's prices that would be near $0; consistent with
  cut-day pricing, not an independent price check (no API keys on this VPS).
- Art (D-074): Codex logged in ("Logged in using ChatGPT"), auth-check ok. Intro run made 0 frames: Codex answered but saved no image ("no-image"; 
  work dir `/tmp/claude-1000/s/970174836335/scratchpad/art`); see the handoff for assembly and wiring.
- Still open: perps wallet story, 375x667 MORE cue misses, cut graveyard order; full list in `.claude/handoffs/2026-12-09-fourth-lead-handoff.md`.

### Earlier (Dec 9, Wave P)
**Dec 9, ~16:30 UTC: third lead, Wave P live at b700a3e (D-075): Vercel success, smoke 10/10, honesty 0 failed. Gate on
`frosimanuel/sw-final-push-2`: typecheck 0; vitest 274 files, 4477 passed, 2 expected fail, 5 failed (only
`frames.test.ts`, no ImageMagick 7 here); lint 0 (4 warnings); build 0.**
- Cut reports: slide 1 and the receipt name the stretch, never the year (checked live on 5FZf: "Your stretch", "Part of
  your 2026", "One sale in this stretch still stings", "Your stretch, itemized"). The card's "Result to <date>" now values
  held lots at the cut day's close (needs a fresh run; reports cached before this keep the old figure for 7 days).
- Verified and fixed: Marinade and SPL stake-pool LST conversions count as swaps; "Failed, fee paid" counts only
  fee-paid failures; the receipt fits 1280x800 and 375x667 (live 5FZf: 0 px overflow).
- Upstash `helius:txs:v1:*` cleanup done (164 keys, from the Mac). Art (D-074): `codex login status` still "Not logged in".
- Still open: "SHARE YOUR YEAR" button, the "In numbers" headline and the share page's "A year of..." on cut reports; the
  What if "Your result / kept the SOL / Difference" block has no heading; R4a's best-trade 0.0x count-up, quiz tap, zero-swap
  deck, dev-wallet launch; RALPH's 61x peak on the cut day.

### Earlier (Dec 9, dbe3976)
**Dec 9, ~15:30 UTC: dbe3976 live (SOL moments: no "did not trade" before the wallet's first trade, from reviewer R4a):
Vercel success, smoke 10/10, honesty 0 failed. Gate: typecheck 0; vitest 4461 passed, 2 expected fail, 5 failed
(`frames.test.ts` only); lint 0 (4 warnings); build 0. Handoff: `.claude/handoffs/2026-12-09-second-lead-handoff.md`.**
- cube (Dec 9): art via OpenAI (D-074). Codex auth-check failed with 401; a device login was started and its code went to
  the coordinator. Upstash `helius:txs:v1:*` delete approved; no credentials here, so it runs from the Mac. Vercel stays
  as is (ticked).
- Reviewer pass 4: R4a covered 4 wallets (retail, pump.fun dev, DCA multisig, newcomer); its findings are in the handoff.
  R4b was still running.

### Earlier (Dec 9, Wave O)
**Dec 9, ~14:30 UTC: Wave O (the 7 open items of the Dec 9 handoff, D-073) live at e18b08b: Vercel success, smoke 10/10,
honesty 0 failed. Gate on `frosimanuel/sw-final-push-2` (this worktree): typecheck 0; vitest 269 files, 4460 passed,
2 expected fail, 5 failed (only `frames.test.ts`, no ImageMagick 7 here); lint 0 (4 warnings); build 0.**
- Cut wallets (5,000-transaction cap): the persona asks "So, who were you from January 1 to <date>?"; the share card's
  fallback leads say "trades from Jan 1 to <date>" / "dead tokens you traded from ...". The fetch still reads oldest first.
- Persona: The Sniper no longer fires at Grinder pace (20+ trades per active day); D-049 order otherwise unchanged.
- Rhythm: week columns capped at 1.25rem (was `1fr` of 28rem: 3 active days drew 330 px circles). Top five: a word hero
  (no digit) drops the 96 px number floor, so "SUPERCYCLE" fits at 375.
- SOL comparison after the cap, verified in code: lots with no visible sale ran to today on both sides (pipeline asOf =
  request time). A cut report now shows no "If you had kept the SOL instead" (What if row, card lead, share moment,
  metrics, and the baked 5FZf punchline "You beat plain old SOL by about $9,533", rerendered).
  **Still open:** the card's "Result through <date>" on a cut report includes those lots' unrealized value at today's
  price. Honest fix: price cut reports at the cut day (`priceAndMeasure` asOf), which also moves counterfactuals and
  graveyard dates; too broad for now.
- Bot/MEV re-check on production: HWLAW… done in 7 steps, 81 s, share OK; 9973h… done in 6 steps, 4.8 s: 1,746
  transactions in 2026, no priced swaps (1,683 never touch its balances), so the honest "active, no swaps" deck.
- Loading note: "Busy wallets can take up to two minutes" (R2 measured 76 to 111 s); live.

### Earlier (Dec 9, Wave N)
**Dec 9, ~13:30 UTC: Wave N (R2 review fixes) live at 1ef8997: Vercel success, smoke 10/10, honesty 0 failed. Gate: typecheck 0; vitest 4447 passed, 2 expected fail, 5 failed (frames.test.ts only, no ImageMagick); lint 0 (4 warnings); build 0. Handoff: `.claude/handoffs/2026-12-09-final-push-handoff.md`.**
- Wave M live at 1d122dd (Vercel success, smoke 10/10, honesty 0 failed).
- Reviewer R2 (whales, memecoin traders, bots; 7 addresses, 6 report starts) finished. Fixed in Wave N, verified in code:
  - The first tap on a slide did nothing when the slide had played to its end: nothing marked it settled except a tap.
    `useBeat` now tells the shell 1 s after the clock ends (all staged animations end by ~3.9 s, so nothing snaps).
  - Counts in sentences now group thousands ("1,115 failed attempts", "1,170 trades").
- Open from R2, not fixed (next lead): busy wallets past the 5,000-transaction cap get only early January, but the
  persona, card and share page still say "your year"; every heavy wallet is "The Sniper" (Cented, ~900 trades/day,
  fits "The Grinder"); the rhythm slide with 3 active days renders huge stacked circles; Top five clips long names at
  375 px ("SUPERCYC"); the SOL comparison may go negative after the cap (suspected); the two bot/MEV wallets
  (HWLAW…, 9973h…) failed on the older build and need a re-check; live reports took 76 to 111 s against "up to a minute".

### Earlier (Dec 9, Wave M)
**Wave M (narrative, D-072) gated and pushed.**
- Wave L live at a740576 (Vercel Ready, smoke 10/10, honesty 0 failed). Live check by orchestrator: defi2 5SQkMdG2…j5DCH (was 503 CACHE_UNAVAILABLE x2) now completes: job baeabcb5, 6 steps, status done, 116 CoinGecko + 52 Helius calls.
- Wave M: one story per deck (D-072). Per baked wallet: 5FZf opens "One sale this year still stings: MIHAO", the cut
  line says why it stops at Nov 13 (5,000 transactions), What if reads "You sold part of MIHAO on November 10, 5 days
  before it went 12x", the SOL row reads "If you had kept the SOL instead". FKey opens on the ÜBERCAT sale What if pays
  off. 28K7 opens "One trade this year went right: T*RD". HfzG opens "You bought and mostly held on", persona "The Quiet
  One" because all 11 trades were NKT, card row "$115 of NKT still in your wallet". Orchestrator fix on top: the intro's
  hero tag no longer repeats the sentence under it.
- Gate on `frosimanuel/sw-final-push-2` (this worktree, rebased on `a740576`): typecheck exit 0; vitest 265 files, 4443
  passed, 2 expected fail, 5 failed (only `frames.test.ts`, no ImageMagick here); lint exit 0 (0 errors, 4 warnings);
  build exit 0; `stability.mjs` PASS on 28K7 at 375x812 and at 1280x800 with reduced motion.

### Earlier (Dec 9, Wave L)
**Dec 9, ~05:00 UTC: Wave K live at `cc5a82f` (Vercel Ready, smoke 10/10, honesty 0 failed, stability PASS on FKey at
1280 on production). Wave L (busy wallets, D-071) gated, pushing.** Gate on `f881b58` (detached gate worktree of the
lane's branch, fast-forward of `cc5a82f`): typecheck exit 0; vitest 264 files, 4420 passed, 2 expected fail, 5 failed
(only `frames.test.ts`, no ImageMagick here); lint exit 0 (0 errors, 5 old warnings); build exit 0. Not provable without
keys: real slim sizes and step timings; checked after the deploy on one busy wallet (below).
Reviewers so far: R1 8 wallets/inputs, R3 9 (NFT x2, DeFi/LP x2, staker, farmer, dormant x2, program); R2 (whales,
memecoin traders, bots) still running. Narrative lane running on R1 and R3's notes (staking and dormant wallets get blank
decks; "X carried your year" can name a $0.20 trade; swap-only counts read as all activity).

### Earlier (Dec 9, Wave K)
**Dec 9, ~03:40 UTC: Wave J is live at `171ce60`; Wave K (reviewer fixes) gated, pushing.**
- Wave J after the push: Vercel Ready; `pnpm smoke:prod` 10/10; `check-prod-honesty.sh` 0 failed; production
  `stability.mjs` on 28K7 375x812 with a quiz pick PASS (0 flashes, 0 snaps; was 16 and 2).
- Wave K, data lane (merged from its worktree), D-070: one "most traded" ranking by swaps across receipt, quiz, Top five
  and card; death dates never before the wallet's own trade and worded as what they count; card and What if say the same
  thing about a dodged sale; the SOL comparison once; Escape Artist never for a token still held (HfzG is now "The Quiet
  One"); mint suffixes keep their case; the empty wallet's card no longer repeats its line or offers a share it can't make.
- Wave K, layout lane: the quiz answer and the receipt edge stay above the footer and pill at 1280 and 375 (the More cue
  re-measures after a transition; `data-keep-clear`); "-78%" no longer clipped (hero fit counts wide glyphs); Best and
  toughest cross over instead of going blank for 400 ms; the share page's CoinGecko wordmark and "See a demo" readable;
  the landing error no longer pushes the button; `/w/0x…` shows the Ethereum message and starts no job; the loading line
  only moves forward and keeps two lines of space; a step killed at the 60 s platform limit reads as "too busy" (inferred
  from code; the real fix, a mid-month time check in `fetch-events`, is open); the deck keeps its place in `?at=`.
- Gate on the merged branch (`/home/manu/orca/workspaces/solana-wrapped/sw-final-push-2`, `frosimanuel/sw-final-push-2`):
  typecheck exit 0; vitest 261 files, 4384 passed, 2 expected fail, 5 failed (only the ImageMagick-less
  `frames.test.ts`); lint exit 0 (0 errors, 5 old warnings); build exit 0; `stability.mjs` PASS on 5FZf and FKey at
  375x812 and 1280x800.

### Earlier (Dec 9)
**Dec 9, ~01:50 UTC: Wave J (jitter) gated on the VPS; pushing.** Lead runs on cube's VPS (no `.env`: no keys, so real
wallets are tested on the live site and local builds serve only the four baked ones; `lockf` is `flock` here).
- What jittered: (1) after every slide transition the previous slide painted back for one frame, opaque and in place
  (16 of 16 transitions at 375x812 on production; an opacity flash, so CLS stayed 0). Cause: `startRun`'s done handler
  cancelled the exit animation before React removed the leaving layer (`lib/motion/transitions/runners/kit.ts`). Fix
  `e72ab27`: hide the leaving layer on done. (2) The quiz reveal pushed question and options up 43 to 56 px (QuizSlide
  centres its column); `9a25061` reserves the answer's space. (3) At 1280 the outside Previous slid 30 px on the last
  slide; `169a9d2` keeps the row's width. Guards: runner, quiz and shell tests (RED first), a static check that nothing
  animates a layout property (`4778715`, also Progress now scales), and `scripts/frame-check/stability.mjs` (`588ee4c`).
- Checked by me, independent run of `stability.mjs` on 28K7 at 375x812 with a quiz pick: production FAIL (16 flashes,
  2 snaps of 56 px on the quiz heading); local build of `588ee4c` PASS (0, 0, 0).
- Gate on `588ee4c` (`/tmp/.../gate1`, detached worktree of `frosimanuel/sw-final-push-2`): typecheck exit 0; vitest
  258 files, 4321 passed, 2 expected fail, 5 failed, all 5 in `tests/scripts/art-frames/frames.test.ts` because
  ImageMagick 7 (`magick`) is not installed on this VPS (file untouched since Dec 4; passed on cube's Mac); lint exit 0
  (0 errors, 5 old warnings); `next build` exit 0.
- Reviewers on the live site so far: R1 (4 samples, invalid inputs, USDC mint, a new wallet, a failed-heavy bot), R2
  (whales, memecoin traders, bots) and R3 (NFT, DeFi/LP, staker, farmer, dormant, program) running. R1 found slide
  contradictions (top token vs Top five and the quiz; graveyard death dates vs later trades) and layout overlaps at
  1280; a data lane and a layout lane are fixing them.

### Earlier
**Dec 4, ~20:05 UTC: LIVE. Wave C is on production at `60a5f3a` (was Wave A `dc79555`).** Gate from
`/Users/cube/casa/solana-wrapped` on main at `60a5f3a`: typecheck exit 0; vitest 257 files, 4308 passed, 2 expected fail,
exit 0; lint 0 errors (5 unused-variable warnings, all there before); `next build` exit 0. Under `next start`: `/` and the
four baked `/w/` pages 200 with no placeholder, `/dev/art` 404, the Share button shows on the real `/w/` card. After the
push: Vercel Ready, `BASE_URL=… pnpm smoke:prod` 10/10, `scripts/check-prod-honesty.sh` 0 failed, production's preview
image is byte-identical to the local build. Next: the generators, both still waiting on cube (WAITING-ON-CUBE, top three).

**Dec 4, ~19:45 UTC: S1, S2 and the address-case fix landed; the card on screen and the share PNG now say the same thing.**
- **S1** `42fa979`: the share PNG and the landing preview draw nothing (no comet, no shape; cream face, dark ink, Anton
  title; the preview is type on night with a pastel headline). `lib/card/comet.ts` deleted. HfzG's third fact no longer
  repeats "11 trades" (active days instead). Checked by me: contact sheet and 11 files 101 tests, exit 0.
- **D-069** `38a137d` and **S2** `272f054`: my review of S1's sheet found the screen card and the PNG had different third
  rows (and row 2 named the dead tokens only in the PNG). Now the share model owns the card's title, rows, address and
  period on both; the view's chips are only the fallback. `/dev/deck` passes the same model as `/w/`. Contact sheet
  reviewed (4 wallets, screen next to PNG). Lane gates: typecheck exit 0; vitest 256 files, 4306 passed, 2 expected fail.
- **Orchestrator** `0b29a67`: the tag style uppercased the short address ("5FZF...FTIJ" is a different address). The
  address now keeps its case on the intro and the card (`address-case.test.tsx`, RED first). 52 slide files, 464 tests,
  exit 0 (`/Users/cube/casa/solana-wrapped`, main); checked on a 375x812 screenshot.
- Small, tracked, not fixed: the intro shortens the address with "..." and the card with "…"; the card's meta line wraps
  the period onto a second line at 375 px.
- Screen lanes, each checked by me on its contact sheet and with its suites:
  - **N2** `d4722d2`: DOA, HELD, QUIZ, SURVIVORS, TOP5 centered with `justify-center-safe`, compact TOP5 rows; `n2-real` 8/8.
  - **N3** `5642160` then `b8d0f1d`: SolYear says "not your chart" once, Persona drops the burst (D-068); SolYear and
    SolMoments fit 375x667 (shorter canvas chart, tighter rows); FEES states each number once. "Persona PAUSED" was a
    hidden capture tab, not the app.
  - **N1** `12b4af8`: RHYTHM on real dates fits 375x667, short dates ("Oct 26"), no "1 DAYS" streak. Its "frames look
    settled" worry was its capture tool waiting 5 s for load; the fake-timer suites prove setup, beat, reveal.
  - **Orchestrator** `c02da5d`: the coral beat bar on DAY1, BUSIEST, LONGHOLD, RHYTHM was decorative by its own comment, so
    D-068 drops it. New `n1-nothing-drawn.test.tsx` (RED verified with the bar put back). 26/26, typecheck exit 0, eslint 0.
- **W1** `bd31fce`: fees is never planned next to ticker (D-058); `a9d6a96`: "an 11x" (`withArticle`). Recounted at
  `b8d0f1d`: 5FZf 13, FKey 13, 28K7 14, HfzG 10, same key lists.
- **AX** `1b9b621`, `900d85d`: `artVisible` is true only for `GENERATED_IDS` in every environment; placeholders only on
  `/dev/art` (404 in production). Codex frame path is ready (dry run lists 28 objects; intro 12 frames), but both auth
  checks failed with 401, so nothing was generated. Spec changes old → new are in its commit and in D-068.
- README deck section rewritten to the real screens and counts (was "seven at most").
- What cube sees now: type on the warm aura with an empty calm middle on every screen. That middle is where the generated
  objects go; both generators are still blocked on cube (WAITING-ON-CUBE › Accounts: `codex login`, a billed Google key).
- **C1** (`96ee307`): with no generated art the card face is type-led (hero title, three equal rows, no empty cream
  block); with art the old layout stays. Checked by me: contact sheet (4 wallets x 3 sizes) and its suites, 14 files
  179 tests, exit 0 (`/Users/cube/casa/solana-wrapped`, main). Its PNG needed no layout change.
- To check at the gate: C1 saw no Share button on `/dev/deck` card shots (likely no ShareProvider there); confirm it on a
  baked `/w/` page under `next start`.
- WAITING-ON-CUBE now opens with the three blockers in order (`77cdbba`).
- Held: adding HfzG to `scripts/check-prod-honesty.sh` waits for cube's Vercel `DEMO_WALLETS` fix, or the check would open
  a non-baked `/w/` page on production and start a paid job.

**Earlier, ~19:00 UTC: the real deck meets D-053 (13, 13, 14, 10 screens); D-068 takes every drawn placeholder out of sight.**
- W1 landed `2b5eb99`: every V2 builder wired. My own count (`$S/count-slides.ts` on the baked fixtures, exit 0): 5FZf
  heavy 13, FKey degen 13, 28K7 graveyard 14 (adds doa), HfzG holder 10 (floor met honestly). No baked wallet reaches
  longhold, fees, solmoments or survivors. W1 resumed for: the persona line "before a a big jump", the DOA hero "0 DAYS"
  (plain words), and `/dev/screens?at=<key>` with labelled sample views so those four screens can be reviewed.
- W1 follow-up landed: `e87cd53` (`/dev/screens`, sample views behind a red "SAMPLE DATA, dev only" banner, an import guard
  test), `bd1ae37` (persona line, no doubled article), `32d4ca2` (DOA hero "UNDER A DAY"). My run of the three suites in
  `/Users/cube/casa/solana-wrapped` on main: 24 of 24, exit 0. W1's full run: typecheck exit 0, vitest 4243 passed.
  Why the four screens never show in a baked deck: longhold, fees and solmoments are reserve-only (`deck-shape.ts:61`)
  and the reserve loop stops at 10 (`:94`); survivors needs a holder with zero dead tokens (`:130`). Open nit for
  polish: templates like `a ${rise}` can print "a 11x".
- PL2 landed `3ade06e`: the More cue is a radial pill (no band, no hard edge), the body pads `pb-12`, the hook fits 375x667.
  Test changes are spec changes for the new cue (`pb-8` → `pb-12`, gradient band → radial). The "blank what-if" was a
  capture before settle. Forwarded to N1: RHYTHM's streak line clipped at 375x667.
- D-068 (`de285d8`, cube): nothing drawn is ever shown, dev server included; every visual is generated raster that moves
  (Google clip or Codex frames) through `MotionObject`. **AX** launched: placeholders and kit shapes render only on a new
  `/dev/art`, and a Codex frame path (plan, runner, assembler with hue and shape checks) is ready to run the moment
  `codex login` works. Brief: `$S/wave-c/AX-brief.md`.
- N1, N2, N3 resumed to shoot their screens on `/dev/deck` now that the wiring landed (contact sheets `contact-2.png`).
- Both generators wait on cube: Codex exec still 401 at 18:49 UTC; Google key still on free-tier quotas (18:38).
- Found by checking PL3's README count against D-053. `toSlideViewModel` builds only eight views. V2's builders in
  `lib/slides/beats/*` (day1, busiest, rhythm, top5, held, ticker, fees, solyear, solmoments, longhold, doa, survivors,
  quiz) are never called, so `planDeck`'s 15 to 17 planned keys fall back to 7 screens for 5FZf, FKey and 28K7, and 4 for HfzG.
  No screen component was ever built for any Wave C key: lanes N1 to N3 never ran. **Persona renders an empty frame in
  every real deck today** (`Deck.tsx` falls through to an empty `SCREEN_RENDERERS`; `deck.test.tsx` excused it).
- `423bfa3` (orchestrator): one renderer file per screen lane (`components/slides/screens/n1|n2|n3.tsx`), spread by
  `screen-registry.tsx`, so three lanes never write the same file.
- Running: **W1** wires every builder into the view model, pins the real key lists per baked wallet (5FZf 13, 28K7 13,
  FKey 14, HfzG floor 10 or a cube question, never padded), fixes the `R*TARD` mask gap PL1 found, and adds `/dev/deck`
  (`?w=<wallet>&at=<key>`). **N1** DAY1, BUSIEST, RHYTHM, LONGHOLD. **N2** QUIZ, TOP5, HELD, DOA, SURVIVORS. **N3**
  PERSONA first, then SOLYEAR (canvas line), SOLMOMENTS, TICKER, FEES, and drops the persona exception in `deck.test.tsx`.
  Briefs: `$S/wave-c/W1-brief.md`, `N-common.md`, `N1-brief.md` to `N3-brief.md`. PL2 is still running.
- PL1 landed and checked: `429dae9` (D-066, one `artVisible` gate) and `b6346f9` (D-067, `displayTicker` uppercases, then masks).
  My own run of its two new suites: 24 of 24, exit 0. No baked punchline string carries a lowercase ticker. CardSlide still
  dims by `isPlaceholder`; forwarded to PL2.
- Landed since (local only): W1 `b47f96e` (/dev/deck) and `9fb87ab` (R*TARD mask gap); N3 `9bb6d33` (persona, deck test now
  fails on any unrendered key), `473f964` SOLYEAR, `f3ab685` SOLMOMENTS, `1530d0c` TICKER, `cb512ae` FEES; N2 `65b0410`
  QUIZ; N1 `7decc1c` DAY1, `191a3e3` BUSIEST, `662c039` RHYTHM, `1eaf75f` LONGHOLD. My run of N1's four suites: 18 of 18,
  exit 0. N1 shot no screenshots (W1's wiring had not landed); its contact sheet is still owed.
- Sent to W1: `SolMomentsData.*.traded` (N3), and `beatsFor` entries for every new key (N2 found that without them a tap
  skips the reveal, and on QUIZ skips the answer).
- Google billing re-checked at 18:38 UTC after cube said it is on for BET and production: still 429 on free-tier quotas.
  The shell's key is from another project; WAITING-ON-CUBE has the two fixes. MP stays parked.
- PL2 landed `ebf67eb` (teal out of all twelve plates, 0.00%; new ban hue 170 to 190 at 1% per plate, calm-zone worst 5.42)
  and `442cc01` (card hero fades at its edges, no flat panel at 1280, CardSlide hides the hero via `artVisible`). My run of
  its five suites: 107 of 107, exit 0; tests only added or widened. Sent back: at 375x667 the MORE cue overlaps the hook's
  last line and still ends in a hard edge (also at 1280), and the hook should fit 375x667 without scrolling. N2 landed
  `cddeb29` TOP5, `917e906` HELD, `2e08a3d` DOA, `008204a` SURVIVORS; N3 `90adc01` (persona burst under the text).
- Stopped the old art option O3 (Codex sign-in never came; superseded by D-064). O2 ended with placeholders only.
- The push stays held until W1, N1 to N3 and PL2 land and the full gate (plus a production-build scan for `ph-` and
  PLACEHOLDER) is green. Production still runs Wave A (`dc79555`).

**Dec 4, ~18:27 UTC: MO, NG and RS3b landed and checked, main gated green, D-066 and D-067, polish lanes running. Local only.**
- Gate on `e48b6d3` (`/Users/cube/casa/solana-wrapped`, `main`): typecheck exit 0, vitest 4001 passed of 4001 in 221
  files, exit 0. Lint had 1 error (`no-this-alias` in `tests/helpers/fake-waapi.ts`, from K0); the fix is in `dce9ac9`.
  139 baseline test names went since Phase 0. Every one belongs to removed SVG kit shapes, the dropped lime and mint
  fields, three to four chips, or the D-060 re-bake. Contrast coverage moved to the plates' calm-zone gate.
- MO `ad87f69`:
  - What landed: the Google pipeline in `scripts/motion/`, `MotionObject`, and `/dev/motion`. The manifest has no
    stand-ins, and the stand-in media stays out of git.
  - The key: it goes only in the `x-goog-api-key` header, and a grep of the commit finds none.
  - The pilot: `pnpm motion:pilot` is a dry run. The orchestrator ran it: estimate US$1.67 (about US$0.43 per 6 s
    clip), spent US$0. `--run --budget 12` waits on billing.
  - `e48b6d3` commits both script lines (NG's `name:fixtures`, MO's `motion:pilot`).
- NG `7e3d9d4` (D-061, D-062): the orchestrator's own count finds 0 truncated names in all four fixtures. The masked
  ticker shows as `T*RD`. The cost was 4 Helius calls and 0 CoinGecko calls. Its test changes are only `TARD` → `T*RD`
  plus new tests.
- RS3b `668ad96`: four demo chips, the End row, and the dark `/dev/states` label bar. Its contact sheet shows every art
  slot with a painted "PLACEHOLDER" sticker (card, landing, loading), a hard edge above the footer row, and a calm
  middle that reads as a box.
- D-066: placeholder art never ships; a production build renders nothing for an art id that is not generated. D-067:
  tickers are uppercase on every screen, with the mask applied after.
- Running:
  - PL1: D-066 and D-067.
  - PL2: hard edges, the 1280 card panel, and teal in the plates. MO saw teal on the plate edges; PL2 measures it, and
    any plate over 1% gets regenerated.
  - PL3: the README (four wallets, real screen counts, motion pipeline note).
- Push held until PL1 lands, so production never shows a placeholder. The production smoke still needs Vercel
  `DEMO_WALLETS` (WAITING-ON-CUBE).

**Dec 4, ~18:05 UTC: cube asked for the clip's object animations, made with Google (D-064). Local only.**
- cube pointed at the article's g-2 clip: one glossy heat-map iridescent 3D object rises out of a violet glow,
  opens or transforms into a second object, and settles in a halo. Generation moves from Codex to Google's models
  (a Gemini image model for stills, Veo for motion), through a pipeline in `scripts/motion/`.
- Running: MO (the pipeline plus a pilot: gift box opens into a coin for the Intro, coin into tombstone for the
  Graveyard, the `MotionObject` component, `/dev/motion`; estimated spend cap US$12), NG (D-061 ticker guard, D-062
  real names for every displayed mint through one Helius batch call, D-063 quiz tie).
- MS finished `9f6d888`: `docs/design/motion-objects.md` gives every screen in deck order an object A, a transform and an
  object B, seven persona objects, shared prompt blocks and a continuity rule (29 clips, 44 stills by tier). D-065 answers
  its two questions: P1 first behind the pilot gate, then P2; the quiz, percentile and ticker keep the aura alone; the
  recurring coin is a plain embossed coin with no mark.
- K0b finished `f8f5367` (checked on `aura-contact.png` and the test diff): taller 1080x2340 plates put the glow on all
  four edges with a calm middle (worst calm-zone contrast 6.69, gate 4.5, no-green test untouched); the body spans the
  stage and reserves the chrome; the 375x667 Totals footnote now scrolls above the Share pill behind a More cue; dead
  candle code and unused textures removed (5 candle tests went with them). Not done: the frame grid, the `/w` first-load
  JS figure, and a 50 to 67 ms frame on the flood under 4x CPU throttle. Seen: a hard dark strip behind the More cue.
  Its full run: 22 failures in `tests/lib/slides` and `tests/lib/card` (TARD labels, dead-token lines, the Sniper rule),
  which sit in NG's area while NG is still running; typecheck fails on MO's in-flight motion test. Re-gated after both.
- **Google generation is blocked on billing.** The `GEMINI_API_KEY` project is on the free tier: every image or video
  call returns HTTP 429 with a quota of 0 (MO's report, confirmed by the orchestrator with one call). Veo is gone; the
  video model is `gemini-omni-1.2-flash` (D-064 amendment). MO finishes the pipeline, `MotionObject` and `/dev/motion`
  without real calls; the pilot is one command, about US$3, and runs once cube turns on billing (WAITING-ON-CUBE).
- RS1b finished `ff6b5b2` (checked on its contact sheet): the Intro, Totals and Trades art now sits at the edges behind
  a shared mask, the Intro reserves room for "Tap to continue", and the aura reads on all four edges. Still open: the
  placeholder comet crosses the Intro middle (the motion object replaces it), at 375x667 the Totals footnote sits under
  the Share pill (sent to K0b), and ticker casing is mixed (`MIHAO` hero, `mihao` chip, `Hypurr`); one rule is needed.
- SY finished: the cap bug is fixed (`6c081e9`), the four wallets re-baked at 201 of 240 CoinGecko calls (ledger checked
  against each `.meta.json`), and nine tests were handled under D-060 (`d255607`, `756943c`, no weakened assertions
  found). Its gates: typecheck exit 0, vitest 3890 passed, 2 expected fails, exit 0 (`/Users/cube/casa/solana-wrapped`,
  `main`). Still truncated after it: FKey 4 displayed mints, 28K7 2, HfzG 1 (native SOL), which is NG's D-062.

**Dec 4, ~18:00 UTC: aura base verified, three lanes on it, D-061. Local only, nothing pushed.**
- U2 `0be013f` landed the D-059 aura base (dark warm base, grain, edge aura plates in `public/aura/`, cream ink, coral
  accents, `/dev/aura`). The orchestrator reverted one thing: U2 had narrowed the no-green test to hue 75-165 and
  dropped the lime case; `45c20d1` restores 65-170 with lime banned (72 tests pass).
- Seen on U2's shots: the 28K7 Intro hero reads `TARD` (a real ticker, two mints), placeholder art floods the calm
  middle, "Tap to continue" overlaps the body line, and the aura reads only as thin top and bottom bands.
- D-061: a slur in a ticker is masked on screen (`T*RD`), the data stays whole. The guard lane starts after SY lands,
  since it touches `lib/slides` and the tests SY is re-pinning.
- Dev server `:3100` restarted 17:58 UTC without `DEMO_WALLETS`, so it serves the four baked wallets (HfzG checked).
- Running: SY (symbol fix, re-bake, re-pin), RS1b (Intro, Totals, Trades on the aura; art out of the middle; tap
  hint), RS3b (Card, End, landing with four chips under the served-list rule, loading), K0b (art full-bleed, flood
  labels, next-set preload, aura strength on all four edges, orphan cleanup).
- The three art option lanes ended with placeholder art only: Codex still fails with HTTP 401 (re-tested 17:57 UTC).
  The option pick waits on `codex login` (WAITING-ON-CUBE › Tooling).

**Dec 4, ~17:50 UTC: re-pin landed, token-name regression found. Local only, nothing pushed.**
- RP `5286fa8` re-pinned 12 test files from the re-baked fixtures (derivations in its report). The full suite after
  it: 14 failures in 11 files. 4 are U2's in-flight work (art-budget, art-doc, type-scale, deck-shell-fix), told to U2.
- The re-bake replaced real token names with truncated mints (FKey "Art" became `J1cn…zvMM`; truncated names FKey
  0 → 5, 28K7 0 → 2). Lane SY fixes it in code with a regression test, re-bakes the four wallets (cap 240 calls, no
  scout), re-pins, and applies D-060 to the nine tests whose intent the new data broke (FKey is now The Token
  Tourist, degen shape; graveyard and Gravedigger keep coverage on derived fixtures).

**Dec 4, ~17:50 UTC: D2 closed, test re-pin lane running. Local only, nothing pushed.**
- D2's bake is checked through the meta files: 201 CoinGecko calls (thin 6, FKey 25, 28K7 34, 5FZf 136) plus 3 scout
  calls = 204 of 300. Four wallets are baked; `HfzG…` (thin) joins `BAKED_DEMO_WALLETS` and `.env.example`.
- No holder wallet: the scout found none at unrealized share >= 0.5 (best 0.30). Per wave-c.md the holder shape stays
  a tests-only synthetic fixture, never shown as a real wallet.
- Vercel sets `DEMO_WALLETS` to the old three in Production and Preview: added to WAITING-ON-CUBE. The landing chips
  will render only addresses the server actually serves from fixtures (rule handed to the landing re-shoot).
- The local dev server on :3100 still has the old three-wallet env. Do not open `/w/HfzG…` there until it restarts
  after U2.
- Lane RP re-pins about 35 tests that pin pre-re-bake FKey numbers and the 6 → 7 slide count, each value derived from
  the fixture.

**Dec 4, ~17:40 UTC: D-059, the look returns to the 2026 reference. Local only, nothing pushed.**
- cube, ~17:30: "go back properly to this reference" (the article). D-059 replaces the flat bright fields with a dark
  warm grain base, a blurred iridescent edge aura with a calm dark middle, light ink, pastel numerals and foil objects.
  Field keys become aura hue sets. No green and no lime anywhere. Structure, kernel, deck and beats stay.
- New lane U2 (aura base): fields, backdrop, grain, `/dev/aura`, placeholder plates until Codex works.
- RS1 and RS3 are told to stop tuning colors for light fields; they re-shoot the slice after U2.
- Landed since the 17:35 entry:
  - A1 `878fdc9`: manifest typed on SlideKey.
  - K0 `7da9e4e`: the StoryShell kernel.
  - V1 `70cca5b`: deck by shape and D-058.
  - RS3 `1f1167d`: the card on sun, now superseded by D-059.
  - V2 `707c317`: 14 beat builders, 104 tests.
  - D2 `1c965ab`: fetch wiring.
  - RS1 `aa48c0a`: the Intro and Totals slice on the old look.
- D2 has the go for the bake: 248 projected calls, a 300 ceiling, the scout first, thin as the canary.
- RS3 stopped at 0e8183d and c5a78ab: the Method drawer with 9 beats, one sharing-off notice, the landing headline fit
  and loading. A fresh RS3b takes the Card, End and landing re-shoot on the aura base after U2 (handoff in the
  scratchpad). Typecheck exit 0. The full suite is red: 53 failures, all in `tests/lib` fixture suites that wait for
  D2's re-bake.
- RS1 stopped at aa48c0a: Intro, Totals and Trades (word hero, slab from data, a pausable Trades step clock). It
  re-shoots on the aura base after U2 (handoff in the scratchpad). Mid-flight the full suite shows 97 failures in
  stage, design/fields, beats and report fixtures, which U2 and D2 are editing right now. The gate waits for both.
- K0 done (`58eea14` last): the kernel, the flood, cut and fade runners, StoryShell integration, the pause handle
  (`data-paused` on stage-root) and the drawer props. 25 stage tests are palette-stale after D-059; U2 now owns
  rewriting them. Open for a shell-polish lane after U2: art full-bleed behind the chrome, the duplicate Replay at 1280,
  and one 50 to 67 ms frame at flood start under 4x CPU. Handoff in the scratchpad.
- Open in the full suite, all owned by lanes:
  - fixtures-wave-c fails until the bake lands.
  - demo-fixtures fails "no rank" (3 tests).
  - rerender-punchlines fails 1 test.
- Codex login still fails; the watcher re-checks every ~3 minutes. The option lanes are re-based by D-059 (O1 thermal
  aura, O2 print and photo plates, O3 foil objects) and resume when the login works.
- V1's thin one-swap deck has 9 screens (D-053 floor). It is not padded; it is listed in WAITING-ON-CUBE.

**Dec 4, ~17:35 UTC: phase 1 contracts landed; first screen lanes (RS1, RS3) and D2 started. Local only, 30 ahead of origin.**
- Landed on main:
  - U1 `dfd545f` and `44721dd`: palette with no green, F6 sky, type scale, margin; the stage test follows the mint alias.
  - A1 `22d0c15`, `db17070`, `b947826` and `4079976`: manifest, ArtLayer, placeholders, kit raster shim, import stub, `art.md`.
  - K0 `c233395`: kernel types, plan, machine, flip, handoff.
  - D1 `68d1515` and `7409d62`: Wave C extras assembly.
  - V1 `39cf364`: 23 slide keys, view types, copy, screen registry.
- Orchestrator gate at `39cf364`, from `/Users/cube/casa/solana-wrapped`, main:
  - tsc exit 2. The only errors are in `tests/lib/motion/transitions/flip.test.ts` (possibly-null); K0 is fixing them first.
  - vitest exit 1: 3,553 of 3,560 passed in 182 files. All 7 failures are screen tests that still query the old SVG kit
    markup: intro-v3 4, trades-v3 1, what-if-v3 1, landing-v3 1. A1 fixes what-if-v3; RS1 and RS3 own the other three.
- D-057: SOLYEAR is SOL's daily price from Jan 1 to the end of the wallet's window, labeled as SOL's, not the wallet's.
- Running:
  - V1, deck shape and field order. Also told: the hook teases without the 12x, and resolve the sun-next-to-sun case.
  - V2, beat builders.
  - K0, flood, cut and fade runners and shell integration.
  - A1, manifest typed on SlideKey; art for fees, longhold, persona.
  - RS1, Intro, Totals, Trades.
  - RS3, Card, End, Method, landing.
  - D2, fetch wiring with no network, then stops for the orchestrator's go before the bake (≤300 calls).
- Sign-off slice for cube: RS1's Intro and Totals plus RS3's Card, shot at 375x812 in placeholder art, come first.
- Next to start: N1 to N3 once V2 lands, T1 once K0's flood lands.
- Art options:
  - O1, O2 and O3 fixed every review note (O1 iter-3b, O2 iter-4, O3 iter-2), with no Chrome left running.
  - All three still wait on `codex login` (401 since 16:52).

**Dec 4, ~17:20 UTC: Wave C phase 0 done, phase 1 running (six lanes). Visual first (D-056). All local, nothing pushed.**
- cube, ~17:02: "the visual layer is the first thing too" (D-056). Order: generated art and the pick, every screen
  reskinned with transitions, share images in the same art, narrative beats last and never blocking.
- Eng review of `docs/plans/wave-c.md` committed (`81c0700`). Its open questions are in WAITING-ON-CUBE › Wave C.
- Phase 0 baseline at `211d7ef` (Wave B shared test edits committed). From `/Users/cube/casa/solana-wrapped`, main:
  tsc exit 0; vitest exit 0, 1,848 of 1,848 tests in 169 files; eslint exit 0 (0 errors, 1 warning). A per-test name
  list was saved for the gate's name diff. The dev server on :3100 was restarted (fresh CSS).
- Phase 1 lanes (background, one shared checkout, explicit-path commits, no push):
  - A1: art pipeline before the pick: manifest keyed by slide and role, `ArtLayer`, preloader, kit raster shim,
    procedural placeholders, import script stub.
  - U1: one palette with no green field, one type scale, one margin, one chrome position. F6 stays provisional (sky
    `#6EC6F5` from O1) until the pick.
  - K0: the transition kernel (flood first, then cut, fade and pause) plus shell fixes. Dec 6 checkpoint: flood green.
  - D1: new report fields. First landing is `68d1515` (schema fields, `AssembleInput` hooks, synthetic
    `extras-rich` fixture with heavy, degen, graveyard-heavy, holder and thin). Relayed to V1 and V2; assembly next.
  - V1: deck shape, field order, view model and slide keys.
  - V2: visual beat builders (NARR and WHEN wait for phase 5).
- Art options: O1 iteration 3 reviewed by the orchestrator, with all 13 requested fixes in. Leftovers fold into phase 2:
  the what-if label overlap and the low-contrast slide counter on screens 13 and 14. The hook, what-if and persona
  screens all spend the same 12x; that is a deck-story issue for V1/S2, not art. All three option lanes wait on
  `codex login` (still 401; the watcher started 16:52 and re-checks every ~3 min). No option lane left Chrome running.

**Dec 4, ~17:05 UTC: cube says the share poster is still flat vector art and low quality; asks to study a GitHub year-in-review and to research Solana's year (D-055).**
- Share poster, OG card and landing OG move to the picked option's generated raster art (Satori embeds the image). The
  three art-option lanes now also build a 1080x1350 poster frame and room for a "your narratives" screen.
- Research lanes running, each writing one doc:
  - R1 `docs/research/solana-2026-narratives.md`: Solana's 2026 narratives, launches and events, dated and sourced, plus
    a shortlist of year beats.
  - R2 `docs/research/narratives-from-coingecko.md`: the per-wallet join through CoinGecko categories (from the `info`
    call we already make), category performance, launch timing; at most 15 calls, logged.
  - R3 `docs/research/year-in-review-references.md`: git-wrapped and 3 to 5 other year-in-review products; devices worth
    adapting, no copying.
- B9 (backdrop) committed as `42eff2b`: procedural grain forms (Codex was down), tsc 0 on its checkout, 187 stage and
  design tests pass. Local main is 11 ahead of origin. The Wave C planner was told about D-055.
- R2 done (`docs/research/narratives-from-coingecko.md`, 9 of 15 calls). Orchestrator re-counted the scout cache:
  72 raw `info` bodies, 54 carry categories, 51 of those are just "Pump Fun"; narrative-grade tags are rare (Urban
  Dictionary 5, Animal 4, Meme 2, Ai Agents 1). So "narratives you rode" will skip for many pump.fun wallets; the dated
  timeline (R1) is likely the stronger hook. `getTokenInfo` drops `categories` today (`lib/clients/coingecko.ts`).
  No category history exists on CoinGecko; only today's labels and baskets. Per D-056 this waits behind the visual work.
- R1 done (`docs/research/solana-2026-narratives.md`): web sources only, every fact marked page-read (P), snippet (S)
  or single-source; no mint confirmed (the few listed are from memory, marked `unverified`). Top beats: January
  memecoin fever (Jan 1-14), bottom buyer (Jun 5-8), SOL's worst day (Feb 6), in before the peak, Alpenglow day.
  Before any beat ships: confirm each date against CoinGecko SOL data and each mint through the `info` call. The
  CoinGecko MCP `execute` tool fails here (no Deno); probes via `scripts/probe-coingecko.sh` still work.
- R3 done (`docs/research/year-in-review-references.md`): git-wrapped flow is loader with jokey status lines, a huge
  year, kicker plus one sentence plus count-up per saturated screen, a bento share card with colourway swatches and
  Share / Save / Replay / compare / "Make yours". Ten ranked devices; the market-year timeline is the one no wallet
  recap does. Plan section 5.2 adopts colourways for the share card.
- `docs/plans/wave-c.md` drafted (16 lanes, visual first per D-056, narratives late in N4); restyle lanes renamed
  RS1 to RS3. Eng review running in a subagent.
- O3 (soft 3D objects) finished phase 1 with placeholders: 18 frames incl. share poster and narratives; orchestrator
  reviewed the sheet and sent five fixes. O1 and O2 still in phase 1.
- Codex still answers 401; the watcher re-checks every ~3 min. `codex login` stays the top item in WAITING-ON-CUBE.

**Dec 4, ~16:57 UTC: Wave B lanes landed locally (B1–B8, K1, 9 commits ahead, not pushed); planning docs S1, S2, S3 done; three art-option lanes running; Codex image generation blocked on cube's `codex login`.**
- cube inputs today after 16:30: no green and a unified look (D-052); 10+ screens, story arc, transitions, data per
  wallet type (D-053); no SVG art, everything generated with Codex, review loops, several full options (D-054).
- Local only (not pushed): `c113e60` B2, `e88ed42` B1, `4213af4` B8, `a427d41` K1, `1636582` B5, `4fb0825` B4,
  `a2933c4` B7, `7456f35` B6, `7c85d76` B3. B9 (backdrop textures) still running. Shared test edits sit uncommitted
  for the orchestrator's gate. Known reds to fix at the gate: tsc TS1501 in B9's `backdrop-texture.test.tsx` (B9 told),
  `report-runner` card-model test, timeouts under load in deck and Satori tests.
- Planning, all in `docs/`: `research/story-data-audit.md` (S1: 38 zero-cost beats, 7 CoinGecko beats, 5 of 15 calls
  spent), `design/story-arc.md` (S2: a 14-slot master deck, 10 to 15 screens per wallet type),
  `design/transitions.md` (S3: 12 transition types, one WAAPI handle, ~11 lane-days estimated).
- Art options (D-054): O1 riso grain, O2 cut-paper collage, O3 soft 3D objects, each a full 13-screen deck in the
  scratchpad with live text and real numbers. Phase 1 (layout, placeholders, transitions) runs now; generation starts
  when `codex login` is redone (a watcher checks every ~3 min). Then a comparison page goes to cube for the pick.
- Next: the pick, then `docs/plans/wave-c.md` (arc + transitions + data + chosen art), one plan review, Wave C lanes,
  then the gate and push of Wave B + C together.

**Dec 4, ~16:15 UTC: Wave A live at `dc79555`; Wave B (eight screen lanes plus B9, the backdrop) launched.**
- Gates at `dc79555` (archive of the sha, branch main):
  - tsc 0;
  - vitest 0, with 158 files, 1,692 passed and 2 expected failures (was 148 files and 1,496);
  - eslint 0, after one fix to the beat clock (`dc79555`);
  - no test file lost cases (static per-file count against `727856f`).
- Production:
  - Vercel Ready;
  - `check-prod-honesty.sh` 17 PASS;
  - `smoke:prod` 10/10.
- Orchestrator screenshots at 375x812 and 1280x800:
  - the fields, segment bar, footer band with logo, share pill and kit render as specified;
  - the screens inside are still the old layouts (Wave B replaces them).
- Candle flood confirmed by a DOM probe: 14 candles in the next field rise from below, cover by about 300 ms, and are
  gone by 420 ms.
- Decisions: D-050, D-051 (moving grainy backdrop from gpt-image forms, cube input 16:10 UTC).
- Brief: `docs/plans/wave-b.md`.
- The shared `next dev` on 3100 runs detached (PID in the scratchpad); it is killed after the wave.
- Open for Wave C:
  - the client JS delta against the 8 KB budget is not measured yet;
  - footer band edge on night;
  - the More cue during exit;
  - dark Prev/Next on night at 1280.

**Dec 4, ~16:30 UTC: Wave A running, local only.**
- The field palette contract is `lib/design/fields.ts` (`c707d43`). Every lane builds against it.
- Four lanes run in parallel in the main checkout:
  - A1 tokens and fonts;
  - A2 kit shapes;
  - A3 stage, flood and chrome;
  - A4 copy, heroes and archetype.
- A shared `next dev` runs on port 3100 for their screenshots. It stops after the wave.
- Gate and push come after all four report.

**Dec 4, ~16:00 UTC: research done, direction written, Wave A next (D-047 to D-049).**
- The three research docs are committed (`488bb2c`).
- `docs/design/wrapped-direction.md` is the new look and screen spec. It replaces style.md's look, and lifts
  motion.md constraint 5.
- **Look and motion:**
  - one saturated field per screen;
  - Anton heroes sized by character count;
  - our own motifs: the candle flood, the comet tail, the receipt, tombstones and the trading card;
  - grain.
- **Chrome:** close, hold to pause, a footer band with the attribution, and a share pill.
- **Card:** an archetype title from fixed rules over real fields.
- **Order of work:**
  - **Wave A, foundation:**
    - A1 tokens and fonts;
    - A2 kit shapes;
    - A3 stage, flood and chrome;
    - A4 copy, view-model and archetype.
  - **Wave B:** eight screen lanes.
  - **Wave C:** the screenshot loop, then cube's sign-off.
- Production stays on `deb8651` until Wave B is gated and live.

**Dec 4, 14:20 UTC: cube's answer to the D-041 sign-off is "not yet" (D-046).** cube says the build does not look like
the reference at all: the v2 lanes copied its motion onto the flat style.md look. Three visual research lanes run in
parallel, each writing one doc and one contact sheet, no code:
- `wv1-art` → `docs/research/wrapped-visual-1-art-direction.md` (color, type, shape, texture, an original system).
- `wv2-motion` → `docs/research/wrapped-visual-2-motion.md` (layered motion, transitions, web recipes and cost).
- `wv3-ux` → `docs/research/wrapped-visual-3-ux-creative.md` (screen anatomy, story craft, a concept per screen).
Then: the orchestrator's synthesis into a direction doc that replaces style.md's look, the build lanes, the screenshot
loop, and cube's sign-off. Production stays on `deb8651` until then. The video still waits.

**Before Dec 4:**
**Live at `df38b48` (Dec 3, ~16:25 UTC).** Lanes 31, 32 and 33 are on production.
- **Lane 31, audit fixes:**
  - Money on What if is shown at one precision (`$9,672`).
  - The hero ▲ stays attached.
  - "Try another wallet" focuses the address field.
  - A house-style not-found page, and the share image says "trades" with the card slide's figure.
- **Lane 32:** the v2 motion spec, `docs/design/motion.md`.
- **Lane 33:** `motion@14.14.0` and the g-1 count hook. Not mounted yet.

**Gates and production checks:**
- **Gates** (export of `df38b48`, frozen offline install): tsc exit 0; vitest exit 0, 124 files, 1272 passed, 2 expected
  failures; eslint exit 0, 1 warning.
- **RED for lane 31:** 19 assertion failures against the `69c2e8d` sources, plus the not-found test, which cannot
  import a page that did not exist yet.
- **RED for lane 33:** the hold set to 0 fails its 2 tests.
- **Production:** Vercel success; honesty 17 PASS; `smoke:prod` 10/10; `/xyz-nope` returns 404 with the new page.
- **Secret scan:** clean. The build scope was skipped.
**Direction (D-038 to D-042, Dec 3):** cube wants an immersive animated story that mimics the reference's motion
closely. The video waits for cube's visual sign-off on the v2 build (D-041). D-042 keeps the missed sale on the card,
keeps share and not-found CSS-only, and applies the spec's section 13 defaults until cube flips one.
**Lane 34 live at `1611523` (Dec 3, ~16:50 UTC):** `scripts/frame-check/` records frames over CDP and reports when
motion starts and ends per region. Export gates: tsc 0; vitest 0, 125 files, 1290 passed; eslint 0, 1 warning.
Production: Vercel success, honesty 17 PASS, smoke 10/10. Its proof run on today's deck: the count ends ~645 ms after
the tap with no hold, the v1 count that V2 replaces with the 240 ms hold and 1,760 ms landing.
**V1 phase A pushed at `7261bf8` (Dec 3, ~17:05 UTC):** the frozen interface (Stage, Band, settle hooks, `beats.ts`,
`data-m` and the settled rule, the EndRow extraction). Nothing visible changes yet. Export gates: tsc 0; vitest 0, 130
files, 1324 passed; eslint 0, 1 warning. Orchestrator RED: the settled selector and the default `active` mutated, and
2 tests fail on assertions.
**V6 live at `a43cb47` (Dec 3, ~17:20 UTC):**
- One sentence on the graveyard screen; the rest moved to Method.
- Window strings name the real end date ("January 1 to November 13") instead of "today".
- `INTRO_TITLE` for V2.
- One money precision (D-043).
- The stale `$9.7K` doc lines are fixed.

Export gates: tsc 0; vitest 0, 131 files, 1344 passed, no file lost tests; eslint 0, 1 warning. Orchestrator RED: V6's
tests on the `7261bf8` sources, 17 assertion failures. `demo:rerender` on the export leaves all three fixtures unchanged.
Production: Vercel success, honesty 17 PASS, smoke 10/10. Known regression routed to V2: the best trade on Trades
dropped one size step under the new format. `LOADING_LINES` keeps "Comparing you…", which `states.tsx` hides below 100
sample wallets (D-036), so it never shows today.
**v2 build, local only (Dec 3, ~17:30 UTC; `docs/plans/v2-lanes.md`).** A network outage stopped all five lanes at
once; each was resumed from its in-flight files.
- **V1 phase B, done:** `738d6b8` (stage, wipe, interrupts, drawer motion toggle), `bc27c79` (card model to the
  Deck), `07ec7e3` (loading lines mapped by wording, compare-line test split, More cue background).
  - Export gates on `07ec7e3`: tsc 0; vitest 0, 140 files, 1423 passed, 2 expected failures; eslint 0.
  - Orchestrator RED: `bc27c79`'s `ReportRunner.tsx` against `07ec7e3`'s tests fails the compare-stage test.
  - Per-file test counts: `deck` 7 and 7, `deck-shell-fix` 7 and 7, `report-runner` 12 to 15.
  - `deck.test` now runs in motion-off mode, because a key press settles first; `shell-v2` covers settle-first.
- **V4, done:** `227a888` (card turn, share reveal, share-page turn), `f20aef1` (face fits above the fold: chrome
  310 px measured in the browser, extra face rows hidden under 720 px tall, frame-check scenario `card-turn.json`),
  `eb91a6b` (the end row follows the screen settle state; the privacy line moves to the Method notes). Orchestrator RED:
  `f20aef1`'s `view-model.ts` against `eb91a6b`'s tests fails the drawer-disclosure test.
- **V5, done:** `21d5de2` (landing, loading, error, not-found) and `26b3f27` (landing fits the stage, attribution in the
  footer zone). Checked by the orchestrator on screenshots at 375 and 1280.
- **V3, done:** `c69c453` (Graveyard rows and focus cycle, What if halves, Percentile bars and ripple). Beats within
  +16 to +42 ms on an in-page clock. Orchestrator RED by mutation: `signal > 0` in `Halves.tsx` fails "a settle tap
  from an earlier slide"; waiting for `active` fails "the clock still runs from mount".
- **V2, done:** `a65408d` (hero count, staged Intro, Totals and Trades, source line first in the Method drawer). The
  Trades size is restored. Orchestrator RED: the old drawer fails `drawer-source`, the old TradesSlide fails 2 tests,
  and the old TotalsSlide fails 3.
- **V3 follow-up:** `d6846db` adds the missing guards: a settle tap carried over from an earlier screen must not skip the
  focus cycle or the ripple. RED was proven for each. The test counts went from 10 to 11 and from 15 to 16.
- **Live on `d6846db` (Dec 3, 17:20 UTC).** The HEAD break is gone.
  - Export gates: tsc 0; vitest 0, with 144 files, 1,463 passed and 2 expected failures; eslint 0.
  - Production: Vercel success, honesty 17 PASS, smoke 10/10. `demo:rerender` leaves all three fixtures unchanged.
  - Lesson: a lane's working-tree gates hide breaks across lanes. Gates now run only on a HEAD export.
- **V7b, done:** `50384a6`, `docs/design/v2-exit.md`. No blockers; 2 major (M1 card Share cut at 667, M2 hero cut at
  667) and 9 minor findings. Fit rules decided in D-044, taste calls parked in WAITING-ON-CUBE.
- **Fix wave, done and live on `140cde9` (Dec 3, 18:06 UTC).** Each lane proved RED; the orchestrator read the PNGs.
  - **F1:** `16af247`, `7d1886f`, `2095faf`. The Intro hook stays headline size, and the call to action is its own body
    line. mihao fits 812 (108 px spare) and 1280 (32 px spare); at 667 it scrolls with the cue (D-044).
  - **F2:** `0ad3d13`. The card fits 667 (17 px spare) and 1280 (15 px spare) with no cue, and Share is whole. The header
    is two lines, so the period never breaks.
  - **F3:** `8f0d4f5`. The leaving layer of a wipe keeps its own theme. This removes the stray black Share on replay.
  - **F5:** `140cde9`. The k28 What if line reads "Your timing was clean.", the Trades drawer lists the CoinGecko OHLCV
    and SOL/USD sources, and the loading gutter is 24 px.
  - **Export gates on `140cde9`:** tsc 0; vitest 0, with 146 files, 1,476 passed and 2 expected failures (+13, matching
    the new tests); eslint 0.
  - **Production:** Vercel success, honesty 17 PASS, smoke 10/10. `demo:rerender` leaves all three fixtures unchanged.
- **F6:** `2a7f9a3`. "Your timing was clean." only fires with at least one priced sale. Before this, a wallet whose
  every sale was unpriced got the line with no evidence. Orchestrator RED: 2 failures on the old `view-model.ts`. Export
  gates on `2a7f9a3`: tsc 0; vitest 0, with 146 files, 1,479 passed and 2 expected failures; eslint 0. Fixtures unchanged.
- **V7a:** `93d82a9` (local). It wrote `docs/design/v2-exit-timing.md`.
  - 52 beat checks at 375x812: 15 PASS, 37 FAIL. 36 FAILs have one cause: CSS-staged entrances (`data-m`) start when
    a screen mounts, which is when the wipe starts, so they run about 400 ms early. Counts, the card turn and the end
    row are on time. All 13 wipes pass.
  - The last FAIL: the Intro "Tap to continue" hint was specified but never rendered.
- **V7c:** `1a652c3` (local), re-shot on `140cde9`. Verdict "not clean".
  - Closed: M1 and m1, m3, m4, m5, m7, m8.
  - Open: M2. At 375x667 the More cue cuts a sentence on the Intro, Graveyard and What if.
  - New: What if states the missed sale three times, and the card says "5 dead tokens" but names only two.
  - The orchestrator opened `normal-v667-mihao-s1`, `-s5` and `y-v812-k28-card-end` and confirmed all three.
  - Graveyard and What if scrolling at 667 stays allowed (D-044). So does the Intro: see `727856f` below.
- **Network outage, about 18:30 to 22:00 UTC:** both lanes died mid-run. V7c was resumed and finished. Nothing was
  lost. Production stayed on `5b42fa1`.
- **Fix wave F7 to F9 (D-045), live at `deb8651`:**
  - **F7 `47c5795`:** staged entrances start at T0 (wipe end), not at mount. The incoming body is `data-run="false"`
    during the wipe, and its `data-m` elements are paused, which also holds their delay clock. The header label is
    exempt. Lane timing re-run at 375x812: every row starts +6 to +17 ms from `beats.ts`, against about -405 before.
    At 1280 rows start +8 to +34. Wipes 425 to 481 ms. Reduced motion is settled on the first frame. Orchestrator RED:
    3 of 20 fail on the pre-F7 sources. Not checked: Safari and Firefox on the `:not(header > …)` selector.
  - **F8 `bd6eabd` + `8429ea4`:** the Intro hint appears at T0 + 3,000 ms on the first visit only. Touch reads "Tap
    to continue", mouse reads "Click or press → to continue". It hides when the body overflows. The orchestrator
    opened the lane's PNGs at 812 and 1280: no More cue, hint below the call to action. Lane timing: 3,021 to 3,120 ms
    from mount. It does not hold the ±80 ms strictly, because there is no exact T0 probe.
  - **`727856f` (orchestrator):** reverts F8's step of the Intro hook to body size at 667. D-044 and cube's D-042 rule
    ("scrolls rather than shrinking") rule it out. The 667 PNG showed the exact case D-044 rejected: a 17 px hook
    over about 200 px of empty space. At 667 the Intro scrolls with the More cue, and the hint stays hidden there.
  - **F9 `adb3c81`:** What if drops the punchline that repeats the hero sale (punchlines.md rule 13). The card's
    dead-token line ends in " +N" when it names fewer than the count. Orchestrator RED: the What if test fails on its
    assertion; the card tests fail on the missing `cardTokensText`. The fixture diff removes only mihao's `cf-big`.
    Neither the honesty script nor the smoke scripts read the changed text.
  - **Export gates on `727856f`:** tsc 0; vitest 0, with 148 files, 1,496 passed and 2 expected failures; eslint 0.
    `demo:rerender` leaves all three fixtures unchanged. Details in `docs/research/gates-log.md`.

  - **Production, `deb8651`:** Vercel success; honesty 17 PASS; smoke 10/10. The production CSS carries the pause
    rule unchanged. The k28 share image reads "5 DEAD TOKENS: TARD, PLAGUENUT +3". The orchestrator shot the mihao
    Intro with phone emulation:
    - 375x667: hook at 40 px, the More cue, the hint hidden (69 px of overflow);
    - 375x812: "Tap to continue", no overflow;
    - 1280x800: "Click or press → to continue", no overflow.
  - Not checked: Safari and Firefox on the pause rule's selector; a real phone.

**Next:**
1. ~~cube's visual sign-off (D-041) of `deb8651`~~: answered "not yet" on Dec 4 (D-046). See the top of this section.
2. Only after a sign-off is the video re-shot.
**Done:** lane 29 `full-pass` (`9394a37`, ten ranked findings); lane 11 `video-record` (`c6b791a`: 144 s 1080p
captions-only cut of `51f0d91`, every number checked against `/api/report`, ffprobe re-run by the orchestrator; a
fallback until the v2 re-shoot).
**Done, local only:** lane 27 `fk42-recheck` (`81f574c`; 8 CoinGecko and 15 Helius calls; orchestrator re-read the raw
engine output and recounted 21 swaps over 5 days). Open product question it raised: two missed rows for one token sold
twice on one day (merge or not), for the v2 spec.
**Done, local only:** lane 26 `finish-map-closeout` (`7df037e`, Dec 3): with both daily budgets at 0 and dummy keys, the
three baked wallets still return full reports and render; any other valid address gets 429 `BUDGET_EXHAUSTED` and the
limit page with "Try an example wallet"; a preload that blocks CoinGecko and Helius hosts logged zero calls. Orchestrator
re-checked the code paths (`readCount` keeps 0, `used >= limit`, `job.ts` breaker at start and per step), the empty
code diff `b5b5f72..HEAD`, and viewed the 375 screenshot. Finish-map ticks refreshed; the README "new from Dec 1" line
exists (`README.md:196`, fixed in `e0aee0a`).
**Next:** check the recorded file and its numbers, then the reruns on the commit that will be submitted (lane 12
`final-scan`, honesty, smoke, full gates). Fk42 re-check after Dec 3 UTC.
**Before it, `83ec36b`:** the fix wave. Lanes 22 `percentile-dust-rule` (59 wallets left, rank hidden; the top-up that
brings it back waits on cube), 23 `freeze-copy` with its fold follow-up, 24 `landing-cta`, 25 `docs-claims`.

## Before `97d75f3`
**Live at `7d2fc15` (Dec 2, ~04:16 UTC).** Pushed after the orchestrator ran the gates on an export of HEAD: tsc exit
0; vitest exit 0, 113 files, 1147 tests (1145 passed, 2 expected failures, both in `tests/lib/design/contrast.test.ts`),
0 skipped; eslint exit 0. Vercel status for `7d2fc15` is success. `scripts/check-prod-honesty.sh` exits 0 (14 PASS);
`pnpm smoke:prod` 10/10. The FKey demo job on production serves the new SOL punchline and no "if only I had waited" line.
Live since `1cec598`:
- lane 16 `deck-copy-polish` (`7d2fc15`): the three SOL rows add up as printed (compact when the compact strings sum,
  whole dollars otherwise: mihao now +$5,245 / -$3,714 / +$8,959); the what-if source is one sentence ("Token and
  SOL/USD daily prices from CoinGecko."); rule 12 drops `cf-none` when the SOL comparison on the same slide is negative
  (FKey); every size on the style.md scale and the alias block deleted; `Notice` is a hairline meta line; the
  sharing-off notice no longer promises a download. Re-rendered with `pnpm demo:rerender`, zero calls.
- lane 18 `why-both-per-stage` (`081a0b8`, `9c4d037`, record `f04473b`): per-stage, per-endpoint call counts in the
  diagnostics; measured on two cold reports, a multi-mint history endpoint removes 34 of 49 CoinGecko calls (69.4%),
  replacing the 47% to 91% estimate. Source: `docs/research/measurements/2026-12-02-run-l18-by-stage.jsonl`.
- lane 17 `ux-flows-leftovers` (`e8e1b89`): ux-flows matches the code.
Open from lane 16: the style.md "five default-shadcn things" pass was not run on its new screenshots; it goes to lane 19
`style-exit-gate` together with the inverted-slide logo plate (style.md says paper plate on ink slides; the build puts the
white-wordmark lockup bare on ink and on an ink plate on paper).
Fk42 engine re-check stays optional (after Dec 3 UTC).

Handoff (D-028). Wave 6 ran fifteen lanes from 01:30 to 02:10 UTC on Dec 2 and landed: per-buy SOL and dodged
counterfactuals with re-baked fixtures (`e25bbc1`), the 7-slide deck model as wip (`d3f749a`), motion module
(`d56f498`), wallet flow (`3eab028`), placeholder-percentile guard on baked reports (`731b76e`), smoke:prod 10/10
(`78286d4`), share card and page on tokens as wip (`a5c4c40`), landing as wip (`030f24c`), a11y as wip (`12763d6`),
coverage evidence (`4cf838e`), wallet scout as wip (`7384d66`), README rewrite as wip (`3c1ca54`), cost model
(`52594bd`), submission draft (`da5b013`). `pnpm typecheck` is red in one file (`tests/lib/slides/view-model.test.ts`,
17 errors); the full suite had no complete run tonight. Production alias **https://solana-wrapped-rosy.vercel.app**;
the push at handoff (after `d7a35e2`) deploys all of the above; until the Vercel build is Ready, production
still serves the placeholder percentile unhidden and the `DemoWaLLet…` link (state-review finding 1). Lane 2
`prod-honesty` in `docs/plans/next-lanes.md` confirms the fix on the live JSON. Judge review (`70a74f4`): 24/50 and 22/50 if frozen on Dec 2; gap 1
(placeholder percentile shown live) and gap 2 (synthetic demo) are fixed in code, to be confirmed on production.
The new session starts from `.claude/handoffs/2026-12-02-orchestrator-handoff.md`, `docs/research/state-review.md`
and `docs/plans/next-lanes.md`.

## Next (from the finish map, in order)
Done and dropped from this list: `live-smoke` (why-both live figures `c91c77e`, two baked reports `7c25d6a`, D-021 and
D-019 `afd7a41`, `92e5a8a`); `style-tokens` and the per-screen builders (`e6e292e`, landing `0644d88`, states `9afe568`,
deck `ea13af6`, share page `f2e74fe`); `security-fixes` (`a78ae05`) and the redeploy (production live at `1cec598`,
`scripts/check-prod-honesty.sh` 14 PASS); the sampler artifact (real 300-wallet sample swapped in `a75481d`).
- [x] `DAILY_HELIUS_CALL_BUDGET` is set on Vercel Production (the name shows in `vercel env ls production`, value not
      read; checked Dec 2). `BASE_URL=https://solana-wrapped-rosy.vercel.app pnpm smoke:prod` on `1cec598`: exit 0,
      10/10. cube can still change the value (`docs/WAITING-ON-CUBE.md`, Data).
Dates are latest-by dates (D-034); the waves below run as soon as their inputs exist.
- [ ] Wave A, running: lane 9 `freeze-review` (opus, advises), lane 12 `final-scan` as a pre-scan, lane 19
      `style-exit-gate`; briefs in `docs/plans/next-lanes.md`. Then fix lanes for what they find, gates, push.
- [ ] Wave B, when the wave A fixes are live: lane 8 `readme-screens`, lane 10 `video-rehearsal`
- [ ] Wave C: lane 11 `video-record`, under 3 minutes; voiceover and upload are cube's
- [ ] Wave A, running: lane 20 `judge-first-run` (clean clone following the README; checks every open finish-map box).
      The orchestrator ticks boxes with the commit after its own check
- [ ] Dec 3 UTC or later: Fk42 engine re-check (optional, its 11-26 sells need to be 7 days old, D-030)
- [ ] Only if cube starts AWS or says "run it local overnight": the 1,000-wallet sampler (D-025); the 300-wallet sample
      is live meanwhile. cNFT stays out unless cube says "build it" (D-026)
- [ ] On the commit that gets submitted: `final-scan` again, honesty, `smoke:prod`, full gates, `pnpm demo:rerender` if
      copy or rounding changed; then cube submits on Earn (`docs/plans/submission.md`), latest Dec 14
- [ ] gstack upgrade available (1.99.0.0 to 1.106.1.0); run `/gstack-upgrade` in an interactive session

## Waiting on cube
Everything only cube can do lives in **`docs/WAITING-ON-CUBE.md`**, grouped by the piece it unblocks with a "ready
when" note per group (VISION 2026-12-02 01:20 UTC). Nothing is listed here twice.

## Done
- 2026-12-01 · `CONTEXT.md` handoff; `CLAUDE.md`, `docs/VISION.md`, `docs/DECISIONS.md`, `docs/STATUS.md`
- 2026-12-01 · Repo scaffold; CoinGecko AI tooling verified; Helius research; CoinGecko probes 1 and 2;
  Helius probe; fixtures; specs; slide copy; punchlines; design spec; hosting limits
- 2026-12-01 · Next.js 16 scaffold (`de5cdd7`); MVP plan CEO + ENG cleared (`70235b6`, `372084b`);
  why-both v2; wallet connect (`2d40355`); VISION entry for the finish map (`b94981e`)
- 2026-12-01 · Wave 2 verified and committed: job pipeline `24a78f4`, Helius stages `e04d2ad`,
  graveyard/totals/percentile `43da529`, slides `fd140b8`, pricing `be43ebc` (450 tests).
- 2026-12-01 · Finish map (626 lines) and demo video plan (`docs/demo/`, 4 files, 2:30 script; superseded by `docs/plans/demo-video.md`, removed in `d7ec11a`); D-014
  (`571584b`).
- 2026-12-01 · Wave 3 verified and committed: attribution D-015 + official logo `678b9db`, server wiring
  `37b6f88`, OG/Twitter image `0ea261e`, UI wiring, docs sync and README draft. Whole repo after wave 3:
  typecheck 0, test 66 files / 586 tests, lint 0, `pnpm build` exit 0
  (`/Users/cube/casa/solana-wrapped`, `main`). Secret grep: no key-shaped strings.
- 2026-12-01 · `/code-review` (high) on `571584b..2ac0a78`: 7 findings (swallowed pricing errors, 30 s lease
  under a 40 s step, client/server progress keys, unguarded font load on the OG route, unvalidated cached report
  re-written on every GET, nested ternaries, per-step credits). Fixed in `2ac0a78`, `9a29501`, `0652efa`;
  D-016. Final tree: typecheck 0, test 70 files / 605 tests, lint 0, `pnpm build` exit 0, both card routes
  trace the 8 font and logo files (`/Users/cube/casa/solana-wrapped`, `main`). Test delta 586 → 605 reconciled
  per file (+3 site-url, +1 progress keys, +11 wiring fixes, +4 card); no suite lost tests.
- 2026-12-01 · `/verify` could not run before the remote existed; gates ran by hand through `87f126b`.
- 2026-12-01 · GitHub repo created and `main` pushed (`87f126b`): https://github.com/frosimanuel/solana-wrapped,
  public, personal account, six topics, no workflows. Full-history secret scan before the push: only
  `.env.example` among sensitive file names, 38 key-shaped hits all synthetic or variable references, `.mcp.json`
  and the MCP wrapper hold no key. Verified by the orchestrator with `git remote -v`, `git status -sb`
  (`## main...origin/main`) and `gh repo view` (D-017). `/verify` is unblocked.

## Agents log
| Date | Agent | Task | Output |
|---|---|---|---|
| 2026-12-01 | general-purpose ×5 | Wave 2 lanes | 5 commits, 5 reports, 450 tests total |
| 2026-12-01 | fast-worker `port-helius-tests` | Port old client tests to the new API | 7 → 7 tests, green |
| 2026-12-01 | general-purpose `finish-map` | Master plan | `docs/plans/2026-12-02-finish-map.md`, 11 contradictions listed |
| 2026-12-01 | general-purpose `demo-video` | Script, storyboard, recording plan, checklist | `docs/demo/`, 289 lines (removed in `d7ec11a`) |
| 2026-12-01 | general-purpose `wiring-server` | Real stages, demo reports, bake, route contract | 9 new test files, 588 tests at its end |
| 2026-12-01 | general-purpose `ui-wiring` | Poll loop, landing, share, connect chip, layout | lint 0, smoke build left to orchestrator |
| 2026-12-01 | general-purpose `og-card` | OG/Twitter image, card model, fonts, PNG review | 33 tests, 3 PNGs reviewed |
| 2026-12-01 | general-purpose `attribution-check` | Raw fetch of guide, Builder Kit, listing | `docs/research/attribution-and-submission.md` |
| 2026-12-01 | general-purpose `readme-draft` | Judge-facing README | `README.md` 233 lines, TODO markers kept |
| 2026-12-01 | general-purpose `brand-kit` | Official logo files, rules | `public/brand/`, `docs/research/coingecko-brand-kit.md` |
| 2026-12-01 | fast-worker `docs-sync` | D-014/D-015 wording in copy, design, demo docs | 5 files, 0 old literals left |
| 2026-12-01 | general-purpose `wiring-server` (resumed) | Review findings 1, 2, 5, 6, 7, RED first | `0652efa`, +11 tests |
| 2026-12-01 | general-purpose `og-card` (resumed) | Review finding 4, tracing includes | `9a29501`, +4 tests |
| 2026-12-01 | general-purpose `github-create` | History secret scan, public repo, push, topics | https://github.com/frosimanuel/solana-wrapped, 0 files changed |

### Agents log · wave 4 and 5 (Dec 2)
| Lane | Result | Commit |
|---|---|---|
| github-create | public repo, scan clean (D-017) | `6830b12` docs |
| vercel-deploy | production alias live, Upstash free, smoke:prod 8/8, env names set | `8c8cdbc` |
| followups | `WALLET_TOO_LARGE`, extras re-export, D-018 provenance + tips gate, slide table + test; found the SOL aggregate (D-021) and the dead fallback (D-019) | `90970d5` `fcccb2d` `85e9a4a` `b3a7fdc` |
| readme-verify | four markers kept with reasons, five wrong claims fixed | `28f5774` |
| why-both-v3 | 13-row need table, ranked requests, 4 `TODO(live-run)` slots, 9 doc/code contradictions listed | `3d5adb7` |
| wrapped-landscape | 10 + 10 lists, nearest competitors, X/Reddit unreachable (secondhand) | `c1f8612` |
| security-review | 2 high, 4 medium, 7 low, keys clean, conditionally safe | `c260316` |
| test-audit | 73 files / 640 tests exit 0, top 10 with exact tests | `252211c` |
| orchestrator | VISION entries, style file (D-020), D-019 to D-022 | `fc159b7` `8b496d8` |

### Agents log · wave 6 (Dec 2, 01:30 to 02:10 UTC, handoff)
- `counterfactual-engine` (sonnet): `afd7a41`, `92e5a8a`, `e25bbc1`. Open: view-model ignores `kind: "dodged"`.
- `slide-model-7` (sonnet): `d3f749a` wip. Open: `view-model.test.ts` rewrite, 6 red tests, two docs, 90-char test.
- `motion-primitives` (sonnet): `d56f498`. Open: wire the deck to `lib/motion/motion.css`, replace three pulses.
- `wallet-flow` (sonnet): `3eab028`. Open: real-phone checks (cube).
- `demo-percentile-guard` (sonnet): `731b76e`. Open: one shared hide function with `assemble.ts`.
- `smoke-fix` (sonnet): `78286d4`, production 10/10 on the demo wallet.
- `card-reskin` (sonnet): `a5c4c40` wip. Open: share-page screenshots and loop, eslint, render-card usage comment.
- `landing-page` (sonnet): `030f24c` wip. Open: `FORM_FIT` workaround until `LandingForm` adopts the parts.
- `a11y-parts` (sonnet): `12763d6` wip. Open: two token changes for D-020 (accent `#F84B00`, inverted meta `#84807A`).
- `gap-evidence` (sonnet): `4cf838e`. Next: one router-heavy wallet to measure multi-hop gaps (~12 CG, ~15 Helius calls).
- `wallet-scout` (sonnet): `7384d66` wip. No shortlist yet; resume command in `docs/research/wallet-scout.md`.
- `readme-refresh` (sonnet): `3c1ca54` wip. Open: real test counts after the full run; Helius Free endpoint check.
- `cost-model` (sonnet): `52594bd`. `submission-draft` (sonnet): `da5b013`.
- `sampler-run-300` (sonnet): `6bafae0` (ProviderHttpError). Live run stopped at 01:43:56 UTC: 217 probed, 47 kept,
  1,816 CoinGecko calls, no usable artifact (0-wallet file; wallet log truncated to 7 lines; cache of 2,326 files intact).
  `data/percentile-sample.json` unchanged. Resume command and the suspected resume bug are in the handoff file.
- `state-review` (opus): `d7a35e2`. `docs/research/state-review.md` (sections a to f), `docs/plans/next-lanes.md`
  (12 briefs, dependency table), finish-map ticks. Top findings: production stale until the push, fixtures carry the
  placeholder percentile (hidden at request time, verify live), no counterfactual `sections[]` entry in the baked
  fixtures (rows live under `extras.counterfactuals`), demo link hardcoded to FKey, gates not re-run since `252211c`.

### Agents log · wave 7 (Dec 2, from 02:05 UTC, Opus orchestrates)
- `unblock-deploy` (sonnet): `fb25992`, view-model tests on the 7-slide model, 33/33. Orchestrator check on an export
  of HEAD: tsc 0 errors. Pushed with `d66b5c9`; Vercel Ready.
- `red-tests` (sonnet): `5b5afc9`, `f6e19ad`, `d66b5c9` (tests plus `slides.md`, `slides-copy.md`). Each stale test was
  traced to its decision or copy-audit line. Orchestrator re-ran the 10 touched files on exported HEAD: 112/112.
- `docs-reconcile` (haiku): `d7ec11a`. `why-both-cost` (sonnet): `820632b`, estimate of a 47% to 91% cut per report;
  the range narrows once a live smoke records the per-stage call split.
- `wallet-scout-resume` (sonnet): `e629f93`. No shortlist: second-precision probe timestamps defeated the cache and
  spent 70 of 80 CoinGecko calls. Fixed with `dayFloor`, the `--cg-cap/--helius-cap` flags and `ranked.json`.
  `wallet-scout-2` is now running.
- `sampler-resume` (sonnet): `c77c46d`, kill-safe sampler (append-only log, atomic checkpoints every 10 kept wallets,
  SIGTERM writes the artifact, `--offline` replay gave 48 kept wallets at 0 calls). The live run is in progress; the
  artifact is `data/cache/percentile-sample.local-300.json`.
- `share-page-loop` (sonnet): `f2e74fe`, share page through 3 loop rounds. Sent back for: the screenshot payload was
  built by hand (it must come from the real builder and fixture), the ux-flows 1.6 sentence and the "See a demo" link,
  and `pages.test.tsx`.
- `prod-honesty` follow-up (sonnet): `ab8f7d0`, check 3 needs only "90 days" on the share gone page and still bans
  "nothing is stored" everywhere. Orchestrator re-ran the script on production after the `f4880ee` deploy: exit 0, 12 PASS.
- `deck-visual-pass` (sonnet): `11e8053`, `5fce765`, `f4880ee`. Motion wired, pulses removed, both lane-1 reds fixed. The
  per-slide pass and screenshots did not start; split into `deck-slides` and `deck-states`.
- `wallet-scout-2` (sonnet): `3132b53`, 2 wallets scored, none qualify (caps ran out; one wallet cost 120 CoinGecko
  calls). Followed by `scout-widen`.
- Orchestrator: gates on an export of `f4880ee` (above), pushed `d66b5c9..f4880ee`, Vercel Ready, honesty check green,
  README "Counts:" and `docs/research/gates-log.md` refreshed. Found that nothing asserted "no navigation while
  disconnected" after `de106d8` deleted `ConnectButton.wired.test.tsx`; `connect-guard` restores it.
- `connect-guard` (sonnet): `621a32f`, the test "does not navigate while disconnected" (17 tests in
  `connect-flow.test.tsx`). Orchestrator mutation check on an export: the test fails when `ConnectButton` navigates from
  an effect.
- `landing-parts` (sonnet): `0644d88`, landing on the Input, Button and Nav parts, `FORM_FIT` removed, screens at 375 and
  1280.
- `deck-states` (sonnet): `8349e27`, `9afe568`, `bea7a9e`, `5160434`. Sent back twice: 5 screenshots were the Next build
  error overlay, and the `/dev/states` gallery showed invented counts beside the real FKey address. Now the counts come
  from the FKey fixture (`coverage.transactions` 36, `coverage.tokensPriced` 6); orchestrator checked the fixture and
  viewed the reshot loading screen.
- `scout-widen` (sonnet): `6659ff5`, seller-first discovery. No wallet reaches a 3x miss within 30 days (best 44S7, 1.8x,
  $76). It proposed 1.5x/$50; held by D-029 until `missed-audit` reports. Calls: CoinGecko 352/600, Helius 187/200.
- `deck-slides` (sonnet): `ea13af6`, 7 slides through the 5-things loop, 14 screenshots. Orchestrator viewed the
  graveyard, what-if, percentile (375) and card (1280) shots. Follow-ups found: the what-if "SOL went" row spans the
  wallet's first transaction to today while "Holding SOL" counts from each buy day (FKey: SOL -39% beside +$0.28);
  rank rows read "Top 95%" for a low rank; inverted slides at 1280 are an ink column on paper, not a full ink page.
- Orchestrator: gates on an export of `06ccbfa`, pushed `f4880ee..06ccbfa`, Vercel Ready, honesty check exit 0, dev
  server on 3100 stopped, D-029 recorded.
- `small-fixes` (sonnet): `a941bbb` (share gone page 404, honesty check "share gone status"), `18eb080` (ConnectButton
  on meta and ink-2). Orchestrator confirmed the 404 with curl on dev and, after the push, on production.
- `deck-shell-fix` (sonnet): `e102e00`, `0f7e61a`. Sent back once: the dev badge covered a footer and the loading shots
  were stale; reshoot verified by path and size. Code accepted.
- `deck-copy-fix` (sonnet): `1765564`. Orchestrator viewed what-if and percentile at 375. Follow-ups queued as
  `whatif-polish`: the hero ($238 behind) does not add up from the rows shown (-$237, +$0.28), and the SOL figure is a
  second display-size element on the slide; the percentile rows wrap at 375 (moved to lane 5); a doc comment in
  `copy.ts` landed above the wrong constant (lane 5).
- `missed-audit` (sonnet): `f7fcf33`. 44 of 45 sells under the 7-day gate; one engine bug (`chooseMints` ranks by count);
  with the gate lifted the engine finds Fk42 at 14x and 16x. 0 API calls. Outcome recorded as D-030.
- Orchestrator: gates on an export of `f7fcf33` (no test file lost tests: per-file counts checked on the 5 modified
  files), pushed `06ccbfa..f7fcf33`, Vercel Ready, honesty exit 0, D-030 recorded, four lanes launched.

