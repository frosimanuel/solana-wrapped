# Transitions: the screen-to-screen hand-off (lane S3, 2026-12-04)

Status: design and engineering spec. No repo code changed. Inputs: VISION 2026-12-04 16:40 (focus on transitions),
D-047, D-048, D-051, D-053; `wrapped-visual-2-motion.md` section 4, `wrapped-motion-study.md` section 5.1,
`wrapped-direction.md` section 6, `v2-exit-timing.md`; code read: `components/stage/*`, `lib/motion/*`,
`StoryShell.tsx`, `Deck.tsx`, `Halves.tsx`, `components/kit/*`, `WrappedHero.tsx`. S2's `docs/design/story-arc.md` did
not exist when this was written, so the pairing table (section 3) uses roles; the orchestrator maps it onto S2's arc.
Wherever the file says "the genre" it means the music-streaming year-in-review we studied. No reference media is copied.

## 0. Facts from the code that shape every choice

1. **Timing today** (`lib/motion/beats.ts`): exit 280 ms (16 px), candle flood 650 ms, `floodTotalMs` 930 = the next
   screen's T0. Beat clock (`lib/motion/phases.ts`): setup 0, beat 900, reveal 1,800, settled 3,400, all from T0.
2. **Who runs what.** `StoryShell` keeps the leaving screen alive as `outgoing` (a second React render of its children,
   `inert`, settled) and runs `runWipe()` (`components/stage/wipe.ts`): one WAAPI animation on the outgoing node, its
   `onfinish` is T0. The flood itself is CSS keyframes in `Backdrop` (`.sw-candle`), started in the same commit.
   `SettleProvider active={outgoing === null}` is the T0 gate; `use-beat` and the CSS `data-run` gate read it.
3. **Pause gap (existing bug, outside this lane).** `[data-paused] * { animation-play-state: paused }` stops the CSS
   candles but not the WAAPI exit in `runWipe`, and the 930 ms `onfinish` fires on its own. So a hold, or a hidden tab,
   during a flood freezes the candles while T0 still arrives; the flood element is then removed mid-cover (a snap).
   The kernel in section 2 fixes this by pausing every transition animation through one handle.
4. **`motion@14.14.0` is in `package.json` but nothing imports it** (`MotionRoot.tsx` says "Not mounted anywhere yet").
   Checked against the Motion docs (Context7, `/websites/motion_dev`): `LazyMotion` + `domAnimation` adds about 18 KB
   (5 KB base), `domMax` about 28 KB, and **`layoutId` / layout animations need `domMax`**. `useAnimate` mini is 3.3 KB
   and WAAPI-only. D-048's budget is 8 KB gz total. Decision: **the transition kernel uses native WAAPI (`Element.animate`)
   and no `motion` import.** `layoutId` is rejected: +28 KB, and it measures and tweens with transforms and scale
   correction on the main thread, which is what our hand-written FLIP does for about 1 KB. (Motion's layout animations do
   use `transform`, so the compositor claim holds; the cost is bytes, not frames.)
5. **Layers today in a transition:** the Backdrop forms (3 masked layers on slow loops), the boiling grain
   (`mix-blend-mode: multiply`, `will-change: transform`, always on), the 14 candles, the outgoing node. That is already
   at the D-048 ceiling (at most 2 full-screen animating layers plus at most 40 small ones). New transitions must not
   add a full-screen layer: see risk 1.
6. **A hero's size is not a number we can copy.** `.type-hero` is sized by a container query unit from `--hero-chars`
   inside `containerType: inline-size` (`WrappedHero.tsx`). A clone moved out of its container changes size. The kernel
   therefore copies `getComputedStyle().fontSize` in px (section 2.4).

## 1. Catalogue: 12 transition types

Shared rules for all of them (D-048): `transform` and `opacity` only (plus `stroke-dashoffset`); no blur, overshoot or
bounce; exit before enter, so two different numbers are never on screen together (the carried number is the same
number, so it is the one allowed exception); `will-change` only while running; everything WAAPI so one handle can pause,
finish or reverse it. "Layers" counts animating compositor layers beyond what already runs. "JS" is the per-run main
thread cost, not bytes (bytes are in section 5).

Columns: **Reads** (how it feels) / **Build** / **Cost** / **Reduced motion** / **Hold, hidden tab** / **T0** / **Prev**.

### T1. Candle flood (exists, stays the fallback for every pair)
- **Reads:** a market surging in; the brand motion.
- **Build:** 14 CSS candles in `Backdrop`; exit 280 ms via WAAPI on the outgoing node. Port the exit and the clock onto
  the kernel runner so one handle controls both.
- **Cost:** 14 layers (small) plus 14 wick spans; JS about 0.3 ms (one `animate`). GPU: fine today.
- **RM:** cut (no flood); the 150 ms crossfade of `SHARED.reducedFadeMs` is the alternative (T13 below).
- **Pause:** candles pause via the CSS rule; the exit and the clock pause through the kernel handle (fixes fact 3).
- **T0:** end of flood, 930 ms.
- **Prev:** flood runs downward from the top (D-042, kept).

