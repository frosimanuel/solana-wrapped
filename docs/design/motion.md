# Motion

Status: design spec, 2026-12-01. Owner of this file: the motion designer. Companions: `docs/design/slides.md`
(layout, section 1 "Enter animation" and "Reduced motion" are the parents of this file), `docs/content/slides-copy.md`
(loading lines), `docs/VISION.md` (highest authority; if it ever disagrees with this file, VISION wins).
Everything here is buildable with what the repo has: Tailwind 4.3, `tw-animate-css` (`app/globals.css:2`), React 19.3,
Next 16.4.6. Installed animation libraries: none (`motion`, `framer-motion`, `gsap` are absent from `package.json`).
No dependency is added by this spec.

## 1. Principles

1. Motion reveals one number at a time. The eye is told where to look by order and delay, never by decoration.
2. Motion builds tension only where the content has tension: the counterfactual (section 4.6). Everywhere else it is quick and quiet.
3. The graveyard is slow and flat: no color change, no bounce, rows arrive one by one like names read aloud.
4. Motion is never decoration, never a loop, never a loader that implies progress we do not have. The loading screen moves only when a real job step or count moves.
5. Every frame is a legal screenshot: tone, sign glyph (`+ ▲`, `- ▼`), unit and the attribution footer are there from the first frame. Only the digits and the reveal state change.

## 2. Vocabulary (six words, nothing else is allowed)

Shared rules: `animation-fill-mode: both`; a slide is settled at or before **1,000 ms** after mount (budget 1,200 ms, 200 ms of slack for slow
devices); nothing loops; only `transform` and `opacity` are animated, with the two named exceptions in section 7. `--d` is the start delay in ms,
`--i` is the stagger index (existing convention, `components/slides/SlideFrame.tsx:14,21,26`).

| Word | What it is for | Duration | Easing | Properties (from, to) | Stagger |
|---|---|---|---|---|---|
| **cut** | Slide change, counterfactual item change, any state swap | 0 ms | none | none: old content unmounts, new content mounts (`StoryShell.tsx:155`, `key={slide.id}`) | none |
| **settle** | Default arrival of any block of text, tile, row, chip, button | 320 ms | `cubic-bezier(0.2, 0.8, 0.2, 1)` | opacity 0 to 1; translateY 12px to 0 | 60 ms per `--i`, max 4 steps, then no further increase (graveyard rows use 90 ms, section 4.7) |
| **count** | A hero or stat number gaining its digits | 400 to 700 ms by magnitude (section 5) | `cubic-bezier(0.215, 0.61, 0.355, 1)` (ease-out-cubic), evaluated in JS | text content only; the element never changes size or position | one number at a time; never two counts running at the same instant except where a choreography below says so |
| **stamp** | A single small thing landing with weight: sign glyph, "Top N%", `10x`, a chip, a check mark, the `Copied` check | 220 ms | `cubic-bezier(0.2, 0.9, 0.3, 1.15)` (about 6% overshoot) | opacity 0 to 1; scale 1.12 to 1 (transform-origin left center for text, center for chips) | 60 ms per chip, max 3 |
| **draw** | Rules, bars, chart lines, the percentile fill: a line or fill revealed left to right (bars on the mini chart: bottom to top) | 360 to 560 ms (stated per use) | `cubic-bezier(0.65, 0, 0.35, 1)` (ease-in-out) | fill and bars: the fill element sits inside a parent with `overflow: hidden` and moves `translateX(-100%)` to 0 (`translateY(100%)` to 0 for vertical bars). 1 px rules: `scaleX(0)` to 1, origin left. Chart lines: `clip-path: inset(0 100% 0 0)` to `inset(0)` (exception, section 7) | bars 12 ms per bar (31 bars = 372 ms spread) |
| **beat** | A deliberate hold of nothing before a reveal. It is a delay, not an animation: the reserved space stays empty and still | 400 ms the first time, 200 ms on repeats | none | none | none |

