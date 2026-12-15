# Motion v2: the immersive story

> **Partly superseded 2026-12-04 (D-047, D-048).** `docs/design/wrapped-direction.md` wins where they disagree.
> Lifted: constraint 5 (loops, several accents and shapes, clip-path, hard shadows, mask gradients), the 4.9 band,
> the side bands at 1280 and the "visual rules live in style.md" line below. Kept: constraints 1 to 4, 6 and 7, the
> count hook, the T0 gate, the settle rule, back and keyboard (5.2), reduced motion, the D-044 card rules.

Status: normative (lane 32, 2026-12-03). Supersedes v1 (cuts, no loops). Authority: `docs/VISION.md` > D-038 to D-041 > this file > `docs/research/wrapped-motion-study.md` (lane 28) > code.
Visual rules live in `docs/design/style.md` and do not change: flat color, radius 0, one accent block per screen, Bricolage Grotesque.
The reference is "the article's clips". We copy its timing and structure. We copy no asset, art, palette, typeface or word.

## 0. How to read this file

Every number carries a source tag.
- **M** measured by lane 28 from the clips (g-1, g-4, g-6 within 40 ms; g-2, g-3, g-8, g-9 within 250 ms).
- **I** inferred by lane 28 from frame spacing (all easing curves are I).
- **C** chosen here with no source. Section 12 lists every C so cube can overrule.

Times are ms from **T0**, the moment the screen has landed (the wipe ended, or the page painted). All durations are in `lib/motion/beats.ts` (section 11) and nowhere else.

## 1. Hard constraints (D-038 to D-040, all testable)

1. Two different numbers never overlap mid-transition. The outgoing figure leaves before the incoming slot shows anything. A count never runs while another count runs on the same screen.
2. Every settled frame is a legal screenshot: tone, sign, unit, and "Powered by CoinGecko API" (`lib/content/attribution.ts`) all visible.
3. A count lands exactly on the true engine value, byte-equal to the formatted string. Sign and unit show from the first frame. A tap jumps to the final value.
4. Reduced motion has a full path: no animation, final values only (section 9).
5. Flat color only. Animate `transform` and `opacity` only. No blur, gradient, shadow, `clip-path`, no overshoot, no bounce.
6. The reader drives. No auto-advance, no Autoplay switch, no sound. Content inside a screen may stage itself in; nothing replaces the screen on its own.
7. Every number shown is the real engine value with its provenance in Method (unchanged from `docs/design/slides.md` section 7).

## 2. Persistent layers

Three layers never unmount while the report is on screen. Each move starts from the previous move's end state.

| Layer | Owns | Never does |
| --- | --- | --- |
| Band | Ambient drift, two tones (section 4.9) | Reset on a slide change |
| Stage | The phone-ratio frame, progress segments, footer (Attribution, Method), end row | Remount per slide |
| Screen | One slide body, mounted with `key=slide.id` inside the stage | Draw outside the stage |

`StoryShell` stops remounting the whole shell. Only the Screen layer swaps (today `StoryShell.tsx:216-224` remounts the body; the cut).
The same Band and Stage frame also host Landing, Loading, Error, not-found and Share, so they live outside `StoryShell` (`components/stage/`).
The progress segment of the current slide fills on arrival (`scaleX 0 to 1`, 240 ms, C), instead of snapping (`StoryShell.tsx:171-176`).

## 3. Layout

### 3.1 At 1280x800 (D-040)
- Stage is centered on both axes. Height = `min(100dvh - 64px, 900px)`. Width = height x 9/16 (736 x 414 at 800 tall). C.
- Below 768 px wide the stage is the viewport, full bleed.
- Band fills the window behind the stage. The stage is opaque paper (or ink on inverted slides).
- Previous and Next are plain text buttons 24 px outside the stage edges, 44 px targets, vertically centered. Today they sit in the header (`StoryShell.tsx:181-200`) and the shell is pinned left (`:149`, `:158`; lane 29 finding 2).
- On the last slide Next reads "Replay". It is never a disabled word.