### T2. Shape grows into the next field ("grow")
- **Reads:** the ring, comet or blob on the leaving screen swells until it is the next screen's color. The shape becomes
  the field, so the hand-off is a shape, not a cut.
- **Build:** one disc `div` in the Backdrop (below the grain), painted in the next field color, `transform: scale()` from
  the source shape's rect to a scale that covers the viewport diagonal (`hypot(vw, vh) / diameter`). Origin is the carried
  shape's center, measured at start. Exit of the other content runs first (280 ms), then the grow (500 to 600 ms,
  `EASE.io`). A flat disc at final size, scaled down at start (never raster-scale up a small texture).
- **Cost:** 1 full-screen layer for about 600 ms (the disc). Needs the flood's slot, so flood is not also running.
  JS about 0.2 ms.
- **RM:** cut or crossfade. **Pause:** WAAPI handle pauses it. **T0:** disc at 100% cover, about 880 ms.
- **Prev:** flood back (a shrinking disc needs a target shape that Prev's incoming screen may not expose in the same place).

### T3. Iris from the carried element
- **Reads:** a circle opens (or closes) at a specific point, usually a number or token, and the next screen is inside it.
  The genre's "hole" device.
- **Build:** the same disc as T2 but the disc is the **old** field in an inverted direction: the next field sits under, a
  disc of the **outgoing** field with the cutout is hard in CSS. Cheaper and identical to read: grow the **new** field
  as a disc from the element (T2 with `origin = element center`). `clip-path: circle()` is not compositor-driven in
  most engines (D-048 allows clip-path but it paints on the main thread each frame), so we do not use it. Difference from
  T2: the origin is a text or token, the exit leaves that element in place and the iris closes over it last.
- **Cost / RM / pause / T0 / Prev:** as T2.

### T4. Shape carried and morphing ("carry")
- **Reads:** a kit shape stays on screen and changes role: the ring stack from Totals slides to a new corner and
  turns into the comet of the next screen; colors change story to story (the genre carries ribbons the same way).
- **Build:** no path morph (not compositor). Two instances of kit shapes exist (the outgoing one and the incoming one,
  both already in the DOM). The overlay holds a clone of the outgoing shape; FLIP translate + rotate + scale to the
  incoming shape's rect while the two crossfade by opacity at the midpoint, the field flood running behind it.
- **Cost:** 2 small layers (SVG, flat, cheap to composite). JS 0.4 ms.
- **RM:** the incoming screen's shape simply appears settled. **Pause:** handle. **T0:** landing (about 700 ms).
- **Prev:** mirror (roles swapped, same keyframes), because both endpoints exist.

### T5. Number flies into the next hero ("fly-text")
- **Reads:** the big figure of one screen lifts off and lands as the next screen's hero (or a number the next screen
  shows smaller). The strongest single hand-off a Wrapped story can have.
- **Build:** FLIP on a clone (section 2.4): the clone is created from the live source before the swap, placed in the
  overlay, rendered at the larger of the two font sizes and animated down by `scale`. The flood is shortened and runs
  behind it. The clone has two stacked copies (outgoing ink, incoming ink) that crossfade at the instant the candle
  under the clone's center has covered it (`candleDelayMs` of its column), so the glyphs are never light on yellow.
  The receiving hero is kept hidden (opacity) until landing, then swapped for the clone in one frame at the same pixel.
- **Cost:** 2 text layers, one `animate` each; main thread: 1 forced layout read (two rects) plus a clone. JS about 1 ms.
- **RM:** none, the hero just shows (the screen mounts settled). **Pause:** handle. **T0:** landing, about 780 ms
  (150 ms earlier than the flood).
- **Prev:** mirror: the later screen's hero flies back to the earlier screen's slot. Both endpoints exist.

### T6. Token flies into a tombstone or chip slot ("fly-token")
- **Reads:** the token chip (symbol, logo) from the trades or the totals screen drops into the matching tombstone, or
  the What if card. It answers "the one that hurt" with an object, not words.
- **Build:** T5's FLIP with a DOM clone of the chip (logo image already decoded because it is on screen), plus the
  tombstone's `clip-path` top (static, not animated). Only moves when the token on both screens has the same mint.
- **Cost:** 1 to 2 small layers. JS about 1 ms. **RM/pause/T0/Prev:** as T5.

### T7. Zoom through a ring or a letter ("zoom")
- **Reads:** the camera dives through the hole of a ring (or the counter of a zero) into the next screen.
- **Build:** an SVG donut (evenodd) in the outgoing field's color, over the new field in the Backdrop. It scales about
  12 to 16 times from the hole center until the hole exceeds the viewport, while the donut fades out in the last 20%.
  The next screen scales 0.92 to 1 and fades in. Pure transforms.