Hard rules for the vocabulary:
- `stamp` never goes on a loss number or on anything in the graveyard (no bounce on someone's lost money or dead tokens). Losses and graves use `settle` and `count` only.
- Overshoot easing exists in exactly one place, `stamp`. Nothing else may use a curve that goes past 1.
- No new keyframes, durations or easings outside this table. A builder who needs another word writes to the orchestrator first.
- Delays are expressed as `--d` in ms on the element (`animation-delay: calc(var(--d, 0) * 1ms)`); `--i` is sugar for `--d = i * stagger`.

## 3. Slide transition: one rule

**Recommendation: `cut`.** Tap, swipe, key and dot click all swap the slide in 0 ms; the arriving slide then runs its own choreography (section 4).
There is no drag-follow on swipe: the gesture commits at its threshold (48 px or 0.3 px/ms, `slides.md` section 1) and cuts.

Why: (a) people tap through a story quickly and a 300 ms travel on each of 12 taps is 3.6 s of waiting; (b) a cross-fade or slide shows two slides at
once, and mid-way two different hero numbers overlap on screen, which reads as a wrong number in a product whose pitch is "real numbers";
(c) the per-slide `settle` already gives every slide a visible arrival, so the transition adds nothing; (d) no second DOM tree, no gesture-tracking
code, no state to desync, and the reduced-motion version is the same behavior; (e) frames stay screenshot-clean for the demo video.

**Banned for slide changes:** slide-over / push, cross-fade, zoom, flip or cube, parallax, shared-element morph, any exit animation.
Rapid taps are safe: unmounting cancels any running count (`requestAnimationFrame` cleanup) and CSS animations of the old tree.
Progress dots (`StoryShell.tsx:143`) change fill color instantly; they are not animated.
Desktop backdrop glow (outside the card) may cross-fade its opacity over 320 ms; it is not content and not part of the vocabulary. Under reduced motion it cuts.

## 4. Choreography per screen

Times are ms from mount of that screen. "Step n" refers to settle stagger index. Settled = last element reaches its end state.
Order of reveal is always: context (header), hero, secondary, punchline. The punchline never starts before the hero's count has ended.

### 4.1 Landing (`components/slides/LandingForm.tsx`)
- First frame: page background, empty. Nothing is hidden behind a spinner.
- 0: headline and one-line sub, `settle` (step 0, 1). 120: the form (label, field, button) `settle` as one block.
- 440 (after the form has settled): **placeholder type-in**, one time, CSS only. An `aria-hidden` overlay `<span>` carrying the same text as the
  placeholder ("Paste any address") is revealed by `clip-path: inset(0 100% 0 0)` to `inset(0)` with `steps(17, end)` over 480 ms. The real
  `placeholder` attribute stays for assistive tech and is made transparent (`placeholder:text-transparent`); the overlay is removed when the input has focus or a value.
  It uses no vocabulary word beyond `settle`'s arrival and is the only stepped easing in the product. If it ever causes a hydration or a11y issue, drop it: nothing else depends on it.
- Never type the user's own address for them, never cycle example addresses (that is a loop and decoration).
- One action: the button. On a valid address the button label does not animate; the field border switches to the focus style instantly (`cut`). On submit: field and button disable (`cut`), route to loading (`cut`).
- Settled: 700 ms. Reduced motion: everything is in its final state at 0 ms; the placeholder is the plain attribute.

### 4.2 Loading (`components/slides/states.tsx:34-78`, `ReportRunner.tsx:15-37`)
The screen reports real steps only. The five lines map to real stages (`STAGE_LINE`, `ReportRunner.tsx:15`).
- First frame: five lines at `text-2`, no active line, no bar. Static skeletons under the lines (see below).
- A line becomes **active** when the job reports its stage: `cut` to full-contrast text plus a leading `›` marker. No pulse.
- A line becomes **done** when a later stage is reported: `cut` to full-contrast text, `›` replaced by a check mark with `stamp` (220 ms, once). It keeps no further animation.
- A count in a line ("found 412 so far", "Pricing 37 tokens") updates its text in place using tabular figures when the poll delivers a new number. No `count` interpolation between polls: interpolating would invent numbers the job has not reported. Width is stable because of `tabular-nums` and because the number sits at the end of the line.
- **Progress bar:** render it only when the job reports `percent` (`done/total`, `ReportRunner.tsx:34`). Fill moves with `transform: scaleX(percent/100)` (origin left), transition 240 ms linear, never ahead of the reported value, never moves backward, never eases toward a guess. When `percent` is undefined the bar is not rendered at all; the five lines are the progress.
- Slow notice (`slow`) and the "Busy wallets can take up to a minute" note `settle` in when they first appear (once).
- Skeleton blocks (`states.tsx:69`): static `bg-surface-2`, no pulse. They exist only to stop layout from jumping when the report arrives.
- Done: the deck replaces the loading screen with `cut`; the intro slide runs its own `settle` from 0.
- Current code that violates this (to be fixed by the builder): `components/ui/progress.tsx:24` (indeterminate `animate-pulse`, and `transition-[width]` animates layout), `components/ui/skeleton.tsx:5` (`animate-pulse`), `components/slides/states.tsx:55` (`motion-safe:animate-pulse` on the active line). All three loop and the first one suggests progress that does not exist.
- Reduced motion: identical to the above (it never relied on animation): done and active states already change instantly; the check has no stamp; the bar jumps to each reported value (no transition).

### 4.3 Slide template for number slides (2, 4, 5, 9, 10 follow it, differences listed per slide)
- 0: header (`h2` plus sub-line), `settle` step 0 (existing `SlideFrame` header, `SlideFrame.tsx:14`).
- 60: hero block `settle` (opacity and translate, 320 ms) and the hero digits start `count` at 120.
- hero count end + 0: secondary block `settle`.
- hero count end + 60 (not before 420): punchline `settle`. Never later than 600.
- The info button (`(i)`) and footer attribution are in the first frame, not animated, never delayed (they are chrome, owned by `StoryShell`).
- The provenance line under the hero ("realized, average-cost method", "windows and method") is part of the hero block: it settles with the hero, never after the number, so the number never exists without its provenance.

### 4.4 Slides one by one

**1 intro.** 0: address chip `settle` (step 0). 0 and 60: "Your 2026" and "on Solana" lines `settle` steps 0 and 1 (no count: it is text). 120: date line. 180: Start button `settle`. Settled: 500. First frame: blank card with dots and footer. No stamp.

**2 totals.** 0 header; 60 hero (swap count) block `settle`; `count` of swaps 120 to 120+550. Tiles: volume `count` starts at 400 (second count starts as the first is ending, 150 ms overlap allowed here only), top token `TokenChip` `settle` at 480; punchline 700. Settled: about 1,020 for a 4-digit count. The "swaps across 37 tokens" token count is static text (no count) so only two numbers move.

**3 busiest-day.** The date is the hero: `settle` at 60, no count. "63 swaps in 24 hours": the 63 `count` 400 ms starting 240. Mini bars (31): `draw` vertical from 240, 12 ms per bar, each bar 240 ms (last bar starts 612, ends 852); the busiest day's bar is the last to arrive visually: it keeps its brighter fill from frame 0 (static), and gets a `stamp` at 640 (220 ms, scale only on its top cap if possible, else on the whole bar's opacity). Punchline 560. Settled: 880. Bars animate transform only; the strip has `overflow: hidden`.

