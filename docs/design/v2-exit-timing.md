# V7a exit timing: story screens against beats.ts

Lane V7a. Date 2026-12-03. Measured on commit `d6846db` (clean `git archive` export, production build with Turbopack, `next start` on port 3980). Nothing in product code was changed.

## Summary

- 52 beat checks on six screens at 375x812: **15 PASS, 37 FAIL**. The 1280x800 repeat gives the same picture.
- All 13 wipes pass: 418 to 442 ms against 400 ms. No frame gap over 26 ms. None over 80 ms.
- JavaScript-driven beats are on time. These are the number counts, the focus cycle, the card turn and the end row. The intro on page load is on time too.
- 36 of the 37 FAILs have one cause. CSS-staged beats (`data-m`) start when the screen mounts, not at T0. They run about 400 to 430 ms early, during the wipe.
- The last FAIL is the intro tap hint (3,000 ms). It is in `beats.ts` but no element exists.
- Reduced motion passes: every screen is settled on first paint and no wipe runs.

## How it was measured

- Wallet: mihao (`5FZf...ftiJ`). Main run at 375x812 mobile. The deck screens were repeated once at 1280x800 (desktop, no touch).
- T0 is the wipe end (`motion.md` line 14). The outgoing slide leaves the DOM at T0. On page load, T0 is the first paint of the body.
- **In-page clock (trusted).** A probe records `performance.now()` at keydown. It then samples every animation frame (rAF) and reads computed opacity, transform and count text of each staged element. The step is 16.7 ms. Every number in the tables below is this clock, in ms from T0.
- **Frame-check (cross-check).** The six existing scenarios plus five new ones, run through `scripts/frame-check/run.mjs` on copies pointed at port 3980. It reads screencast frames. Its time zero is the keydown, so the wipe pollutes both the start and the end of each region. I subtract the measured wipe end to compare. Frame-check values land 0 to 40 ms later than the in-page clock, because a screencast frame is encoded after the paint.
- Tolerance is plus or minus 80 ms. A row passes only if the start and the end (where `beats.ts` gives a duration) are both inside it.
- A rise ends visibly about 70 ms before its 320 ms nominal end, because the easing tail is too small to see. That is why ends read about -47 on correctly timed rises.
- Every screen with beats needs two key presses in the deck. The first settles it, the second moves on. The probe presses with a pause long enough for the screen to play out first.
- Table columns. "beats.ts" is start to end in ms from T0. "Measured 375" is the same, measured. "Diff" is start diff / end diff. "1280 start" is the measured start at 1280x800 and its diff.

## Slide wipe

| Run | Wipe ends (ms, spec 400) | rAF frames | Median gap (ms) | Max gap (ms) | Result |
|---|---|---|---|---|---|
| 375 intro to totals | 423 | 28 | 16.7 | 18.9 | PASS |
| 375 totals to trades | 440 | 29 | 16.3 | 21.5 | PASS |
| 375 trades to graveyard | 442 | 29 | 16.7 | 17.9 | PASS |
| 375 graveyard to what-if | 431 | 28 | 16.3 | 19.6 | PASS |
| 375 what-if to card | 429 | 28 | 16.7 | 23.8 | PASS |
| 375 back, card to what-if | 436 | 29 | 16.7 | 23.8 | PASS |
| 375 back, what-if to trades | 440 | 29 | 16.7 | 25.1 | PASS |
| 1280 intro to totals | 434 | 27 | 17.5 | 25.8 | PASS |
| 1280 totals to trades | 435 | 28 | 16.7 | 17.4 | PASS |
| 1280 trades to graveyard | 420 | 27 | 16.8 | 22.9 | PASS |
| 1280 graveyard to what-if | 418 | 28 | 16.7 | 19.5 | PASS |
| 1280 what-if to card | 428 | 28 | 16.7 | 20.4 | PASS |

- The outgoing slide shows up 4 to 13 ms after the key and moves in the right direction. Forward: the old slide goes up to -691 px and the new one comes from +691. Back mirrors it: the old slide goes down, the new one comes from -691.
- The incoming screen of a back wipe mounts already settled (no beats replay). That is the intended behavior.
- Frame-check `back-wipe` scenario: wipe region motion 26 to 459 ms, 26 screencast intervals, median 16.7, max 17.
- No frame gap over 80 ms in any wipe.