- **Cost:** 1 full-screen layer. Risk: a scaled vector is re-rasterised late, so edges look soft for a frame; mitigate by
  rendering the donut at the final (large) size and animating `scale` from small to 1 (hole starts as a ring).
  JS 0.2 ms. **RM:** crossfade. **Pause:** handle. **T0:** hole clear, about 650 ms. **Prev:** flood back.

### T8. Split doors ("doors")
- **Reads:** two panels close over the screen, then slide apart on the next one; a "reveal" device. `Halves.tsx` already
  does this inside a screen.
- **Build:** two `div` panels in the leaving field color (not clones of the content), `translateX(-100%)` to 0 over 240 ms,
  hold one frame with the seam, then out to both sides while the incoming screen is already final under them. Reuse the
  halves timings (`BEATS.whatIf.halvesMs`).
- **Cost:** 2 half-screen layers. JS 0.2 ms. **RM:** cut. **Pause:** handle. **T0:** panels clear, about 850 ms.
- **Prev:** flood back.

### T9. Stacked card push ("stack")
- **Reads:** the next screen is a card that rises over the old one, which recedes (scale 0.94, dim). Good for object
  screens (receipt, tombstone, the card).
- **Build:** the incoming body `translateY(100%)` to 0 over the outgoing node, outgoing `scale(0.94)` and opacity down.
  Exit-before-enter is kept by fading the outgoing content text to 0 in the first 160 ms and letting only its **field**
  recede; the card arrives after.
- **Cost:** 2 full-screen content layers: at the ceiling; run it with the grain boil paused (section 5).
  JS 0.2 ms. **RM:** cut. **Pause:** handle. **T0:** card at rest, about 600 ms. **Prev:** reverse (cheap: keyframes
  are symmetric) or flood back.

### T10. Ticker (odometer) between two real values ("ticker")
- **Reads:** a number rolls to the next number inside the same slot, like a split-flap.
- **Build:** a vertical strip of exactly two glyph stacks per character (old value, new value), translated on Y with
  `steps(4)` so it reads as a roll without blur (blur is banned). **It never shows an interpolated number**: the reel
  holds only the two real values. Used inside T5 when the carried value and the receiving value differ.
- **Cost:** 2 to 8 small layers (one per character). JS 0.5 ms. **RM:** direct swap. **Pause:** handle. **T0:** reel stops.
- **Prev:** reverse the strip.

### T11. Stamp slam ("stamp")
- **Reads:** the next hero hits the screen from large to size with a hard offset shadow, the Backdrop holds for a hit
  frame. Punchline moments (a 10x miss, the persona name).
- **Build:** hero `scale(1.5)` to 1 over 160 ms with an ease-in (fast), then a 2 frame hit-stop (the Backdrop
  `animation-play-state: paused` for 80 ms) and the hard shadow snaps in (`transform: translate(6px, 6px)` on a
  duplicate slab, no blur). **No bounce or recoil** (D-048): the "shake" of the genre is replaced by the hit-stop. If
  cube wants a recoil, that is a D-048 amendment.
- **Cost:** 1 text layer. JS 0.1 ms. **RM:** none. **Pause:** handle. **T0:** hero at rest, about 450 ms.
- **Prev:** flood back.

### T12. Hard cut on a beat ("cut")
- **Reads:** silence then a bang: the screen changes in one frame, usually into a contrast field, then its setup runs.
- **Build:** the exit shortened to 80 ms, then the field swaps (Backdrop `data-field`) with no motion. The one-frame
  swap is also what the reduced-motion path is, so the same code ships twice.
- **Cost:** none. **RM:** it is the RM path. **Pause:** n/a, nothing animates but the 80 ms exit (handle).
- **T0:** about 100 ms. **Prev:** cut.

### T13 (fallback, not counted). Crossfade 150 ms
The reduced-motion alternative the direction file already allows. Two opacity animations, one handle.

## 2. The hand-off contract

### 2.1 Shape of the solution
Three roles:
- **Source:** the leaving screen marks an element as a hand-off (`data-handoff-out`), with kind, id and value.
- **Target:** the arriving screen marks its receiving slot (`data-handoff-in`) with the kinds it accepts and how it lands.
- **Stage orchestrates:** `StoryShell` measures both in one layout pass, `resolveTransition()` (a pure function) picks a
  plan, the TransitionLayer runs it. Screens never run transitions; they only declare.

The contract is **DOM attributes plus typed helpers**, not a React registry. The outgoing screen is re-rendered inside
`slide-body-out` and the incoming one remounts (`key={slide.id}`), so a ref registry would be stale at the moment it is
needed; attributes survive both and are what a screenshot test can query too.