### 3.2 At 375x812 and down to 375x667
- Stage layout, top to bottom: header 48 (progress segments, 44 px targets), body (flex 1), footer 56 (Attribution, Method).
- **Decision: scroll, never shrink, never crop** (lane 29 finding 3). Type scale stays fixed.
- The footer is outside the scroll area. The source line moves into the Method drawer's first line.
- If the body overflows, it scrolls and shows a cue: a flat 11 px label "More" with a down triangle, bottom-center, 44 px above the footer. It fades (opacity, 160 ms) when the body is scrolled to the end or has no overflow. The cue is a real element, not a gradient.
- Slides are written to fit 375x812 without the cue. The cue is the fallback for 375x667 and long graveyard lists.
- Band at this width: the header and footer zones are transparent over the Band, so the Band reads as a frame. The body zone is opaque.
- The Share row is above the fold on the card slide (section 6, slide 7).
- First slide only: a "Tap to continue" hint fades in at T0 + 3,000 ms and goes for good after the first advance (flag in `localStorage` inside try/catch). C. Fixes lane 29 finding 15 without chrome.
- `ConnectChip` (`ReportRunner.tsx:130`, fixed top-left, z-30) must not cover the progress segments. It moves into the Method drawer on the report route. C.

## 4. Pattern library (lane 28's nine)

Curves: `E_IO = cubic-bezier(0.65, 0, 0.35, 1)`, `E_OUT = cubic-bezier(0.16, 1, 0.3, 1)`, `E_IN = cubic-bezier(0.55, 0, 1, 0.45)`, `E_FACE = cubic-bezier(0, 0.55, 0.45, 1)`. All are I.

### 4.1 Count to value (g-1)
- Since D-094 (one tap), hero numbers (`WrappedHero`, `HeroNumber`) do not count: they render the final string. The curve below applies to the other counts.
- Curve: `lib/motion/count-curve.ts` (lane 33). Hold at zero 0 to 240 (M). Near-linear steps 240 to 1,460 (M). Ease-out over the last 300, no overshoot (M, easing I). Lands exactly at 1,760 (M, spot-checked: 20 at 1,760).
- Property: text content only. No transform. The slot keeps its final width (`phase: 'idle'` text is already final at opacity 0).
- Caption fades in at T0 + 2,140, 400 ms, `linear` opacity (M).
- Settled: the final string. Reduced motion: the final string at first paint, no hold.
- A true zero is shown without a count. Money counts in its own format ("$0.0K" to "$5.7K").

### 4.2 Rim hold (g-4)
- Two concentric flat frames (radius 0, `rule` color, 2 px) around a title block. They breathe `scale 1 to 1.03`, 4,000 ms alternate, `cubic-bezier(0.45, 0, 0.55, 1)`. The 4 s period is I.
- Property: transform. Hold length is the reader's: it lasts until the next tap. g-4's 2,800 ms hold (M) only sets how long the title stays alone before the next beat stages in.
- Settled and reduced motion: frames static at scale 1.

### 4.3 Wipe up (g-4)
- 400 ms (M), `E_IO` (I). Both screens move together, flat horizontal seam. Details in section 5.
- Property: `translateY` on both screens.

### 4.4 Turn reveal (g-6)
- Hold 120 (M). Turn to edge 120 to 480, 360 ms, `E_IN` (M, I). Turn to face 480 to 960, 480 ms, `E_FACE` (M, I). Face fade 600 ms from 480. Label fade 240 ms.
- Property: `rotateY` on the card, `perspective: 1200px` on its parent (static), `backface-visibility: hidden`, plus opacity. The back is a flat ink block.
- Settled: the face at `rotateY(0)`. Reduced motion: the face, no turn.

### 4.5 Open in halves (g-2)
- Two flat panels cover the figure. They move `translateX(-100%)` and `translateX(100%)`, 700 ms (M), `E_IO` (I).
- Arrive with the screen. Hold 900 ms (C: g-2 shows about 3 s, too slow for a reader-driven deck). The seam pulses opacity 0.6 to 1, 900 ms, once.
- Settled: panels gone (off stage, `visibility: hidden` after the end). Reduced motion: no panels.