## Beat tables

Every table below is mihao at 375x812 with the 1280x800 start in the last column.

### Screen: intro

Wipe in this run: none (page load).

| Beat | beats.ts | Measured 375 | Diff | Result | 1280 start (diff) |
|---|---|---|---|---|---|
| Header label fade | 0 to 200 | 27 to 210 | +27 / +10 | PASS | 20 (+20) |
| Header rule draw | 60 to 300 | 77 to 226 | +17 / -74 | PASS | 73 (+13) |
| Title rise | 120 to 440 | 143 to 393 | +23 / -47 | PASS | 144 (+24) |
| Row: Period | 520 to 840 | 543 to 793 | +23 / -47 | PASS | 545 (+25) |
| Row: Wallet | 770 to 1090 | 793 to 1043 | +23 / -47 | PASS | 787 (+17) |
| Teaser lead fade | 1100 to 1420 | 1126 to 1426 | +26 / +6 | PASS | 1120 (+20) |
| Dead-clause accent | 1500 to 1780 | 1511 to 1778 (wallet 2), 1521 to 1790 (wallet 3) | +11 / -2 and +21 / +10 | PASS (mihao has no dead clause, so two other baked wallets were used) | not run |
| Tap hint fade | 3000 | no element exists | n/a | FAIL (not built) | n/a |

### Screen: totals

Wipe in this run: ends 423 ms, rAF max gap 18.9 ms over 28 frames ; 1280: ends 434 ms, max gap 25.8 ms.

| Beat | beats.ts | Measured 375 | Diff | Result | 1280 start (diff) |
|---|---|---|---|---|---|
| Count (first change to final) | 240 to 1760 | 250 to 1767 | +10 / +7 | PASS | 245 (+5) |
| Header label fade | 0 to 200 | -400 to -216 | -400 / -416 | FAIL | -400 (-400) |
| Header rule draw | 60 to 300 | -350 to -200 | -410 / -500 | FAIL | -370 (-430) |
| Hero caption fade | 2140 to 2540 | 1733 to 2117 | -407 / -423 | FAIL | 1718 (-422) |
| Row: Tokens | 2540 to 2860 | 2133 to 2401 | -407 / -459 | FAIL | 2113 (-427) |
| Row: Volume | 2790 to 3110 | 2384 to 2650 | -406 / -460 | FAIL | 2361 (-429) |
| Row: Top token | 3040 to 3360 | 2634 to 2901 | -406 / -459 | FAIL | 2614 (-426) |
| Extra line 1 (failed tx) | 3290 | 2884 to 3267 | -406 | FAIL | 2861 (-429) |
| Extra line 2 (busiest day) | 3540 to 3860 | 3135 to 3402 | -405 / -458 | FAIL | 3113 (-427) |

### Screen: trades

Wipe in this run: ends 440 ms, rAF max gap 21.5 ms over 29 frames ; 1280: ends 435 ms, max gap 17.4 ms.

| Beat | beats.ts | Measured 375 | Diff | Result | 1280 start (diff) |
|---|---|---|---|---|---|
| Count (first change to final) | 240 to 1760 | 249 to 1784 | +9 / +24 | PASS | 250 (+10) |
| Header label fade | 0 to 200 | -417 to -234 | -417 / -434 | FAIL | -417 (-417) |
| Header rule draw | 60 to 300 | -369 to -216 | -429 / -516 | FAIL | -367 (-427) |
| Best-trade caption | 0 | -417 to -36 | -417 | FAIL | -417 (-417) |
| Toughest label fade | 2260 to 2500 | 1832 to 2065 | -428 / -435 | FAIL | 1833 (-427) |
| Toughest figure rise | 2260 to 2580 | 1832 to 2099 | -428 / -481 | FAIL | 1833 (-427) |
| Detail lines (2) | 2900 | 2484 to 2865 | -416 | FAIL | 2484 (-416) |
| Closing line (code delay) | 3150 to 3470 | 2732 to 2982 | -418 / -488 | FAIL | 2733 (-417) |

### Screen: graveyard