### 2.2 Types (`lib/motion/transitions/types.ts`, new)
```ts
import type { FieldName } from "@/lib/design/fields";
import type { WipeDirection } from "@/components/stage/wipe";

export type HandoffKind = "text" | "token" | "shape" | "card";

/** What a screen declares. Spread `handoffAttrs(spec)` onto the element; no runtime registry. */
export interface HandoffSpec {
  readonly id: string;                 // "hero", "worst-token", "ring"; the pair rule matches on id + kind
  readonly kind: HandoffKind;
  /** The text shown (text kind), or the token mint (token kind). Used to decide carry vs ticker vs flood. */
  readonly value?: string;
  /** For a count that may start from the carried value instead of zero. */
  readonly numeric?: number;
}

export interface Rect { readonly x: number; readonly y: number; readonly w: number; readonly h: number } // stage space

export interface CarriedStyle {
  readonly fontSizePx: number;
  readonly fontFamily: string;
  readonly fontWeight: string;
  readonly letterSpacing: string;
  readonly lineHeight: string;
  readonly color: string;
}

/** What the Stage measures from the leaving screen, in the same pass as the target. */
export interface HandoffOut extends HandoffSpec {
  readonly rect: Rect;
  readonly style: CarriedStyle | null;   // text and token only
  readonly field: FieldName;
  readonly node: HTMLElement;            // live node; the clone is made from it before the swap
}

export type LandMode = "become" | "settle-in";

/** What an arriving screen declares: the kinds it accepts and what it does on landing. */
export interface HandoffInSpec {
  readonly id: string;
  readonly accepts: readonly HandoffKind[];
  /** become: the slot is shown the frame the carried clone lands (hero already final). settle-in: the screen plays its own beat. */
  readonly land: LandMode;
}

export interface HandoffIn extends HandoffInSpec {
  readonly rect: Rect;
  readonly style: CarriedStyle | null;
  readonly node: HTMLElement;
}

export type TransitionKind =
  | "flood" | "grow" | "iris" | "carry" | "fly-text" | "fly-token"
  | "zoom" | "doors" | "stack" | "ticker" | "stamp" | "cut" | "fade";

export interface TransitionPlan {
  readonly kind: TransitionKind;
  readonly dir: WipeDirection;
  /** Exit of the leaving content, ms from start. */
  readonly exitMs: number;
  /** When the arriving screen's beat clock starts (T0), ms from start. The default is totalMs. */
  readonly t0Ms: number;
  /** Total visual length. After t0Ms only the carried clone's last frames may still run (tailMs = totalMs - t0Ms). */
  readonly totalMs: number;
  /** Animating layers this plan adds beyond the always-on ones; the budget gate reads it. */
  readonly layers: number;
  readonly handoff: { readonly out: HandoffOut; readonly into: HandoffIn } | null;
  /** Flood is always the answer when anything about the plan cannot be satisfied. */
  readonly fallback: "flood";
  /** Why this plan (or why the fallback). Shown in a data attribute for the screenshot tests. */
  readonly reason: string;
}

export interface TransitionInput {
  readonly from: string;                // slide id
  readonly to: string;
  readonly dir: WipeDirection;
  readonly outs: readonly HandoffOut[];
  readonly ins: readonly HandoffIn[];
  readonly reduced: boolean;
  readonly canAnimate: boolean;         // WAAPI present (false in jsdom)
  readonly viewport: Rect;
}

/** Pure. Same input, same plan. Exhaustively unit-tested over every slide pair (section 4). */
export function resolveTransition(input: TransitionInput): TransitionPlan;

export interface TransitionHandle {
  pause(): void;
  resume(): void;
  /** Jump to the end state now (a tap during a transition). Calls onT0 if it has not fired, then onDone. */
  finish(): void;
  /** Stop and remove every inline style it set. Never calls onDone. */
  cancel(): void;
}

export interface RunContext {
  readonly plan: TransitionPlan;
  readonly layer: HTMLElement;          // the overlay; every animated node lives here or in the Backdrop slot
  readonly outgoing: HTMLElement;
  readonly incoming: HTMLElement;
  readonly onT0: () => void;            // fires once, flips SettleProvider active
  readonly onDone: () => void;          // fires once, after the tail
}
export type TransitionRunner = (ctx: RunContext) => TransitionHandle;
```

### 2.3 Source and target helpers (zero runtime beyond attributes)
```ts
// lib/motion/transitions/handoff.ts
export function handoffAttrs(spec: HandoffSpec): Record<`data-handoff-${string}`, string>;   // out
export function receiveAttrs(spec: HandoffInSpec): Record<`data-handoff-${string}`, string>; // in
export function measureOuts(root: HTMLElement, stage: HTMLElement): readonly HandoffOut[];
export function measureIns(root: HTMLElement, stage: HTMLElement): readonly HandoffIn[];
```
A screen writes `<p className="type-hero" {...handoffAttrs({ id: "hero", kind: "text", value: hero.text, numeric: hero.countTo ?? undefined })}>` and
`WrappedHero` gains `receive?: HandoffInSpec`, spread on its wrapper. `TokenChip` and the tombstone take the same.
`WrappedHero` rule: `visible = settled || revealed || received`, where `received` comes from `useArrival()` (below), so
the hero shows at landing and is not hidden again until reveal (the existing `phase` gate would hide it).