**4 biggest-win.** Hero `+$4.2K`: sign, `▲` and gain color are present in the first frame (only the magnitude counts). Token chip `settle` 0 with the header. `count` 120 to 700 (magnitude $1K to $10K: 600 ms). Dates and holding days `settle` at count end. Punchline at 760, settled 1,080. If the win is unrealized, the `Unrealized` badge is in the first frame (it is provenance).

**5 biggest-loss.** Same timings as slide 4. Loss rules: no stamp, no color flash, no shake, the same `count` and `settle` as the win (a loss is not dramatized). The `▼` and `-` are in the first frame.

**6 counterfactual (tension, the one dramatic slide).** Goal: the user reads what they did, waits a moment, then the "would have" lands.
| t (ms) | What |
|---|---|
| 0 | header `settle` step 0; `TokenChip` + "Sold 6 Jun at $0.41" pill `settle` step 1 (60 to 380) |
| 100 | hero "4 days" `count` 0 to 4, 400 ms (integers 1, 2, 3, 4). If the gap is under 3 days: no count, `settle` only |
| 380 | sentence "before WIF rose" `settle` 320 ms (ends 700). The reserved slot for the peak value and "10x" is empty and takes its final space (no layout shift) |
| 400 | **beat** (400 ms of stillness). A 1 px rule between the two price pills `draw` (`scaleX`, origin left), 400 ms, easing `cubic-bezier(0.5, 0, 0.75, 0)` (ease-in: slow start, accelerating, because it is "approaching") |
| 800 | the later-peak pill (`> $4.10`) and the word `10x` in the sentence: `stamp`, simultaneously, 220 ms. This is the reveal. Pill uses the loss tone with `▼` and the words "left on the table" per `CounterfactualSlide.tsx:23`, present as text at the same instant |
| 900 | punchline "Hindsight is undefeated." `settle`, ends 1,220 (this slide may exceed the 1,000 ms target by 220 ms; it is the one allowed exception to the settled budget, still inside the 1,200 ms ceiling) |
Items 2 and 3 (chips, `(1 of 3)`): switching item is a `cut` of the whole card content, then the same sequence with the **short beat** (200 ms): sold pill `settle` 0, rule `draw` 200 ms from 120, reveal `stamp` at 340, settled 560. A token without price history ("No price history for this token", `CounterfactualSlide.tsx:27`) has no beat, no rule, no stamp: one `settle`. The `vs SOL` line (`:35`) is a `settle` after the reveal.
The `stamp` on the peak value is allowed on the loss-toned "left on the table" figure because it is the reveal of an opportunity, not of a lost balance; the pill carries no shake and no flash. If cube judges this unkind, replace the stamp with `settle`; the beat still carries the tension.