### 4.6 Staged text (g-3, g-4)
- Opacity 0 to 1 and `translateY(12px)` to 0, 320 ms, `E_OUT`. Captions use opacity only, 400 ms (M).
- Stagger step 250 ms for lists (M, g-3 about 250). Headline fade 200 ms (M, g-4).
- Settled: opacity 1, no transform. Reduced motion: same, no transition.

### 4.7 Ripple (g-8)
- A flat square outline (2 px, `rule` color on paper, `#3A3834` on ink) at the marker. `scale 1 to 2.4`, opacity 0.5 to 0, 1,000 ms (M, about 1 s), `cubic-bezier(0, 0, 0.2, 1)`. Once, never loops.
- Settled and reduced motion: absent.

### 4.8 Focus cycle (g-3)
- One list row at opacity 1, the others at 0.7 (C; 0.7 keeps paper on ink above 7:1). The focus steps down one row every 2,500 ms (M, 2 to 3 s), 300 ms opacity change, `cubic-bezier(0.4, 0, 0.2, 1)`.
- Starts 600 ms after the last row is in. Pauses while the Method drawer is open and when the tab is hidden.
- Settled screenshot rule: a tap sets all rows to 1 and stops the cycle. Reduced motion: all rows at 1, no cycle.

### 4.9 Ambient band (g-9)
- Two stacked tone layers: paper tone (`rule` `#D8D3C8` stripes plus `ink` at 6%) and ink tone (`#3A3834` stripes plus `paper` at 6%). Three full-width stripes each, 22 vh tall. No accent in the Band.
- Drift: each stripe `translateX(-24px to 24px)`, 12,000 ms alternate, `cubic-bezier(0.45, 0, 0.55, 1)`, offsets 0, -4 s, -8 s. The slow breathing is M; the 12 s period and 24 px are C.
- Tone changes by crossfading the two layers (opacity, 400 ms, in step with the wipe). When the incoming slide is `inverted`, the ink tone fades in.
- Settled and reduced motion: stripes static, paper tone.

## 5. Hand-off between screens

- Move: wipe up, 400 ms, `E_IO`. Outgoing: `translateY(0 to -100%)`. Incoming: `translateY(100% to 0)`. Both move together; the seam stays flat. The Stage, Band and footer do not move.
- Paper screens are opaque inside the stage. Ink screens bring their own ink background, so the seam is visible (lane 28).
- The incoming screen arrives with its number slot empty (nothing painted, width reserved). Its text is also unpainted. It carries only its background and the header label. Then T0 starts and the beats run.
- The outgoing screen stays fully settled while it leaves. If it was mid-beat, it is jumped to settled in the same frame the wipe starts. So two different numbers can never overlap (rule 1).
- `will-change: transform` is set on both screens for the 400 ms only.

### 5.1 Interrupts (one tap, D-094; supersedes the two-step tap of D-040)
- **One tap moves on.** A tap, Space, Enter or ArrowRight settles the current screen and advances in the same gesture (`StoryShell.forward()`). It does not matter whether beats are still running (counts, staged text, halves): the screen is marked settled and the wipe starts. There is no "first tap settles, next tap advances".
- **The quiz keeps its gate** (`WAITS_FOR_ANSWER`). An unanswered quiz would be skipped without its reveal, so on the quiz the first press reveals and the next press moves on. Under reduced motion the quiz mounts settled and one press moves on.
- **Heroes never count up.** `WrappedHero` and `HeroNumber` render the final string from the first frame they show (landing at reveal, 400 ms, `LAND_MS` 120). No hero ever shows a zero or a partial number. Section 4.1 still applies to non-hero counts.
- **Tap during a wipe**: the press is queued, not dropped. Never more than one move is queued.
- **Swipe, Previous/Next buttons, progress segment, End, Home**: always move. A running wipe finishes in one frame first.
- Taps on `a, button, input, summary` keep their own click.
- Settling sets `data-settled="true"` (and `data-slide-key`) on `[data-testid="slide-body"]`. CSS rule: `[data-settled="true"] [data-m] { animation: none; transition: none; opacity: 1; transform: none; }`. Counts read the same flag through `settle()` from `useCountTo`.
- **`?still=1`** on the page URL forces the reduced-motion path for that page view (`components/stage/use-motion-preference.ts`; not persisted), so every screen is final at first paint, for screenshots and captures. The OS `prefers-reduced-motion` setting is untouched and still wins.
- Tests: `tests/components/stage/one-tap.test.tsx`.