### 2.4 The Stage orchestrates (what the kernel does, in order)
1. `goTo(next)` in `StoryShell`: **before** `setIndex`, `measureOuts(bodyRef.current, stageRef.current)` (the live source,
   with its real computed style, is still in the DOM).
2. After the commit, in the existing `useLayoutEffect([outgoing])`, `measureIns(bodyRef.current, ...)`. Reading both rects
   in one layout effect costs one forced reflow (about 0.2 ms measured scale, to be verified in the frame gate). The
   incoming hero is hidden by opacity, not `display`, so its rect is real.
3. `resolveTransition()` returns the plan. Invalid hand-offs fall back to the flood and put the reason in
   `data-transition-reason`: no source or no target, kinds not accepted, a rect with zero area, a target outside the
   viewport (the hero sits below the fold in a scrolling body at 375x667), a mismatched token mint, the dir is `back`
   for a non-mirror kind, reduced motion, no WAAPI.
4. The **clone**: `node.cloneNode(true)` placed in the TransitionLayer with `position: absolute`, the source rect, and an
   explicit inline `fontSize` set to the **larger** of the two computed sizes; the animation scales it **down** to the
   smaller one (`scale = targetPx / maxPx`). Never scale a text layer up (it blurs on iOS and on 4x throttled
   Android). Source node in `slide-body-out` gets `visibility: hidden` in the same layout effect, so exactly one copy is
   painted at start.
5. `runTransition(plan, ctx)` starts the runner. Every animation in the transition is created with `layer.animate()`
   or on a node inside `[data-transition]`, so `layer.getAnimations({ subtree: true })` returns the CSS candles and
   the WAAPI ones together. That one list is the pause, resume and finish set (never `document.getAnimations()`:
   `finish()` throws on the infinite ambient loops).
6. **T0 and end are two dummy `Animation`s on the layer** (`layer.animate([], { duration: plan.t0Ms })` and one for
   `totalMs`). Their `onfinish` calls `onT0` and `onDone`. Because they are WAAPI animations on the same timeline they
   pause, resume and finish together with the visual ones, and they are immune to `setTimeout` throttling in a hidden tab.
7. `paused` (hold or `visibilitychange`) from `StoryShell` is an effect on the handle: `paused ? pause() : resume()`.
   A tap during a transition calls `handle.finish()` and `settleCurrent()` (what `finishWipe()` + `settleHere()` do now).
8. Layer teardown: remove the clone, the disc and the panels, clear `will-change`, set `data-transitioning` off.

### 2.5 How it fits what exists
| File | Change |
|---|---|
| `lib/motion/transitions/{types,plan,handoff,flip,machine}.ts` | new (pure, testable) |
| `lib/motion/transitions/runners/*.ts` | new: `flood`, `cut`, `fade` eager; the rest lazy (section 5) |
| `components/stage/TransitionLayer.tsx` | new: overlay `div[data-transition]`, `aria-hidden`, `pointer-events: none`, inside `[data-testid=stage]`, above the screens and below the chrome |
| `components/stage/wipe.ts` | the exit and clock logic moves into `runners/flood.ts`; `wipeSupported()` stays |
| `components/stage/Backdrop.tsx` | `flood` prop becomes `transition?: BackdropTransition` (union: `flood`, `disc` for grow/iris/zoom, `none`); the disc and the doors go **below** `.sw-grain`; ambient loops pause while `data-transitioning` |
| `components/stage/use-settle.ts` + `SettleProvider.tsx` | `SettleState` gains `arrival: { kind: TransitionKind; received: boolean }` and a `useArrival()` hook. `active` keeps its meaning: T0 reached |
| `components/stage/use-beat.ts` | **unchanged in v1.** T0 moves because `active` flips at `plan.t0Ms`, not at 930 |
| `components/slides/StoryShell.tsx` | `goTo` measures outs; the `useLayoutEffect([outgoing])` measures ins, calls `resolveTransition`, runs the runner; `Outgoing` gains `plan`; `forward()` and `paused` drive the handle |
| `components/slides/Deck.tsx` | nothing, except an optional `SLIDE_ROLE` map next to `SLIDE_FIELD` in `lib/design/fields.ts` |
| each screen | one `handoffAttrs()` and/or one `receiveAttrs()` (lane P8, after Wave B) |

### 2.6 Where T0 moves
- **flood, doors, stack, zoom, grow, iris, cut:** T0 = the end of the visual that hides the screen (the field is solid),
  as today. Their `t0Ms` differ (section 1) and are the only thing the beat clock sees.