**7 graveyard.** Nothing bounces, nothing is colored by motion; rows are already ash-toned (`--grave`) in the first frame of their appearance.
- 0 header; 60 hero (dead-token count, e.g. `3`): `count` 400 ms from 120 only if the final count is 3 or more; otherwise static `settle`.
- Rows `settle` top-down from 360, **90 ms stagger** (not 60: slower reads as solemn), each 320 ms: row 1 at 360, row 2 at 450, row 3 at 540, row 4 at 630, "+2 more" row at 720 (ends 1,040). Within a row everything (tombstone glyph, token chip, name, death date) arrives together as one unit. Death dates never count or tick: dates are facts.
- The one-line rule ("Dead = no volume since that date") `settle` with the last row (720). Punchline "Rest in peace." at 760, ends 1,080 (inside the 1,200 ceiling; on a graveyard with 1 to 3 rows the whole thing settles in under 900 ms).
- No exit, no strike-through animation, no fade-to-gray (that would imply a before state we do not have).
- Reduced motion: all rows at 0 ms.

**8 percentile.** The caveat line is shown at once with the hero, not after the bar ("Out of 1,000 sampled wallets, collected 28 Nov. Not all wallets."): it is provenance and settles in the hero block.
- 60 hero "Top 12%" `settle` (no count: percentile). 120 the "by realized profit" line.
- 180 the track (grey `bg-surface-2`, `overflow: hidden`, 8 px high, fully visible from the start; only the fill moves). Tick labels (0, 50, 100) `settle` with the hero block, static.
- 300: the fill (`PercentileSlide.tsx:21`, currently a plain width: `100 - topPct`, minimum 4%) `draw`: the fill element is `translateX(-100%)` to 0 inside the track, 560 ms (ends 860). Its right edge lands exactly on the percentile and keeps rounded ends because it is not scaled.
- 860: the marker label ("You", with the text label required by `slides.md`) `stamp` 220 ms, ends 1,080.
- 760: punchline `settle`, ends 1,080.
- Sample size is text only, never animated as a number (it is a fact, "1,000").
- Under 1% ("Top 0.4%"): same choreography; the fill minimum width (4%) is kept so the bar is visible; the number never counts.

**9 airdrops-and-fees.** Template 4.3 with two heroes, one at a time: first hero `count` 120 to 520 (a "$340" is 400 ms), second hero `settle` at 480 and `count` 540 to 940, failed-transactions line `settle` at 700, punchline 760, ends 1,080. When only one half exists, only that half runs and the slide settles by 800. Valuation caption ("valued at price on receipt") is in the hero block (provenance rule 4.3).