### 5.2 Back and keyboard
- Back (ArrowLeft, left 35% tap, Previous, a lower progress segment): the wipe runs down. Outgoing `translateY(0 to 100%)`, incoming `translateY(-100% to 0)`. 400 ms.
- A screen already seen mounts settled: no recount, no staging (C). "Replay" clears the seen set, so counts run again.
- A progress segment two or more away wipes once, in the direction of travel. It never plays the screens between.
- Keys are unchanged (`slides.md` section 1): ArrowRight, Space, Enter, ArrowLeft, Home, End, `i`. On the last slide, ArrowRight moves focus to the end row's first action (`StoryShell.tsx:94-97`).
- Focus moves to the Screen heading after each wipe ends. The live region text stays (`StoryShell.tsx:258`).

## 6. Per-screen choreography

Columns: t is ms from T0. "Holds" lists what stays put. Every screen starts with the common beats **K**: t 0 header label opacity (200), t 60 header rule `scaleX 0 to 1` (240, `E_OUT`). Both are existing `m-settle` and `m-draw-rule` behavior (`SlideFrame.tsx`).
Deck order is `components/slides/Deck.tsx` order: intro, totals, trades, graveyard, what-if, percentile (hidden by D-036, specified for when it returns), card. Empty slides are skipped (`slides.md` section 1).

### Landing (`/`)
Reference: g-4 headline, then CTA. Product angle: show it is one paste away and that the numbers are real.
| t | Moves | Holds |
| --- | --- | --- |
| 0 | Band drifts. Nav fades (200) | Everything else empty |
| 120 | "Your Solana" line staged (320) | |
| 280 | "year." accent block `scaleX 0 to 1`, origin left (280, `E_IO`), word staged on top | Block is the one accent |
| 560 | Sub line staged | |
| 760 | Form staged (320) | Focus stays out of the field until tap |
| 1,200 | One sample line fades (400): the example wallet's real hero figure with its wallet name | Taken from the baked demo report (provenance in its title attribute) |
Settled: all of the above plus footer Attribution. Fixes lane 29 finding 13 by showing a sample before the user pastes. C for the sample line.

### Loading (`ReportRunner` loading, `states.tsx:88`)
Reference: g-4 rim hold. Product angle: the five stages are real work; show the true one.
| t | Moves | Holds |
| --- | --- | --- |
| 0 to 300 | Nothing (no flash if the report is baked or fast) | |
| 300 | Rim hold frames fade in (240). Stage line staged | |
| per stage | The line swaps by `translateY(8px to 0)` plus opacity, 240 ms. A flat bar steps `scaleX` by one fifth, 300 ms | The old line is gone before the new one shows |
| done | Wipe up into slide 1 (the loading screen is the outgoing screen) | |
Settled: the current true stage line, bar at its step, "Powered by CoinGecko API". The line "Comparing you with N wallets..." (`lib/slides/copy.ts` about :121) must go while the rank is hidden (D-036). Error state: staged text once, two actions, no loop.

### 1 Intro
Reference: g-4 headline, rim hold, then the line. Product angle: a title moment, then the one fact worth tapping for (lane 29 finding 4).
| t | Moves | Holds |
| --- | --- | --- |
| K | Label, rule | |
| 120 | Title staged: "Your year on Solana" (headline, new copy constant) with the rim frames behind it | Frames breathe |
| 520 | Period and Wallet rows staged, 250 apart | |
| 1,100 | Teaser staged, first clause (320) | |
| 1,500 | Dead clause staged; its accent block `scaleX 0 to 1` (280) | Title stays on screen |
| 3,000 | "Tap to continue" hint (first visit) | |
Settled: title, rows, full teaser, hint on first visit. No count on this screen. The teaser keeps the missed figure as text (D-037). Nothing replaces the title.