- **fly-text, fly-token, carry, ticker:** T0 = the landing of the carried element, about 150 ms before the flood would
  have ended. The tail (last 150 ms of the clone's settle) overlaps the receiving screen's setup beat but never a text
  slot it uses (the clone is the slot's own content).
- **The receiving screen's own beats are not shortened in v1.** Its CSS-staged `data-m` beats start from mount with
  delays from `lib/motion/delays.ts`, gated by `data-run` (F7). Skipping the "setup" beat when the hero arrives
  carried needs those delays re-based on a CSS variable (`--t0-skip`). That is a lane-P8 option, not part of the kernel
  (listed as an open decision in section 6).
- The beat clock is unchanged: setup 0, beat 900, reveal 1,800, settled 3,400, from T0. `useBeat` still resets its
  elapsed time when `active` goes false.

### 2.7 Flood stays the fallback for every pair
`resolveTransition` ends with `return floodPlan(dir, reason)`. A new screen or a new wallet variant (a thin wallet that
lacks a screen) never needs a table edit to be safe: rules match on role and on measured hand-offs; if neither
matches, it floods. A unit test iterates **every ordered pair of slide ids** and asserts a plan with `kind`, a finite
`t0Ms <= totalMs`, and `layers <= 2`.

### 2.8 Prev (back)
Per kind: `fly-*`, `carry`, `ticker` **mirror** (the runner takes `from` and `to` rects, so the same code runs with roles
swapped; the earlier screen's slot is where the source was). `grow`, `iris`, `zoom`, `doors`, `stack`, `stamp` use the
**flood running down** (D-042). `cut` cuts. Rapid back-forward: the second `goTo` calls `finish()` on the running handle
first (same as `finishWipe()` today), then starts a new plan from the settled state.

### 2.9 Reduced motion and no-WAAPI
`reduced` (OS or the in-app toggle, `useMotionPreference`) and `!canAnimate` give plan `cut` (or `fade`, 150 ms, if
cube prefers). Every screen mounts settled, as now, and the handoff attributes are inert. jsdom has no `Element.animate`,
so unit tests of `StoryShell` still run the cut path exactly as today.

## 3. Pairing table

Roles for the 7 screens today, and generic slots for S2's 10 or more. The resolver matches `from-role > to-role` and
then checks the hand-off requirement. "Needs" is what must be measurable; otherwise the **If missing** column applies.

| Pair (today's screens, then generic) | Transition | Carried | Needs | If missing |
|---|---|---|---|---|
| landing > loading (route) | T12 cut or the existing wipe | nothing | none | flood |
| loading > intro (hook) | T2 grow, origin at the loading ring | ring stack from Loading | a `shape` out on Loading and a field change | flood |
| intro > totals | T5 fly-text: the intro hero (trade count) lands in the receipt's trades line | hero text | totals shows the same value | T2 grow from the intro ring if the hero is a multiple or a drop (not on Totals), else flood |
| totals > trades | T9 stack: the receipt leaves as paper (text exits first), the coral slab rises | none (the object is the hand-off) | none | flood |
| trades > graveyard | T6 fly-token: the toughest-trade chip drops into its tombstone if that token is dead | token chip | same mint on both | T3 iris from the chip center into night, else T12 cut on the beat |
| graveyard > what if | T6 fly-token (tombstone token into the What if slab) when the token matches, else T12 cut | token | same mint | cut |
| what if > percentile | T5 fly-text with T10 ticker: the carried multiple rolls to "Top X%" (reel holds only the two real values) | hero text | both values real | T7 zoom through the ring into pink |
| percentile > card (identity reveal into the card) | T11 stamp on the persona name, then T6/T4 carry of the persona pill into the card header; the card keeps its turn reveal | word or pill | persona string equal on both | T8 doors, then the existing `TurnReveal` |
| card > End | T9 stack in reverse: the card shrinks and docks as the End thumbnail | card | End shows a card slot | flood |
| End > intro (Replay) | flood (back is not a story beat) | none | none | flood |
| hook > build (generic) | T2 grow or T5 fly-text | shape or hero | one of them | flood |
| build > build | T9 stack, or T4 carry of a kit shape | shape | shape on both | flood |
| build > peak (generic) | T7 zoom or T12 cut on the beat (a silence before the hit) | ring | ring on the outgoing | T12 cut |
| peak > identity | T3 iris from the peak number | text | text out | flood |
| identity > card | as percentile > card | word or pill | | T8 doors |
| any > any (thin wallet skips a screen) | the rules match by role and by what is measurable; no fixed indexes | | | flood |

Honesty rules for hand-offs: a number is carried only when the next screen shows **the same** number, or a ticker with
only the two real values; a token only with the same mint; a hand-off never implies a relationship we do not compute.
Alternate fields so neighbors never repeat (D-047 stays); a hand-off pair is chosen so the carried ink has contrast on
both fields (the crossfade of T5 covers the flood midpoint).

## 4. Test strategy

**Unit, fake timers (vitest, jsdom).** Everything with logic is pure:
- `resolveTransition`: table-driven. For each row of section 3, assert kind, `t0Ms`, `reason`. Plus the exhaustive
  pair test, the fallback reasons (zero rect, off-viewport, wrong kind, mint mismatch, reduced, no WAAPI), and the Prev
  rule per kind.
- `machine.ts`: a phase machine `idle > exiting > carrying > t0 > tail > done` with `advance(dtMs)`, `pause()`,
  `resume()`, `finish()`, `cancel()`. It is time-pure; the adapter in production feeds it from the two dummy animations,
  in tests from `vi.useFakeTimers()`. Assert: T0 fires once at `t0Ms`; paused time does not count; `finish()` fires T0
  then done; `cancel()` fires nothing; a second `start` while running finishes the first.
- `flip.ts`: rect and font size in, keyframes out; assert scale is `target/max` (never above 1) and translate math at
  375x667, 375x812 and 1280x800 stage rects.
- A WAAPI fake (`tests/helpers/fake-waapi.ts`) implementing `animate`, `getAnimations`, `pause`, `finish`,
  `onfinish`, driven by `advanceTime`, so a `StoryShell` test can assert "T0 flips `active` at 780 ms for fly-text and
  at 930 ms for flood", "hold pauses the clock", and "a tap finishes".
- Existing tests to keep green: `story-shell`, `wipe-theme`, `deck`, `use-beat`. The wipe tests that pin
  `runWipe` move to the flood runner with the same assertions.

**Screenshot frames at offsets.** CDP `Animation.setPlaybackRate` slows CSS and WAAPI animations but not the
`setTimeout` of `useBeat` (the beat clock), so a slowed run mixes two clocks. Two things make it deterministic without
any production hook:
- *Inside the transition* (everything is WAAPI, T0 and done are dummy animations): in the frame script call
  `layer.getAnimations({subtree:true}).forEach(a => { a.pause(); a.currentTime = ms })` for ms in 0, 120, 240, 400,
  560, `t0Ms`. Seek works on CSS and WAAPI animations alike; seeking past `t0Ms` fires T0.
- *After T0* (beat clock is `setTimeout`): wait real time and shoot at T0+0, +900, +1,800, +3,400 with the V7a tolerance of
  plus or minus 80 ms.
Add a scenario `transition-frames` to `scripts/frame-check/scenarios/` per hand-off pair, viewports 375x667, 375x812
and 1280x800, and a per-frame DOM check: at most one `.type-hero` has computed opacity above 0.05 at any frame (the
carried clone counts as that one). Also a Chrome 4x CPU throttle trace once for the flood and once per new kind,
reading dropped frames; budget in section 5. Chrome only via CDP port 9871 and killed by PID.

**Reduced motion:** a test per kind that with `reduced` the plan is `cut` and no `[data-transition]` node is created.

## 5. Risks and budget

**60 fps, mid-range Android and iOS Safari.**
1. *GPU layers (top risk).* The always-on layers (forms with mask-image, the multiply-blend boiling grain) already use
   the D-048 ceiling of 2 full-screen layers. A transition adds up to 1 to 2 more (disc, donut, stack). Mitigation: while
   `[data-transitioning]` is set on the stage, pause the three form loops and the grain boil (`animation-play-state:
   paused`, 2 CSS lines in `stage.css`) for the 600 to 900 ms; they resume at T0. It is invisible (the field is mid
   change) and recovers the headroom. The `mix-blend-mode: multiply` grain over a moving layer forces an extra render
   surface on low-end Android; if the throttled trace shows drops, switch the grain to `opacity` only during the
   transition. Gate: Chrome 4x CPU throttle, no frame over 33 ms.
2. *FLIP validity.* Container-query font sizes (fact 6), a scrolling body (hero below the fold at 375x667), the iOS
   dynamic toolbar changing `dvh` between measure and paint, a hero that is `opacity: 0` with a stale transform
   (`translateY(0.06em)`, negligible). Mitigation: measure at start, never cache; fall back to flood on any invalid
   rect; render the clone at the larger font and scale down; `position: absolute` in the stage, never `fixed` (iOS
   fixed-in-transformed-parent bugs).
3. *T0 and the CSS-staged beats.* The `data-m` delays start at mount and are gated by `data-run`; moving T0 earlier for
   carries is safe (the gate opens earlier, delays still count from the gate). Skipping setup needs the `--t0-skip`
   rebase (section 6).
4. *iOS Safari:* `Element.animate` and `getAnimations` exist (13.1+). Text rasterized at a scale can shimmer: add
   `backface-visibility: hidden` on the clone; avoid `overflow: hidden` + `border-radius` + transform on the same node.
   `clip-path` animation (not used) is the usual stutter source.

**JS budget (D-048: at most 8 KB gz added, no new dependency).** Estimates, to be measured from the `next build`
route table; I could not measure here and the report route "near its limit" was told to me, not read:
- Core, eager: types erased; `plan.ts` + table about 1.0 KB, `machine.ts` 0.6, `handoff.ts` + `flip.ts` 0.9,
  `TransitionLayer` + hooks 0.8, `flood`/`cut`/`fade` runners 0.5. About **3.8 KB gz**.
- Lazy chunk (`import()` on the first idle after the intro screen): `fly`, `ticker`, `grow/iris`, `zoom`, `doors`,
  `stack`, `stamp`: about **3.5 KB gz**, loaded only when the plan asks (and prefetched at idle so the first use has no
  stall). Eager total stays under 4 KB; the full set is about 7.3 KB, inside 8 KB.
- Not used: `motion` (`domAnimation` +18 KB, `domMax` +28 KB for `layoutId`). If the budget forces a cut, drop T10
  ticker and T7 zoom first.

**Grain backdrop.** The grain is under the screen content (z order: forms, flood, grain, screens). Rule: shapes and discs that are field color (grow, iris,
zoom, doors) go in the Backdrop **below** `.sw-grain`, so the grain still sits on top and the field keeps its texture
through the change. Text and chip clones go in the overlay above the screen, with no grain, exactly like text now. A
solid-color panel above the grain would look flat; do not put one there.

**Layout.** 375x667: short; the hero may need scrolling, so many hand-offs fall back (test it explicitly). 375x812: the
reference. 1280x800: the Backdrop is viewport-wide, the screen is a 9:16 column; Backdrop effects use viewport
coordinates (disc radius from `hypot(vw, vh)`), clones use the stage column. The transition layer must be clipped to the
column (`overflow: hidden` on the stage already). Check the disc origin conversion between the two spaces in the unit
test of `flip.ts`.

**Other:** the ticker's per-character layers on a long number (a 9-character value is 9 layers; cap at 8, otherwise
swap); a mid-transition resize or rotation cancels to the end state; `inert` stays on the outgoing node so focus does not
land in a clone.

## 6. Effort and lanes

Sizes are agent-days of focused work on a Sonnet worker, plus review.

| Lane | Scope | Effort | Depends on |
|---|---|---|---|
| **K0 transition kernel** | `types`, `plan` (table scaffold, flood-only rules), `machine`, `handoff` (attrs + measure), `flip`, `TransitionLayer`, flood/cut/fade runners, `StoryShell` integration replacing `runWipe`, pause/finish/hidden-tab through one handle (fixes the existing pause gap), `useArrival`, reduced path, unit tests with the WAAPI fake, one `transition-frames` frame-check scenario. If it must be split: K0a pure modules and tests (1.25 d), K0b integration (1.75 d) | **3 d** | none; coordinate with whoever edits `StoryShell.tsx` |
| P1 grow + iris | disc runner, Backdrop disc slot, origin math, 3 viewports | 0.75 d | K0 |
| P2 fly-text + ticker | clone/FLIP runner, ink crossfade, `WrappedHero` receive, reel | 1.5 d | K0 |
| P3 fly-token | chip clone, tombstone slot, mint match | 1 d | K0, P2 |
| P4 zoom-through | donut runner, raster check | 0.75 d | K0 |
| P5 doors | reuse `Halves` timings, Backdrop panels | 0.4 d | K0 |
| P6 stack + card dock | stack runner, card shrink-to-End, EndRow slot | 1.25 d | K0 |
| P7 stamp + cut | stamp hit-stop, cut tuning | 0.4 d | K0 |
| P8 declarations | one `handoffAttrs`/`receiveAttrs` per screen, pairing rules from S2's arc; touches `components/slides/*` so it runs **after Wave B and after S2's arc is fixed** | 1 d | K0, S2 |
| P9 perf and frame gate | 4x CPU trace per kind, 3 viewports, no-two-numbers probe, bundle numbers | 0.75 d | P1 to P8 |
| Total | | about 11 d; 5 to 6 lanes in parallel after K0 | |

Open decisions for the orchestrator or cube (none block K0):
1. Skip the receiving screen's setup beat after a carry (needs `--t0-skip`)? Default: no, v1 plays it whole.
2. Reduced motion: cut or the 150 ms crossfade? Default: cut for every kind (what the shell does now).
3. Stamp: hit-stop only (D-048 compliant) or a recoil (needs an amendment). Default: hit-stop.
4. Prev: flood-back for non-mirror kinds (default) versus mirroring everything.

## 7. Noticed outside scope
- The pause gap in fact 3 (`wipe.ts` WAAPI is not covered by the CSS pause rule; T0 fires during a hold or a hidden tab).
- `MotionRoot` is unused and `motion` is a dependency nobody imports; the "only on the report route" note and the 8 KB budget are
  currently spent by nothing from `motion`.
- `SLIDE_FIELD` still maps `what-if` to mint and `card` to lime, both removed by D-052; the tests I read still pin
  neighbors by that map. U1's lane owns it.
- `v2-exit-timing.md` found the 80 ms tolerance check unusable until a second tap was scripted (`deck-next-slide`); the
  new frame scenarios should wait on `data-run="true"` rather than on a fixed delay.