**10 sol-story.** Hero difference `settle` 60, `count` 120 to 720 (or 600 for sub-$10k). Chart: both lines `draw` (clip-path), baseline ("hold SOL", dashed) first, 100 to 460 (360 ms, ease-in-out), then the user's line 280 to 800 (520 ms, overlapping the end of the baseline). End labels (direct labels, no legend) `settle` at 700 and 760. Punchline 780, ends 1,100. The user's line is drawn second because the question is "you vs holding SOL": the reference first, the user relative to it.

**11 closing-card.** 0 wordmark `settle`; 60 best-moment sentence `settle` (no word-by-word typewriter); 240, 300, 360 the three chips `stamp` (60 ms stagger); 420 the "See your card" button `settle`. Settled 760. Chips are not counters: their numbers are static.

**12 share-card.** The card preview is the real `<img>` of the OG image URL with a reserved aspect ratio (1.9:1) so nothing shifts. It `settle`s when `onLoad` fires (not before; a failed load shows the alt text, no animation). Buttons `settle` at 120 (stagger 60). The image itself is static (section 8).
- **Copy action (`components/slides/ShareActions.tsx:96`).** On success the label swaps by `cut` to "Copied" with a check that `stamp`s (220 ms); the polite live region (`role="status"`, already present at `:95`) announces "Link copied." After 2,000 ms the label returns by `cut` (one `setTimeout`, cleared on unmount). No toast, no confetti, no color flash. On clipboard failure the existing fallback (selectable input, `:98`) `settle`s in.
- Working state while the share id is created: button label changes to the existing working text by `cut`; there is no spinner, since the wait is a single request (if it exceeds 2 s the label keeps the same text; no fake progress).
- Download link and "Share on X": no animation, they are links.

## 5. Number treatment

**Always from zero.** Counts and money count from 0 to the value. No "plausible anchor" start values: any number that is not the final one is by definition not real, so the first frame is `0` (or `$0.0K`) and the only invented numbers are the interpolated ones in between, which are never held.
**Never overshoot.** Intermediate values are clamped to the final; the last frame equals the final string exactly (compare string equality in a test).
**Duration by magnitude** (|final value| in display units):
| Final value | Duration |
|---|---|
| under 10 (integers 3 to 9) | 400 ms |
| 10 to 999 | 500 ms |
| 1,000 to 99,999 (and `$1K` to `$99K`) | 600 ms |
| 100,000 and over (and `$100K`+) | 700 ms, the maximum |

**Formatting while counting.** Every frame goes through the same formatter the final value uses (the report formatters behind `lib/slides/view-model`), but the **unit and decimals are locked to the final**: a final of `$4.2K` counts `$0.0K, $0.4K, ... $4.2K`; a final of `1,284` counts with thousands separators throughout; a final of `+$4.2K` keeps `+` and `▲` the whole time (sign and glyph are outside the counted part). The suffix never changes mid-count (`$999` to `$1.0K` would change width and meaning).
**Tabular figures, no jitter.** `tabular-nums` is already set on `HeroNumber` (`HeroNumber.tsx:37`). Additionally the hero reserves its final width: render the final string in an invisible element in the same grid cell as the counting element (`grid`, both in `grid-area: 1 / 1`, final one `invisible`). The counting element is `aria-hidden`; the existing `sr-only` span (`HeroNumber.tsx:42`) already carries the final value for screen readers from the first frame, so assistive tech never hears intermediate numbers. `heroSizeFor` (`HeroNumber.tsx:6`) must receive the final string, never the intermediate one, so the font step never changes during a count.
**When NOT to count (these render final, with `settle` only):**
- dates, weekdays, "63 swaps in 24 hours" labels that are text, death dates;
- addresses, token symbols, hashes;
- percentiles and ranks ("Top 12%", "Top 0.4%"), and all percentages shown as provenance;
- multiples ("10x"), which are `stamp`ed instead;
- the sample size ("1,000 sampled wallets");
- any integer final value of 2 or less, and any value that is `0` (empty states show a sentence, never a counted zero);
- any number in a slide's empty state, the share card, the closing chips, and the loading counts (section 4.2);
- any amount under reduced motion.