Wipe in this run: ends 442 ms, rAF max gap 17.9 ms over 29 frames ; 1280: ends 420 ms, max gap 22.9 ms.

| Beat | beats.ts | Measured 375 | Diff | Result | 1280 start (diff) |
|---|---|---|---|---|---|
| Count (first visible step; curve predicts 925) | 240 to 1760 | 933 to 1767 | +8 / +7 | PASS | 937 (+12) |
| Header label fade | 0 to 200 | -416 to -233 | -416 / -433 | FAIL | -399 (-399) |
| Header rule draw | 60 to 300 | -367 to -217 | -427 / -517 | FAIL | -347 (-407) |
| Sentence fade | 2140 to 2540 | 1717 to 2100 | -423 / -440 | FAIL | 1737 (-403) |
| Second sentence (code delay) | 2140 to 2460 | 1717 to 1983 | -423 / -477 | FAIL | 1737 (-403) |
| Row 0 rise | 2540 to 2860 | 2117 to 2386 | -423 / -474 | FAIL | 2135 (-405) |
| Row 1 rise | 2790 to 3110 | 2367 to 2633 | -423 / -477 | FAIL | 2385 (-405) |

### Screen: whatif

Wipe in this run: ends 431 ms, rAF max gap 19.6 ms over 28 frames ; 1280: ends 418 ms, max gap 19.5 ms.

| Beat | beats.ts | Measured 375 | Diff | Result | 1280 start (diff) |
|---|---|---|---|---|---|
| Header label fade | 0 to 200 | -402 to -217 | -402 / -417 | FAIL | -400 (-400) |
| Header rule draw | 60 to 300 | -353 to -201 | -413 / -501 | FAIL | -350 (-410) |
| Caption rise | 120 to 440 | -285 to -35 | -405 / -475 | FAIL | -283 (-403) |
| Halves open: left panel | 900 to 1600 | 498 to 1163 | -402 / -437 | FAIL | 517 (-383) |
| Halves open: right panel | 900 to 1600 | 498 to 1163 | -402 / -437 | FAIL | 517 (-383) |
| Sentence rise | 1800 to 2120 | 1399 to 1649 | -401 / -471 | FAIL | 1401 (-399) |
| Row: sold token | 2050 to 2370 | 1649 to 1897 | -401 / -473 | FAIL | 1650 (-400) |
| SOL label (Against just holding) | 2300 to 2620 | 1897 to 2148 | -403 / -472 | FAIL | 1900 (-400) |
| Row: Your result | 2550 to 2870 | 2148 to 2399 | -402 / -471 | FAIL | 2150 (-400) |
| Row: Held SOL | 2800 to 3120 | 2399 to 2646 | -401 / -474 | FAIL | 2400 (-400) |
| Row: Difference | 3050 to 3370 | 2646 to 2899 | -404 / -471 | FAIL | 2650 (-400) |
| Counterfactual note (code delay) | 2140 to 2460 | 1730 to 1998 | -410 / -462 | FAIL | 1733 (-407) |
| Halves caption (code delay) | 60 | -333 to 47 | -393 | FAIL | -333 (-393) |

### Screen: card

Wipe in this run: ends 429 ms, rAF max gap 23.8 ms over 28 frames ; 1280: ends 428 ms, max gap 20.4 ms.

| Beat | beats.ts | Measured 375 | Diff | Result | 1280 start (diff) |
|---|---|---|---|---|---|
| Header label fade | 0 to 200 | -401 to -215 | -401 / -415 | FAIL | -400 (-400) |
| Header rule draw | 60 to 300 | -352 to -200 | -412 / -500 | FAIL | -350 (-410) |
| Turn card: edge then flip (120 to 960) | 120 to 960 | 134 to 916 | +14 / -44 | PASS | 134 (+14) |
| Turn face fade | 480 to 1080 | 499 to 1084 | +19 / +4 | PASS | 500 (+20) |
| Face label fade | 720 to 960 | 733 to 968 | +13 / +8 | PASS | 733 (+13) |
| Share button fade | 1800 to 2000 | 1818 to 1968 | +18 / -32 | PASS | 1817 (+17) |
| End row fade | 2200 to 2400 | 2214 to 2369 | +14 / -31 | PASS | 2217 (+17) |