### 2 Totals
Reference: g-1. Product angle: the big number, then what sits under it, one beat at a time (lane 29 note: secondary numbers must not land together).
| t | Moves | Holds |
| --- | --- | --- |
| K | Label, rule | Slot empty during the wipe |
| 0 | Slot shows "0" in final format | Zero holds to 240 |
| 240 to 1,760 | Trade count counts (4.1) | Nothing else moves |
| 2,140 | Hero caption fades (400) | |
| 2,540 | Spec rows (Tokens, Volume, Top token) staged, 250 apart | |
| 3,290 | Busiest line and extra lines staged (opacity) | |
Settled: count at its true value, caption, rows, lines.

### 3 Trades (best and toughest)
Reference: g-1 for the best, then a quiet second beat. Product angle: the win and the loss are two moments, not one table (lane 29).
| t | Moves | Holds |
| --- | --- | --- |
| K | Label, rule | |
| 0 | Best caption staged; slot shows "▲ $0.0K" with the glyph at final size | Zero holds to 240 |
| 240 to 1,760 | Best figure counts, accent block behind it static | |
| 2,260 | Toughest label fades (240). Toughest figure staged smaller (headline size), final, no count, `▼`, loss tone | Best figure is already final |
| 2,900 | Detail lines staged | |
Settled: both figures with sign, tone and unit. If one side is missing, the second beat is skipped. No stamp, no bounce (lane 28: the loss slide never bounces; v1 `m-stamp` is retired). The glyph at 0.45em (`HeroNumber.tsx:70`) is too small (lane 29 finding 7): raise to 0.6em, owned by the hero lane.

### 4 Graveyard (inverted)
Reference: g-3 list with focus cycle, g-1 count. Product angle: death dates are the story. One sentence, not three (lane 29 finding 5).
| t | Moves | Holds |
| --- | --- | --- |
| K | Label (paper on ink), rule `#3A3834` | Ink seam from the wipe |
| 0 | "0 of 25" in final format ("of 25" static) | |
| 240 to 1,760 | N counts. Small N steps through every integer | "of 25" never moves |
| 2,140 | One sentence fades (400), chosen: same-day line first, else the first cross-reference | The rest move to Method |
| 2,540 + 250 i | Rows staged one by one, up to 6 | |
| last + 600 | Focus cycle starts (4.8) | |
Settled: hero, one sentence, all rows at 1. Fixes finding 8 (split header) by keeping "N of 25" as one string. The count parses "N of M" and counts N only.

### 5 What if
Reference: g-2. Product angle: the reveal is the product. No guess-before-reveal (D-040).
| t | Moves | Holds |
| --- | --- | --- |
| K | Label, rule | Halves cover the figure; the final figure is already in the DOM |
| 120 | Caption "Left behind" or "Loss avoided" staged above the halves | |
| 900 | Halves open (4.5), 700 | The figure is final and never counts |
| 1,800 | Hero sentence staged | |
| 2,050 | First item row staged | |
| 2,300 + 250 i | Compact SOL label, then its three rows | |
Settled: figure, caption, sentence, row, SOL rows, no panels. One precision per figure (finding 6): the figure and its row use the same unit; the SOL section is labelled as a different comparison. No new numbers.

### 6 Percentile (hidden, D-036)
Reference: g-8 plus g-1. Product angle: bars show the sample; the count is the rank.
| t | Moves | Holds |
| --- | --- | --- |
| K | Label, rule | |
| 300 + 60 i | Bars `scaleX 0 to 1`, origin left (320) | |
| 240 to 1,760 | "Top N%" counts N, "Top" and "%" static from frame 1 | Bars already full |
| 1,800 | "You" marker staged (opacity, `translateY(8px)`), then ripple (4.7) | No overshoot |
| 2,140 | Caption fades (400) | |
Settled: bars, final rank, marker, method line.