**Start timing.** The count starts after the hero block has begun to settle (120 ms), so the user sees the label and tone first and the digits second.
**The hero is never counted twice.** A slide revisited by tapping back remounts (`key={slide.id}`) and replays once; there is no in-slide replay control.

## 6. Reduced motion (`prefers-reduced-motion: reduce`)

Principle: information is identical; arrival is instant. The CSS keyframes live only inside `@media (prefers-reduced-motion: no-preference)` (as `.enter` does at `app/globals.css:118`), so the default style is the final state. JS reads the same query once with `matchMedia` in the count hook.

| Word | Reduced-motion behavior |
|---|---|
| cut | unchanged (0 ms already) |
| settle | none: element is at its final position and opacity at 0 ms |
| count | none: the final string at 0 ms (hook returns the final value immediately, no `requestAnimationFrame`) |
| stamp | none: final state at 0 ms |
| draw | none: bar, rule or line at final extent at 0 ms (a width/transform in the final state, no clip) |
| beat | none: nothing waits; the reveal content is visible at 0 ms |
| glow cross-fade (desktop backdrop) | cut |
| placeholder type-in | none: static placeholder |

Loading screen under reduced motion: same as section 4.2 (it has no decorative motion left). No pulse (already removed), progress changes in steps, the done marker appears without stamp. Copied state: label swap and check without stamp; the live region still announces. The user's setting is read live (a change takes effect on the next slide mount). There is no in-app toggle in v1.

## 7. Implementation notes for the builders

**CSS first.** One block in `app/globals.css`, inside `@media (prefers-reduced-motion: no-preference)`, next to the existing one (`:118-134`): the existing `.enter` is `settle` (320 ms, the keyframes `enter`, easing currently `ease-out` at `:120`; change to `cubic-bezier(0.2, 0.8, 0.2, 1)`, which `slides.md` already specifies, the code has not caught up). Add `@keyframes` and classes `.stamp`, `.draw-x`, `.draw-y`, `.draw-rule`, `.draw-clip`. Every class takes `animation-delay: calc(var(--d, calc(var(--i, 0) * 60)) * 1ms)`. About 40 lines total. `tw-animate-css` stays for the shadcn Drawer and Sheet (Radix open and close); do not use its `animate-in`/`zoom-in` utilities for slide content, because its curves and `--tw-enter-*` variables would add a second vocabulary.
**Count-up: React hook, no re-render per frame.** `useCountUp(finalText, { durationMs, delayMs, enabled })` returns a ref callback or `ref` for the counted element. Algorithm: parse the final display string into prefix, number, suffix and decimals once; on mount (`useLayoutEffect`, so the first painted frame is the start value, not the final one) write the start text; `requestAnimationFrame(tick)` with `t = clamp((now - start) / duration)`, `eased = 1 - (1 - t)^3`, write `el.textContent = prefix + format(eased * value, decimals) + suffix`; at `t === 1` write the exact `finalText` and stop. Cleanup cancels the frame. Writes go straight to `textContent`, not `setState`, so a 60 fps count does not re-render the slide. Under reduced motion or `enabled: false`, it returns immediately with the final text. Tests (vitest, fake timers and a stubbed `requestAnimationFrame`): last frame equals the final string exactly; no frame exceeds the final; reduced motion writes the final at once; unmount cancels. `HeroNumber` wraps it (the grid-stack sizer from section 5).
**Stagger and delay API.** Reuse `--i` from `SlideFrame` (`SlideFrame.tsx:14`); add `--d` for exact ms delays (counterfactual, graveyard, percentile). Delays in this file are the spec; do not recompute them from `--i` where a table states ms.
**Counterfactual sequencing: pure CSS delays, no timers.** Every step in 4.4 slide 6 is an element with its own `--d`; the "beat" is the gap between delays. The first-time and repeat versions differ only by a `data-repeat` attribute (CSS selects the shorter delays). No `setTimeout` chain, so reduced motion and unmount need no cleanup.
**Percentile fill.** Wrap the existing fill (`PercentileSlide.tsx:21`) in the track with `overflow-hidden`; give the fill the class `draw-x` (keyframes `translateX(-100%)` to `0`). Keep the inline width style; the transform does the reveal.
**Sol-story lines.** Two inline SVG `<path>`s with `.draw-clip`, each with its own `--d` and duration; `clip-path` on the SVG element of about 120 px height (paint cost negligible). If a device renders it poorly, fall back to `.settle` on the chart as a whole.
**View Transitions.** Not needed: slide changes are a `cut`, and they are client state inside one route (`StoryShell.tsx:45`), not navigations, so route-level view transitions would not apply anyway. React 19.3 exports `ViewTransition` (`node_modules/react/cjs/react.development.js:878`); for Next 16.4.6 I could not find a `viewTransition` option in `node_modules/next/dist/server/config-schema.js` (searched, no match), so I would not rely on it. Recommendation: do not use view transitions in this hackathon. If cube later wants a crossfade between landing and loading, plain `document.startViewTransition` in the submit handler (Chromium and Safari only, feature-detected) would do it without a library; not recommended now.
**Dependencies.** None. Every word in section 2 is achievable with keyframes, CSS delays and one rAF hook. A library (`motion`) would be justified only for gesture-following swipe or layout animations; both are banned here. Do not install anything for this spec.