Notes on the tables.

- **Header label and rule.** They start at -400 to -430 on every screen except the intro. Spec `motion.md:114` says the incoming screen "carries only its background and the header label", so a label already on screen at arrival may be intended. If so, the fix is in `beats.ts` (shared K values), not in the code. The rule is not covered by that sentence and is just early.
- **Rows marked "code delay".** `beats.ts` has no value for them. The delay is read from the component, and the row is judged against that delay.
- **Halves seam.** It draws from mount until T0 + 430 (start -353, end 430). `beats.ts` has no seam value, so it is not scored. It belongs to the same early-start cause.
- **Graveyard counter.** "2 of 25" moves in only two steps. The count curve puts the first step at 925 ms, so the first visible change cannot be at 240. Measured 933, scored against 925.
- **Focus cycle (graveyard, 9.5 s window).** Spec: starts at last row start + 600 = 3,390, then steps every 2,500. Measured: row 1 dims at 3,433 (+43), row 0 dims at 5,950 (+60 against 5,890), row 1 dims again to 8,616 (spec end 8,690, -74). PASS.
- **Card edge.** The edge and the flip are one element (`.turn-card`). Spec edge starts at 120 and the flip ends at 960. Measured 134 to 916. PASS.
- **Percentile.** Hidden (D-036), so not measured.
- **Intro tap hint.** `tapHintMs` and `hintStartMs` exist in `beats.ts`. Nothing in `components/` or `app/` reads them. No "Tap to continue" element appears in the DOM.

## Pixel frame-check cross-check

Existing scenarios were run as they are, only the port changed. New scenarios: `totals-hero-count`, `intro-load`, `trades-figures`, `back-wipe`, `card-end-row`. Times are ms from the keydown. "Minus wipe" subtracts the wipe end measured in the same step (about 430). "In-page" is the T0 value from the tables.

| Scenario | Region | Frame-check end | Minus wipe | In-page end | Gap | Trust |
|---|---|---|---|---|---|---|
| totals-hero-count | hero-count | 2228 | 1798 | 1767 | +31 | in-page |
| trades-figures | best-figure-count | 2224 | 1794 | 1784 | +10 | in-page |
| graveyard-rows | sentence | 2527 | 2097 | 2100 | -3 | either |
| whatif-halves | figure-halves | 1619 | 1188 | 1163 | +25 | in-page |
| card-turn | card-turn | 1474 | 1044 | 1084 | -40 | in-page |
| card-turn | share | 2374 | 1944 | 1968 | -24 | either |
| card-turn | end-row | 2773 | 2343 | 2369 | -26 | either |
| card-end-row | end-actions | 2796 | 2366 | 2369 | -3 | either |
| landing-load | main | 1613 | n/a | 1600 (spec) | +13 | either |
| intro-load | teaser-lead | 1575 | n/a | 1426 | +149 | in-page |

- Frame-check and in-page agree within 40 ms where the wipe is subtracted. The frame-check start of every deck region is the wipe start (about 20 to 45 ms), so the starts say nothing. The in-page clock is the one to trust for starts and for any region the wipe overlaps.
- `intro-load` has an offset of about 150 ms because its time zero is a Node clock before navigation. The first paint comes later. The in-page clock starts at first paint, so it is the right one.
- `deck-next-slide` ran as is. It taps once. One tap only settles the intro, so the run has 1 usable interval and the verdict is "not usable for the 80 ms check". The scenario needs a second tap. Not edited, per the brief.
- `graveyard-rows` row 0 and row 1 ends (2961 and 3977) include the neighbour row's rise and the focus-cycle dim, so they are not comparable. `row2` has no third row to measure on mihao. `whatif-halves` seam found no change: the seam finishes before the baseline frame.
- Region padding and the neighbour rows overlap in a few scenarios. That is a property of the scenario, not a finding.

## Frame rate

| Source | Median | p90 | Max in an active span | Notes |
|---|---|---|---|---|
| In-page rAF, all 12 wipes | 16.3 to 17.5 ms | n/a | 17.4 to 25.8 ms | 27 to 29 frames per wipe, about 60 fps |
| Screencast, 10 scenarios | 16.7 ms | 16.7 ms | 17 ms | Idle gaps (up to 733 ms) are frames the screencast did not send because nothing changed. Not dropped frames. |