### 7 Card (inverted) and the finale
Reference: g-6. Product angle: the card is the payoff and Share is the next thing the thumb reaches.
| t | Moves | Holds |
| --- | --- | --- |
| 0 | Card back (flat ink block) in place | Hold 120 |
| 120 | Turn to edge (360) | |
| 480 | Turn to face (480). Face fades in (600) | |
| 720 | Label fades (240) | |
| 1,800 | Share row staged (200 fade, `translateY(8px)`) | Face stays |
| 2,200 | **Finale**: end row staged (200): Watch again, Try another wallet (lane 30, `f771e0b`, `StoryShell.tsx:226-244`) | |
Settled: face, Share row, end row, Attribution. The card face is a DOM render of `lib/card/model.ts` at 4:5, 327 px wide (C; the OG image stays 1200x630). It must show the same figures and moment as the OG image (lane 29 finding 12: "swaps" and "+$5.8K" against "trades" and "$5.2K" is a copy bug for the copy lane).
- Face height = `min(409px, 100dvh - 310px)`. 310 was measured in the browser by lane V4 (Dec 3). The planned 262 left Share behind the end row at 667 and 800. At 812 it is 409. At 667 it is 357, and the face hides its extra rows below 720 px tall. Share is always above the fold.
- Replay: wipe up to slide 1 with a fresh seen set. Try another wallet: route change to `/` (a cut; Landing stages in).
- Share success: ripple (4.7) on the button and its label swaps to "Copied" (finding 11).

### Share page `/s/{id}`
Reference: g-6 at 60% speed, then one action. Product angle: a stranger sees the card, then one door.
| t | Moves | Holds |
| --- | --- | --- |
| 0 | Back face (ink block), box reserves 1200:630 | CLS 0 |
| 200 | Turn to edge (600) | Waits for `img.decode()` before starting |
| 800 | Turn to face (800) | |
| 2,300 | "Make yours" staged (240) | |
| 2,500 | "See a demo" staged | |
Settled: the OG image, both actions, Attribution. The turn is CSS only; this route needs no JS library (D-040 lists it as allowed, not required). The card is small on this page (finding 11): raise its max width from 640 to 960 at 1280 (C).

### Not found (`app/not-found.tsx`, new in lane 31)
Reference: g-9, calm. Product angle: a dead end that still looks like the product.
| t | Moves | Holds |
| --- | --- | --- |
| 0 | Band drifts | |
| 120 | "That page is gone." staged | |
| 440 | One action "Back to your year" staged | |
Settled: line and action. `app/s/[shareId]/not-found.tsx` ("That card is gone.") follows the same two beats.

## 7. Copy and data fixes that the choreography needs (lane 29 findings 4 to 6, 12, 16)

- The missed sale appears on the intro teaser (hook), the What if figure (payoff) and the card (the summary people post), and nowhere else. D-042 keeps D-037: the card moment stays the missed hero (`view-model.ts:962-968`), so the card slide and the share image keep saying the same thing.
- Graveyard: one sentence on screen (4 Graveyard). The other sentences stay in Method.
- "to today" in the window strings (`view-model.ts:295-296`, `310-315`) becomes the report's real end date. A static report cannot say "today".
- No number is invented, rounded differently or reworded. Each keeps its engine value and provenance.

## 8. Library and the one count hook

- `motion@14.14.0`, exact, no caret (verified on the registry; published 2026-11-13). Lane 33 adds it.
- `components/motion/MotionRoot.tsx` wraps `LazyMotion features={domAnimation}` and `MotionConfig reducedMotion="user"`. It mounts around `Deck` on the report route. Use `m.*` components, never `motion.*`. It loads on the report route only. Share and not-found use CSS.
- Motion drives: the wipe (`animate` on the two screens) and the count timer. Everything else is CSS keyframes and transitions on transform and opacity, in `lib/motion/motion.css`.
- **The one count hook: `useCountTo({ target, format, active, reducedMotion? })`** in `lib/motion/use-count-to.ts`, curve in `lib/motion/count-curve.ts` (lane 33). It returns `{ text, phase, settle }`, with `phase` one of `idle`, `counting`, `settled`.
- Contract the tests pin:
  1. `idle`: `text` is already the final string (width reserved; the slot is at opacity 0 during the wipe in).
  2. At 0 to 240 ms in `counting`: zero in the final format, with sign and unit.
  3. Monotonic and never above the target on any frame.
  4. At 1,760 ms and after: byte-equal to the target string.
  5. `settle()`: `settled` and the final string on the next render. Idempotent.
  6. `reducedMotion` or OS reduced motion: `settled` from the first render, no timer started.
  7. Unmount cancels the timer.
  8. A true zero never counts.