## 8. Performance and the OG image

- Animate `transform` and `opacity` only. Exceptions (both small and painted once): `clip-path` on the sol-story chart (about 343 x 120 px) and the `textContent` write of the counted number (one element, fixed width through the sizer, `contain: layout paint` on it). Never animate `width`, `height`, `top`, `left`, `margin`, `box-shadow`, `filter` or `backdrop-filter`. This means the current `transition-[width]` on `components/ui/progress.tsx:24` has to change to a `scaleX` transform (section 4.2).
- `will-change`: not set by default. CSS animations of transform and opacity are promoted for their duration by the browser. Permitted only when profiling shows a drop on the 31-bar strip or the percentile fill: set `will-change: transform` inline, remove it on `animationend`. Never permanent, never on the slide container or `#slide-content` (`StoryShell.tsx:153`), never on more than about 10 elements at once.
- Budget: at most about 12 elements animating at the same instant (worst case: the 31 bars, which are staggered so no more than about 20 are in flight; tested). Target 60 fps at 4x CPU throttle in Chrome DevTools with a mid-range Android profile (Moto G Power class); if the 31 bars drop frames, reduce to 16 bars (weekly buckets) rather than lowering the frame budget.
- No layout thrash: no animation reads layout (`getBoundingClientRect`, `offsetWidth`) per frame; the hero reserves its width (section 5), the share preview reserves its aspect ratio, the percentile track and bars have fixed sizes, so no animation moves anything else.
- The backdrop glow and the desktop card shadow are static layers; no `blur` on anything that moves. The glow cross-fade is opacity only.
- Slides that scroll (`overflow-y-auto`, `StoryShell.tsx:155`) do not animate on scroll; nothing is scroll-linked.
- **The OG and story images are static.** They are rendered by Satori through `next/og` (`slides.md` section 4): no animation, no CSS animation, no GIF/APNG, no video. The share preview in slide 12 is an `<img>` of that image; the only motion there is its arrival `settle`. Nothing in this file applies inside `lib/card/`.
- Autoplay and sound: none.

## 9. Acceptance checks (for the reviewer)

1. Each slide, with CPU 4x throttle, settles within 1,200 ms of mount (counterfactual and graveyard are the longest at about 1,100 to 1,220 ms).
2. With `prefers-reduced-motion: reduce` emulated, no element ever has opacity below 1 or a non-identity transform, and no count runs.
3. `grep -rn "animate-pulse" components` returns nothing in the loading path.
4. Hero text width is identical at frame 0 and at the last frame (no layout shift), measured with a layout-shift observer.
5. First frame of every slide already contains sign glyph, unit, provenance line, `(i)` button and the attribution footer.
6. Screen reader output of a hero never contains an intermediate number.