- Screencast `usableFor80msCheck` is true in every scenario except `deck-next-slide`.
- The slowest rAF step in any wipe is 25.8 ms (1280 intro to totals). That is under one dropped frame at 60 fps.

## Reduced motion

Run with `reducedMotion: true` at 375x812, mihao, one key press per screen (a screen needs no settle press when it mounts settled).

| Screen | First body sample settled | Outgoing slide seen | Body moved | Style changes after first paint | Result |
|---|---|---|---|---|---|
| Intro on load | yes (`data-settled=true`, all 6 staged elements opacity 1, no transform) | no | no | 0 in 349 samples | PASS |
| Totals | yes | no | no | 0 | PASS |
| Trades | yes | no | no | 0 | PASS |
| Graveyard | yes | no | no | 0 | PASS |
| What-if | yes | no | no | 0 | PASS |
| Card | yes | no | no | 0 | PASS |

- No wipe. The screen swaps in one paint.
- Counts show their final value on first paint.

## FAILs: owner and likely cause

Found by reading the code. Nothing was edited.

| FAIL | Rows | Owner | Likely cause |
|---|---|---|---|
| CSS-staged beats start about 400 to 430 ms early | 36 (every `data-m` beat on totals, trades, graveyard, what-if and the card header, plus the header label and rule on each) | `lib/motion/motion.css:142-146` (the `[data-m]` rule), with the delays set in `lib/motion/delays.ts` | The `[data-m]` animation has `animation-delay: calc(var(--d) * 1ms)` and no play-state tied to the screen being active. The new screen mounts at keydown, and the wipe takes 400 ms, so every delay is counted from mount, not from T0. The count hook and `card-motion.css` are gated on `data-run` / `useScreenActive`, which is why they are on time. `motion.md:114` and `:331` say the beats start at T0. A fix is to pause the animations until the screen is active, or to start them from the active flag. |
| Intro tap hint has no element | 1 | `components/slides/IntroSlide.tsx` or `components/slides/StoryShell.tsx` | `hintStartMs` and `tapHintMs` are in `beats.ts:61,91` but nothing renders them. |

The halves open is part of the first row (498 to 1163 against 900 to 1600). Its owner is `components/slides/Halves.tsx`, same cause.

## Seen outside scope

- `deck-next-slide.json` needs a second tap to produce data (see above).
- The `[data-m]` header label also starts at -400. If motion.md:114 is the intended behavior, `beats.ts` `SHARED.headerLabelFadeMs` needs a note that the label is already on screen at T0.
- Intro on load matches the spec on mihao and on the two other baked wallets (dead clause at +11 and +21).

## After F7

Lane F7, 2026-12-03. Fix: staged entrances (`data-m`) start at T0 (wipe end), not at mount.

### What changed

- `components/slides/StoryShell.tsx`: the incoming `#slide-content` carries `data-run="false"` while `outgoing !== null`, `"true"` from T0.
- `lib/motion/motion.css`: `[data-run="false"] [data-m]:not(header > [data-m="fade"]:first-child) { animation-play-state: paused; }`. A paused animation freezes its delay clock too, so every `--d` counts from the flip. Confirmed in a real browser (table below), not only in theory. Settled bodies keep `animation: none` and show the final state at once.
- Exempt: the header label fade (`header > [data-m="fade"]:first-child`, in both `SlideFrame` and `CardSlide`). motion.md section 5 says it is already there on arrival. The header rule is gated like the rest. Note added next to `headerLabelFadeMs` in `beats.ts`.
- `components/slides/Halves.tsx`: the JS timers (seam, open, gone) now start when `useScreenActive()` is true. They used to start at mount, which matched the old CSS delays.

### Method

- Clean export of HEAD plus the four changed source files, production build, `next start -p 3986`, three baked wallets only. Same in-page rAF probe and analysis as V7a (copied from the V7a scripts, port changed). Chrome on CDP ports 9810 to 9813.
- 375x812 mobile, mihao. Tolerance plus or minus 80 ms against `beats.ts`, in ms from T0 (wipe end, measured per run).
- Cross-check: `scripts/frame-check/run.mjs` with all scenarios pointed at port 3986. Its clock starts at the keydown, so wipe time is inside every number. Ends moved later than in V7a, as expected from beats that now start after the wipe. The in-page clock is the trusted one.