- `lib/motion/use-count-up.ts`, `count-up.tsx` and `count-format.ts` easing (v1, ease-out-cubic, `shouldCount` > 2) are deleted once no component imports them.

## 9. Reduced motion

- OS `prefers-reduced-motion` always wins. The in-app toggle ("Motion: On/Off", in the Method drawer) stores `sw:reduce-motion` in `localStorage` inside try/catch. When the OS says reduce, the toggle shows "Off by your device" and is disabled.
- Path: no wipe (a cut, 0 ms), counts final from the first paint, no staging, no halves, no turn, no ripple, no focus cycle, Band static. Every screen mounts settled.
- The global CSS kill (`app/globals.css:154-162`) stays as the safety net. Do not rely on it alone: the hook and `MotionConfig` handle the JS side.
- Finger-follow drag is second pass only (D-040). Not in v2 lanes.

## 10. Performance

- No layout animation: nothing animates `width`, `height`, `top`, `left`, `margin`, `padding`, `clip-path`. Bars use `scaleX`. Accent blocks use `scaleX`.
- `will-change`: Band stripes only (permanent, 6 elements at most). Screens during the wipe only (set at start, removed at end). Nowhere else.
- CLS 0: count slots reserve the final width (`idle` text). The card box and the share image box reserve their aspect ratio. Staged text uses `transform`, so its box never moves.
- Fonts: Bricolage preloaded (existing); no swap shift on the display figure.
- Low-end phones (C): if five frames in a row exceed 50 ms during the first wipe, or `navigator.hardwareConcurrency <= 4` and `deviceMemory <= 2`, set `data-perf="low"` on the Stage. It pauses the Band and rim hold (static), halves stagger steps (125 ms), skips the ripple. The wipe, the count and settle-on-tap stay: they are the identity.
- Bundle: `motion` plus `domAnimation` is about 34 KB gz (lane 28), on the report route only.

## 11. Acceptance checks

1. **One timing source.** `lib/motion/beats.ts` holds every t and duration from section 6 as constants, keyed by screen. Components read it. A unit test pins each constant to this file's table.
2. **Frame check** (lane 34, `scripts/frame-check/`): record the local build (`pnpm build && pnpm start`, never `dev`) through CDP screencast at 25 fps. Per screen: load, tap through, and compare each beat's start and end per region against `beats.ts` within **+/-80 ms** (two frames). Also read the frame-rate stats: no gap over 80 ms during a wipe on the dev laptop.
3. **Screenshot loop** at 375x812, 375x667 and 1280x800, after settle (tap once) and at wipe midpoint (200 ms). Per frame, check: tone, sign, unit, attribution, nothing cut by the footer, Share above the fold on slide 7, no two figures at once.
4. **Reduced motion run**: the OS flag on, every screen settled on first paint, same screenshots as the settled ones.
5. **Gate** (separate): `pnpm typecheck` and `pnpm test`, each reported with `pwd` and branch of the same command.
6. Unit tests each lane adds are in section 12's lane table.
7. The demo video waits for cube's sign-off on the settled frames and the frame check (D-041). No video work in these lanes.

## 12. Implementation lanes, files and order

Order: lane 31 (in flight: `HeroNumber.tsx`, `view-model.ts`, `LandingForm.tsx`, `app/not-found.tsx`, share OG image `lib/api/share-card.ts`) lands first. Lanes 33 and 34 (foundation, in flight) add the library, `MotionRoot`, the count curve and hook, and the frame tool. They edit no slide component.
Then **V1** alone and quickly (first commit is the interface), then V2 to V6 in parallel, then V7.