## 10. Implementation

Module: `lib/motion/` (no dependency). One import gives the stylesheet, the hook, the component and the delay helpers:
`import { CountUp, settleDelays, beat, delayStyle } from "@/lib/motion";`

| Class | Word | Duration | Easing | Animates |
|---|---|---|---|---|
| `.m-settle` | settle | 320 ms | `cubic-bezier(0.2, 0.8, 0.2, 1)` | opacity, transform (translateY 12px to 0) |
| `.m-stamp` | stamp | 220 ms | `cubic-bezier(0.2, 0.9, 0.3, 1.15)` | opacity, transform (scale 1.12 to 1) |
| `.m-draw` | draw (fill) | `--dur`, default 560 ms | `cubic-bezier(0.65, 0, 0.35, 1)` | transform (translateX -100% to 0) |
| `.m-draw-y` | draw (vertical bars) | `--dur`, default 240 ms | same | transform (translateY 100% to 0) |
| `.m-draw-rule` | draw (1 px rule) | 400 ms (200 ms in `[data-repeat="true"]`) | `--ease`, default `cubic-bezier(0.5, 0, 0.75, 0)` | transform (scaleX 0 to 1, origin left) |
| `.m-draw-clip` | draw (chart line) | `--dur`, default 520 ms | `cubic-bezier(0.65, 0, 0.35, 1)` | clip-path (the one exception) |
| `.m-beat` | beat | adds 400 ms to the delay (200 ms in `[data-repeat="true"]`) | none | nothing |

Delay of every class = `(--d + --i * --stagger + beat)` ms; `--stagger` defaults to 60 (graveyard sets 90). Nothing loops, every class uses
`animation-fill-mode: both`, so the final state is what a screenshot sees.

```tsx
import { CountUp, beat, delayStyle, settleDelays } from "@/lib/motion";

const [header, hero, punch] = settleDelays(3); // 0, 60, 120
<section data-repeat={isRepeat ? "true" : undefined}>
  <h2 className="m-settle" style={delayStyle(header)}>...</h2>
  <div className="m-settle" style={delayStyle(hero)}>
    <CountUp value="+$4.2K" delayMs={120} />      {/* count: final string reserved + sr-only from frame 0 */}
  </div>
  <div className="relative h-px"><span className="m-draw-rule m-beat block h-px bg-text-2" style={delayStyle(400)} /></div>
  <span className="m-stamp m-beat" style={delayStyle(beat(400, isRepeat) + 320)}>10x</span>
  <ul>{rows.map((r, i) => <li key={r.id} className="m-settle" style={{ "--i": i, "--stagger": 90 } as React.CSSProperties}>...</li>)}</ul>
</section>
```

`CountUp` writes `textContent` through a ref (no re-render per frame), uses ease-out-cubic with the durations of section 5, locks sign,
unit, decimals and separators, never overshoots, and ends on the exact final string. It renders the final text for values of 2 or less
and for non-numeric text. `useCountUp(finalText, { delayMs, durationMs, enabled, reducedMotion, now, raf, caf })` is the same thing as a hook for a
custom element; `now`/`raf`/`caf`/`reducedMotion` exist for tests.

**Reduced motion.** `motion.css` ends with a `prefers-reduced-motion: reduce` block that sets `animation-duration: 0s` and `animation-delay: 0s`
on every class; with `fill-mode: both` each element is in its final state at 0 ms (the `cut` word). The hook reads the same media query and renders
the final value without requesting a frame. `.m-beat` is a delay, so it collapses with the rest.

**Three places to fix (owned by other lanes, not edited here).**
- `components/ui/progress.tsx:24`: replace the indeterminate `animate-pulse` and `transition-[width]` with a fill that uses `transform: scaleX(percent/100)`
  (origin left, 240 ms linear); render nothing when `percent` is undefined.
- `components/ui/skeleton.tsx:5`: drop `animate-pulse`; static `bg-surface-2`. If a skeleton must arrive, `.m-settle`.
- `components/slides/states.tsx:55`: replace `motion-safe:animate-pulse` on the active line with a `cut` (full-contrast text and a `›` marker); the done check uses `.m-stamp`.