### After table (start / end diff against beats.ts, ms; before from the V7a table above)

| Row | Before (start diff) | After 375 (start / end) | After 1280 start | Result |
|---|---|---|---|---|
| Totals: hero caption | -407 | +11 / -7 | +12 | PASS |
| Totals: Tokens | -407 | +11 / -44 | +12 | PASS |
| Totals: Volume | -406 | +11 / -40 | +12 | PASS |
| Totals: Top token | about -405 | +9 / -43 | +10 | PASS |
| Totals: extra line 2 | -405 | +13 / -41 | +11 | PASS |
| Totals: count | +10 | +12 / +24 | +11 | PASS |
| Trades: toughest label | about -410 | +7 / +0 | +23 | PASS |
| Trades: toughest figure | about -410 | +7 / -46 | +23 | PASS |
| Trades: detail lines | about -410 | +15 | +34 | PASS |
| Trades: closing line | about -410 | +15 / -54 | +33 | PASS |
| Graveyard: sentence | about -410 | +9 / -10 | +8 | PASS |
| Graveyard: row 0 | about -410 | +6 / -48 | +9 | PASS |
| Graveyard: row 1 | about -410 | +6 / -48 | +10 | PASS |
| What if: caption | about -410 | +12 / -58 | +14 | PASS |
| What if: halves open (both panels) | about -400 | +14 / -17 | +18 | PASS |
| What if: sentence | about -410 | +17 / -54 | +17 | PASS |
| What if: Your result | about -410 | +16 / -57 | +17 | PASS |
| What if: Difference | about -410 | +16 / -55 | +17 | PASS |
| What if: counterfactual note | about -410 | +8 / -45 | +10 | PASS |
| Card: turn card | +11 | +11 / -44 | +14 (rerun) | PASS |
| Card: end row | +15 | +15 / -34 | +19 | PASS |
| Header rule (all five screens) | -350 to -410 | +4 to +7 / -81 to -87 | +5 to +25 | start PASS, end see below |
| Header label (all five screens) | -400 to -420 | -415 to -420 | n/a | exempt by design, present on arrival |
| Intro on load (control) | +11 to +26 | +10 to +13 (hint +13) | +14 to +26 | PASS |

Full run: 40 PASS, 12 flagged by the strict script. All 12 are explained:

- 5 header label rows: exempt by design (motion.md 5), so a negative start is correct.
- 5 header rule rows on the incoming screens: starts are +4 to +7. The end reads 1 to 7 ms past the 80 ms line because a rule's easing tail is invisible for its last 70 ms or so. The Intro on page load, which F7 does not change, reads -86 on the same measure, so this is the probe, not a timing error.
- Intro "Dead-clause accent not found": mihao has no dead clause. On the two other baked wallets it measures 1511 to 1779 (spec 1500 to 1780).
- One run of the 1280 card screen had a 362 ms frame gap (wipe 563 ms, turn card +127). A rerun gave wipe 425 ms and turn card +14. Treated as a one-off hiccup.

Wipe still reads 425 to 481 ms from keydown across the run (spec 400, V7a 418 to 442); no frame gap over 26 ms except the hiccup above. Reduced motion: first sample `data-settled="true"` and no staged element below opacity 0.99 on two screens.

### Scenario fix

`scripts/frame-check/scenarios/deck-next-slide.json` now waits for the Intro beats, taps once to settle, waits 500 ms, then taps again as the measured action. It produced data (exit 0, hero count 224 to 2324 ms from the tap).

### Gates (repo root, branch main)

- `pnpm typecheck`: exit 0.
- `pnpm test`: exit 0, 148 files, 1,496 passed, 2 expected failures, 0 skipped. Before: 1,479. The difference is F8's tap-hint tests plus F7's three (a StoryShell run-flag test, a motion.css pause rule test, and the Halves wipe test rewritten, since the old one asserted the bug).
- `pnpm lint`: exit 0.