| Lane | Owns (no other lane edits these) | Needs | Tests it adds |
| --- | --- | --- | --- |
| **V1 shell-stage-wipe** (first) | `components/stage/*` (new: `Stage`, `Band`, `SettleProvider`, `use-settle.ts`), `components/slides/StoryShell.tsx`, `AttributionLink.tsx`, `components/slides/ReportRunner.tsx`, `ProvenanceDrawer.tsx` (motion toggle, source line), `lib/motion/beats.ts`, `lib/motion/motion.css`, `lib/motion/delays.ts`, `app/globals.css` (motion block only) | 31, 33 | wipe both directions, interrupt rules (tap mid-wipe, second tap), seen-set, keys, scroll cue, reduced-motion cut, `data-settled` rule |
| **V2 hero-and-slides-a** | `components/slides/HeroNumber.tsx` (after 31), `SlideFrame.tsx`, `IntroSlide.tsx`, `TotalsSlide.tsx`, `TradesSlide.tsx` | V1 interface, 31, 33 | hero uses `useCountTo`, glyph size, trades second beat, "0" in final format |
| **V3 slides-b** | `GraveyardSlide.tsx`, `WhatIfSlide.tsx` (after 31), `PercentileSlide.tsx`, `components/slides/Halves.tsx` (new), `lib/motion/use-focus-cycle.ts` (new) | V1 interface, V2 `HeroNumber` API | halves open, cycle steps and stops on settle, "N of M" count |
| **V4 card-finale-share** | `CardSlide.tsx`, `ShareActions.tsx`, `components/slides/CardFace.tsx` and `TurnReveal.tsx` (new), `EndRow.tsx` (new; V1 imports it), `app/s/[shareId]/page.tsx`, `ShareReveal.tsx` (new), `lib/api/share-card.ts` and `app/s/[shareId]/*image*` (after 31) | V1 interface, 31 | turn timings, face equals model, Share above the fold at 667, `img.decode` wait |
| **V5 landing-loading-routes** | `components/landing/*`, `LandingForm.tsx` (after 31), `components/slides/states.tsx`, `app/page.tsx`, `app/not-found.tsx` (after 31), `app/s/[shareId]/not-found.tsx` | V1 `Stage` and `Band` | landing beats, loading stage swap, 300 ms no-flash, error state |
| **V6 copy-and-view-model** | `lib/slides/view-model.ts`, `lib/slides/copy.ts`, `lib/card/model.ts` (all after 31), `docs/content/slides-copy.md` | 31 | one-fact rule, one graveyard sentence, window string, title constant, loading lines |
| **V7 verify** (last) | `scripts/frame-check/beats-manifest.ts` glue, `tests/e2e/*` if any | all | the frame check and screenshot loop of section 11 |

Interface V2 to V6 code against, frozen by V1's first commit: `<Stage inverted? band?>`, `useSettled(): boolean` and `useSettleSignal(): number` from `components/stage/use-settle.ts`, `beats.ts` exports per screen, and the `data-m` attribute plus `data-settled` CSS rule. `HeroNumber` takes `active` from `useSettled()`'s sibling `useScreenActive()` (false during the wipe in, true at T0).

## 13. Choices without a source (C), for cube to overrule

Stage sizing rule at 1280. Scroll over shrink at 375, the "More" cue and footer layout. Band tone values, stripe count, 12 s and 24 px drift. Wipe direction on back. Seen screens mount settled. (One tap settles and advances: decided in D-094, no longer a choice without a source.) Halves hold 900 ms. Row dim 0.7. Intro title copy and rim frames on the intro. "Tap to continue" hint. `ConnectChip` into the drawer. 4:5 card face as DOM. Share image width 960. Landing sample line. Low-end rule. Progress fill 240 ms. All eases are I, not read from code.

## 14. Known conflicts this file resolves

- `slides.md` section 1 said "no count-up" under reduced motion and cuts for transitions; D-039 and D-040 overrule. Marked there.
- `StoryShell.tsx:149,158` pins a 520 px left column; `slides.md` says centered. This file follows `slides.md` and D-040.
- `slides.md` section 2 slide 7 expects the OG image as the card preview; code renders text. Resolved by 4:5 DOM face (C).
- v1 `lib/motion/count-format.ts` easing (ease-out-cubic, 400 to 700 ms) disagrees with g-1 (near-linear, 1,760). Lane 33's curve wins.
- `TradesSlide` counts both figures at once (default `count`); rule 1 forbids it. V2 fixes.
