# Wrapped visual research 2: motion and in-between animation

Status: research, 2026-12-04. Input to the visual rebuild. Does not change `docs/design/motion.md`; section 9 lists which of its rules block the genre.
Authority: `docs/VISION.md` first. Everything here is a proposal until the orchestrator adopts it.

Labels: **[seen]** I viewed the frames myself. **[measured]** counted from frames or computed from frame differences. **[source]** a text source says so. **[inferred]** my reading.
Frame work used 100 to 111 ms tiles, so every [seen] time is +-110 ms unless it says more. Screen recordings are variable-rate (Android capture), so durations are "about".

## 0. Evidence, and what I could not see

Seen this lane (all public YouTube screen recordings, downloaded to `scratchpad/wv2/ref/`, untrusted, not in the repo):

| Edition | Clip | Format | Used for |
|---|---|---|---|
| 2025 | `2vBG8VrMCqU` (190 s, 338x640, 30 fps) and `IPyefET_6ZA` (283 s, 304x640, 29.2 fps) | phone screen record | opening, marquee number, ring stack, card rise, avatar race, club badge carousel, scribble shield |
| 2024 | `VuQAH22dUE0` (517 s, 288x640, 27 fps) | phone screen record | intro, stair-diamond floods, color floods, spiral polygons |
| 2021 | `eXPbNWKWEsQ` (202x360, 30 fps) | low-res record, contact sheet only (6 s per tile) | shapes carried across screens |
| 2022 to 2025 | `UR9KUwrdoIs` (10 Years of Wrapped, case study video) | brand film | context only; no UI motion |
| 2026 | the 7 clips from lane 28 (`wrapped-media/`) | not re-studied here | reused as written in `wrapped-motion-study.md` |

Not seen: 2022 and 2023 motion (the 2023 recording and the 2021 hi-res download returned 403 on download; I moved on), any 2026 full-story recording, any audio, hold-to-pause and swipe behaviour, the share card's own animation. Sources I could not open: the Spotify Design 2022 motion article (404 earlier), designcompass.org and luckydumpling.github.io (fetch blocked by the tool). No Contra or Behance video was reachable as a downloadable file; Rive's blog has no embedded video.

Text sources used:

| Source | What it gave |
|---|---|
| Spotify Engineering, "Exploring the Animation Landscape of 2023 Wrapped" https://engineering.atspotify.com/2024/1/exploring-the-animation-landscape-of-2023-wrapped | [source] Two pipelines: Lottie (After Effects, one JSON file for all platforms, used for generic brand visuals, the 2022 morphing and the 2023 solitaire card animation) and native code (view and layer transforms, path manipulation, gradients and blurs, driven by listening data; used where the art depends on the user, such as the 2023 card flip, the genre "sandwich", Sound Town moving to a map point). No frame rates or timings. |
| Rive blog, Wrapped 2025 https://rive.app/blog/spotify-used-rive-for-spotify-wrapped-2025 | [source] Motion layer of 2025 was Rive: prototyped with dummy data, then driven with real data. A reusable "story card" system instantiated with different content, timing and states; layouts, transitions, badges, charts, share cards as reusable pieces. Vendor post, promotional. No state machine detail, no video. |
| Search summaries: LBB (Vucko built the 2023 motion system), It's Nice That 2022, Contra (2025 Rive animator page) | [source, summary only] Motion identity by the studio Vucko; 2022 shapes each have their own "behaviour". Not re-read. |
| `docs/research/wrapped-motion-study.md` | Lane 28's seven 2026 clips and timings. Not repeated here. |

## 1. The ten findings that matter

1. **The background is the transition.** In 2024 and 2025 a screen never "changes"; a shape grows out of a seam and becomes the next screen's background (stair-stepped diamond, spinning polygon, color flood). Content leaves first, the shape does the work, content stages in on top. [seen]
2. **The shapes are flat and hard-edged, and they are stair-stepped.** 2024's diamonds, zigzags and fans are built from visible pixel steps, no curves; 2025's are concentric rings, checker, dots and stripes in black and white. This is compatible with our flat, radius-0 rules. [seen]
3. **Nothing is ever fully still except text.** Idle screens keep a ring stack rotating, a fan drifting, a band breathing. Type almost never moves while it is being read. [seen]
4. **Hand-made line boil at about 6 to 7 fps.** A thin scribble line redraws every 4 to 5 frames over smooth 30 fps shapes; a highlight ring steps instead of gliding. Mixed frame rates in one screen are the "alive, not CG" feel. [measured: frame-difference spikes at 4 to 5 frame spacing in `2vBG8VrMCqU` at 8 s]
5. **Big numbers are not counted in 2025. They are cloned and scrolled.** "23,669" and "30,047" appear as a repeated text strip wider than the screen, already final, the caption and button fading in after. The number is a graphic, not a ticker. [seen]
6. **A reveal is a setup, a move, a hold, a loop.** Previous content exits in about 0.3 to 0.5 s, the shape move takes 0.5 to 1.0 s, content lands in 0.2 to 0.3 s, then a hold with the ambient loop; the share affordance arrives last (about 3 s). [seen, measured]
7. **Elements carry across screens.** 2021 ribbons keep their positions and change color story to story; 2025's top-songs card rises over a stripe block already on screen; 2024's yellow flood is the next screen's background. [seen]
8. **Inventory of idle motion is rich but cheap.** Rotation of concentric rings at different speeds, a shape that breathes at low amplitude, a pattern band that slides. All of it is transform-only. [inferred from frames]
9. **Drawn-on lines are a reveal device.** A scribble draws a shield outline over about 1.5 s, then the badge pops and chevron rings grow outward about 0.5 s. [seen]
10. **We can build all of it in CSS, SVG and one small canvas with no authored files.** The stair flood is 24 CSS bars with a stagger. Section 6 has the recipes; Rive and Lottie are not worth it for a 7-day agent build.

## 2. Pattern catalog

Each pattern: what it looks like, layers that move, time, source.

| # | Pattern | Looks like | Layers moving | Time and easing | Source, edition |
|---|---|---|---|---|---|
| P1 | **Stair-diamond flood** | A thin vertical sliver opens at a center seam into a stair-stepped diamond (about 5% of width per step) that fills the frame with the next screen's flat color. Edge steps are hard, no blur. | Background shape only; the old text is already gone | Sliver to full-bleed about 1.0 s (9 tiles at 111 ms). Shape speeds up toward the end (ease-in-out, [inferred]). | [seen] 2024, `d24-84` and `d24-176`, contact.png sequences 3 and 4 |
| P2 | **Flat color wash, then cut** | Old screen's art fades to a near-uniform lime; one cut to black; the next shape grows from a horizontal line | wash: whole screen opacity; then shape | wash about 0.33 s (3 tiles), cut, grow about 1.1 s to full width | [seen] 2024, `d24-246` and `d24-258` |
| P3 | **Spinning polygon grow** | A flat polygon appears small off-center on black, rotates and scales until it floods the frame with a gradient; an inverted version (a black polygon) later eats the flood | one shape: rotate plus scale | grow about 0.55 s (5 tiles); eat about 0.45 s (4 tiles) | [seen] 2024, `d24-288`, `d24-30`, contact.png 5 and 6 |
| P4 | **Hole reveal** | A black polygon hole opens in the previous flood; the logo and a shard cluster sit in it | hole scale; cluster fades in | about 0.5 s | [seen] 2024 intro |
| P5 | **Shard cluster breathe** | A cluster of stepped shards keeps changing shape slowly while a logo sits still in front | cluster only, low amplitude (a few percent per second) | loop, no visible period; I could not time it | [seen] 2024 intro, `d24-30` rows 2 to 3 |
| P6 | **Fan flood** | The stepped fan of layered rectangles rotates and fans wide to wash into the next screen's text | background only | about 1.0 s | [seen] 2024 "Life moves fast" to next |
| P7 | **Opening year-type slide** | Logo dot scales up from 0 (about 0.5 s) in the middle of a checker target while giant outlined red "2025" slides sideways behind and through it, cropped. Last digit exits left at about 2.9 s, a pattern sweep leaves, a paper screen with a greeting lands at about 3.3 s | dot: scale; year: translateX; pattern: static or slow | total about 3.4 s | [seen] 2025, `d25-0`, contact.png 1 |
| P8 | **Marquee number** | A statistic is typeset as a cloned strip ("23,66923,669...") wider than the frame, set in a big extended face and a saturated color. No digit count. Caption fades in about 1 s later, then the Share pill about 3 s after arrival | number strip: translateX (slow) or static; caption: opacity | caption about +1.0 s, share about +3.1 s | [seen] 2025, `d25-12`, contact.png 2 |
| P9 | **Ring stack with stepping highlight** | Concentric half-rings fill the lower half; one purple ring moves across them in steps; a scribble line redraws on top | rings: rotation; highlight: stepped; scribble: boil | scribble updates every 4 to 5 frames at 30 fps (about 6.5 fps) | [seen] and [measured] 2025, `d25-10`, sequence 9 |
| P10 | **Pattern-as-wipe** | A black and white checker or target band changes shape under a paper screen between two statements | band: transform | about 0.5 s changes | [seen] 2025 "Age is just a number" |
| P11 | **Card rise over stripes** | A flat card slides up from the bottom over a stripe block that keeps sliding; text on the card staged after | card translateY; stripes translateX | card about 0.6 s, then a button fades in | [seen] 2025, `d25-74`, sequence 11 |
| P12 | **Avatar race into columns** | A ring of overlapping circles opens; circles fall into month columns; fine tick lines rain behind | circles: translateY; ticks: translateY with random delay | about 2 to 3 s total | [seen] 2025, `d25-104`, sequence 10 |
| P13 | **Badge carousel in a stripe band** | Badges slide horizontally through a vertical stripe band; the stripes under the moving badge tint orange as a trail; the label swaps | badge: translateX; band tint: opacity | slide about 0.35 s ([measured]: motion energy 16 to 27 frames at 30 fps), hold about 1.1 s | [seen] and [measured] 2025, `d25-144`, sequence 7 |
| P14 | **Scribble draws the shield** | A thin white line is drawn (stroke draw-on) into a shield outline, loops around, the badge pops in, chevron rings expand outward | stroke dash; badge scale; rings scale | draw about 1.5 s, pop about 0.2 s, rings about 0.5 s | [seen] 2025, `d25-152`, sequence 8 |
| P15 | **Carry-over ribbons** | Ribbon shapes sit in the same place on consecutive stories and only change color | background | not timed (6 s tiles) | [seen] 2021 sheet, sequence 12 |
| P16 | **Card flip** | A card rotates around its vertical axis to reveal its face | card rotateY | lane 28: 120 to 960 ms | [source] 2023 native card flip (Spotify Engineering); [seen] 2026 in lane 28 |
| P17 | **Highlight box on a word** | A stacked list: each label sits in a black box on paper ("Musicals / Pop Rap / Soft Pop"), one after another | opacity and small translate, staged | about 0.15 to 0.2 s per row [inferred] | [seen] 2025 |

## 3. Ambient layer model

What keeps moving on a held screen, and how much. "Amount" is relative, read from tile-to-tile change.

| Layer | What moves while idle | Amount | Period | Evidence |
|---|---|---|---|---|
| Back (flood or pattern) | Fan or shards drift; rings rotate at different speeds; a stripe band slides | Slow: the whole fan changes a few percent per second; rings about 5 to 10 degrees per second [inferred] | none seen to repeat in the 3.6 s windows | [seen] 2024 `d24-30` hold rows, 2025 `d25-10` |
| Middle (accent shapes) | One highlight steps around the rings; stair shapes at screen edges frame the text and do not move | highlight: steps every 100 to 400 ms | stepped | [seen] |
| Line art overlay | Scribble boils at about 6.5 fps | small jitter, never settles | continuous | [measured] |
| Front (type) | Nothing. Captions and share pills stage in, then hold. | zero | none | [seen] |
| Chrome | Segmented progress at the top, share pill at the bottom, both still | zero | none | [seen] frames; fill behavior not studied |

Is anything fully still? Only text and chrome, and the back layer pauses to a still on a screen like "Age is just a number" that has a calm paper background and a drawn hourglass line. A story that is all type on flat color is the rare still moment, the contrast to the loud ones. [inferred from the loud-quiet cascade in lane 28's source 7]

## 4. Transition catalog

For each: what carries, what leaves, duration. Our durations are proposals; measured ones are labeled.

| # | Transition | Measured in the genre | Proposal for us |
|---|---|---|---|
| T1 | **Stair-diamond flood**: old content steps out (0.4 s), stair diamond opens from a center seam (0.7 s) in the next screen's color, new content stages in (0.3 s) | 1.0 s shape, text out about 0.5 s before it [seen] | 1.1 s total. Used for the biggest changes (intro to totals, graveyard to what-if). Tap during it: jump to the end state. |
| T2 | **Color wash then cut then seam growth** | 0.33 s wash, cut, 1.1 s growth [seen] | 0.3 s wash + 0.8 s horizontal-line stair growth. Used once, into the graveyard (ink). |
| T3 | **Polygon grow**: a rotated flat square scales from 0.1 to 3 over 0.55 s with a 100-degree rotation | 0.55 s [seen] | Same, flat accent color. Into what-if. |
| T4 | **Hole eat**: an ink square grows over the old screen, content then lands on ink | 0.45 s [seen] | 0.45 s. Into the card (inverted). |
| T5 | **Seam wipe** (what we have) | 0.4 s (lane 28) | Keep as the quick back and forth move. |
| T6 | **Carry-over band**: a persistent pattern layer slides to its next keyframe while the screen changes | not timed | 0.6 s spring-free ease; the pattern layer lives outside the screen. |
| T7 | **Slide-through carousel** with a trail tint | 0.35 s [measured] | For switching between the best and toughest trades if we make it a pair (see 7). |
| T8 | **Turn reveal** | 0.84 s (lane 28) | Keep for the card. |
| T9 | **Sweep out** (the pattern leaves sideways before a paper greeting) | about 0.3 s [seen] | Landing to loading. |

Rule from the genre: **exit before enter**. In every transition I saw, the outgoing text is gone or fading before the shape moves, and incoming text starts after the shape is nearly done (about 0.3 s after for the album art, a bit more for text). [seen, `d24-84`]. That keeps "no two numbers on screen" true by construction.

## 5. Ideal choreography per screen

Times are ms from T0, the moment the screen is the active one. K means the existing header label and rule. "Loop" means ambient, runs until the next screen. Every settled state keeps Attribution and is screenshot-legal.

**Common back layer ("Backdrop", persistent across the report):** one canvas or SVG layer behind the screens, with a parameter set per screen (shape, color, speed). On a change it plays the transition (section 4) and keeps its loop. This is the carry-over, and it is the biggest single change from the present build.

### Landing
| t | What moves |
|---|---|
| 0 | Backdrop: ink ring stack already rotating at low speed; nothing else |
| 150 | Year-sized type "Your Solana year" slides in as a marquee strip, cropped, 0.8 s ease-out, then drifts at 20 px/s |
| 500 | Sub line fades (200) |
| 700 | Paste field staged (rise 12 px, 300) |
| 1,200 | Sample line fades (400) |
| loop | rings rotate, scribble underline boils at 6.5 fps |

### Loading
| t | What moves |
|---|---|
| 0 to 300 | Nothing (no flash for baked reports) |
| 300 | Rings accelerate (speed x2) as the work starts |
| per stage | The stage line swaps (rise 8 px, 240); the purple-style accent ring steps one notch (stepped, 200). Honest: one notch per real stage |
| done | T1 flood into the intro; the rings slow to idle |

### 1 Intro
| t | What moves |
|---|---|
| 0 | T1 lands on ink or paper. Marquee "YOUR YEAR" strip in giant type crosses once (1.2 s, ease-out) and parks half off-screen |
| 600 | Title block stages (rise, 320) |
| 900 | Period and wallet rows (250 apart) |
| 1,500 | Teaser stages; its accent block `scaleX` 0 to 1 (280) |
| 3,000 | "Tap to continue" |
| loop | Backdrop ring stack, scribble boil |

### 2 Totals
| t | What moves |
|---|---|
| 0 | T1 ends. Number slot empty. Backdrop shifts to flat color 1 |
| 150 | Big number marquee: the count (0 to value, 1.4 s) stays, but the number is set in the cloned strip so it fills the width; the strip drifts at a fixed speed once landed |
| 1,760 | Count lands; the strip's duplicate fades out over 300 so the settled screenshot is the single clean number |
| 2,140 | Caption (opacity 400) |
| 2,540 + 250 i | Spec rows |
| loop | Strip drift (slow), backdrop |

### 3 Trades (best, then toughest)
| t | What moves |
|---|---|
| 0 | T6: the pattern band slides to the trades keyframe (600) |
| 100 | Best figure counts to value (1.4 s) in its accent block, the block grows `scaleX` first (280) |
| 1,700 | Settle: a one-time pulse of the stair shape (scale 1 to 1.04, 240) |
| 2,300 | T7 slide-through: the best figure exits left (350), the toughest slides in with a loss-colored trail (350) |
| 3,100 | Detail line |
| loop | band slide |

### 4 Graveyard (ink)
| t | What moves |
|---|---|
| 0 | T2: wash, cut to ink, horizontal-line stair growth (1.1 s) |
| 1,100 | "N of 25" counts, integers, 1.4 s |
| 2,600 | One sentence |
| 3,000 + 250 i | Rows stage; each row's date line draws left to right (300) |
| after | Focus cycle (existing) |
| loop | slow stair shapes at the top and bottom edge, which frame the text and do not move; back layer drifts |

### 5 What if
| t | What moves |
|---|---|
| 0 | T3: polygon grows to flood the frame with the accent color (550) |
| 500 | Two ink halves cover the figure, caption above |
| 1,000 | Halves open (700); the figure is the marquee strip, final, no count |
| 1,900 | Hero sentence |
| 2,200 | Item row; then SOL rows 250 apart |
| loop | A slow ring stack behind the SOL rows |

### 6 Percentile (hidden, D-036, specified for when it returns)
| t | What moves |
|---|---|
| 0 | Bars `scaleX` from 0, staggered 60 ms, stepped ease (`steps(6)`) |
| 600 | The sampled wallets as dots fall into columns (P12), 1.5 s |
| 2,200 | "You" marker pops; ripple once |
| loop | dots rattle at 1 px, stepped |

### 7 Card (ink) and finale
| t | What moves |
|---|---|
| 0 | T4: ink square eats the screen (450) |
| 450 | Back flat block; turn to edge (360) then face (480) |
| 1,300 | Scribble draws the card outline once (1.2 s, stroke draw-on), the face fades in behind it (600) |
| 2,500 | Share row; end row at 2,900 |
| loop | scribble boil on the outline only |

## 6. Implementation recipes

Stack: Next 16.4, React 19.3, `motion@14.14.0` already on the report route. Ordered by value. Costs are estimates unless measured; none measured on a device.

| Recipe | Approach | Bundle | CPU on a mid-range phone | Authoring effort |
|---|---|---|---|---|
| R1 **Stair flood (P1, T1, T2)** | 24 absolutely positioned bars as children of a `div`; each bar `transform: scaleX(0)` to 1 on an animation with `animation-delay: calc(abs(i - 12) * 28ms)`; `transform-origin: center`. Rows near the center open first, which makes the diamond. The staircase is the row height (about 34 px at 812). Bars are flat colors. CSS only, `will-change: transform` during the flood only | 0 KB | 24 composited layers for 1.1 s; fine | 0.5 day |
| R2 **Polygon grow/eat (P3, T3, T4)** | One flat square, `rotate()` + `scale()` keyframes, `transform-origin` off-center, `E_OUT`, 550 ms | 0 | trivial | 0.25 day |
| R3 **Marquee number (P8)** | Number twice in an inline-flex `div`, `@keyframes translateX(0 to -50%)` linear, 10 to 14 s, `will-change: transform`; `aria-hidden` on the clone, real number in an `sr-only` span. For the settle step, fade the clone | 0 | one layer | 0.25 day |
| R4 **Ring stack (P9)** | SVG, 16 concentric circles or half-arcs (`stroke-width` thick, flat colors), each in a `<g>` rotated by CSS `animation` at a different duration (24 to 90 s). The highlight ring has `animation-timing-function: steps(12)` | 0 | 1 layer of SVG; rotation is compositor-only | 0.5 day |
| R5 **Scribble boil and draw-on (P9, P14)** | Seeded code that makes a hand-drawn polyline `d` string plus 3 jittered variants (`jitter(d, seed)`). Render the 3 paths in one `<svg>`; a CSS keyframe with `steps(3)` shows one at a time every 150 ms. Draw-on: `pathLength="1"`, `stroke-dasharray: 1`, `stroke-dashoffset: 1 to 0`. No authored file | 1 to 2 KB | negligible | 0.5 day |
| R6 **Backdrop layer (carry-over)** | One client component outside the Screen, parameters per slide (`pattern`, `tone`, `speed`). Changes by transitions R1 to R2. Use `motion`'s `animate` to tween CSS variables. Reuses the persistent Band/Stage slot in `motion.md` section 2 | 0 beyond motion | one canvas-free layer | 1 day |
| R7 **Stepped grain** | A 128 px noise tile as a canvas-generated data URL at mount; `background-position` animates `steps(6)` at 12 fps with `animation`. Only if the art-direction lane wants texture | 0 | one layer, cheap | 0.25 day |
| R8 **Stepped metaball field (optional)** | `<canvas>` at one-eighth resolution (47 x 101), a 2D field of 3 to 5 moving circles, thresholded to flat colors, drawn with `fillRect` cells (so the cells are the stair steps), scaled up with `image-rendering: pixelated`. Replaces shaders | 2 KB | about 5k cells/frame, 1 to 2 ms | 1 day |
| R9 **Wipe, count, halves** | Exist | 0 | | done |
| R10 **WebGL / three / ogl** | Not needed. R8 does the flood-of-pixels look at one tenth the code. Use only if a smooth domain-warped aura is wanted (about 30 KB for `ogl`, a fragment shader, 2 to 4 ms per frame on mid-range) | 30 KB | highest | 2 days |
| R11 **Rive or Lottie** | **Not worth it.** The genre uses them because designers author in After Effects or the Rive editor (source: Spotify Engineering, Rive blog). We have no editor and no assets; a Lottie runtime is about 60 KB gz (lottie-web light, [inferred]), Rive about 100 KB of wasm plus a `.riv` file that agents cannot author. If one were built, it needs: a `.riv` or JSON file per story plus a designer. Skip | 60 to 100 KB | medium | not feasible |

Why the stair is cheap: the staircase look is a design choice (quantized in space), not a rendering cost. Every stair shape can be a stack of bars or a coarse grid.

**Reduced motion.** `prefers-reduced-motion: reduce`: no transitions (cut, or a 150 ms opacity crossfade, which is acceptable), no marquee drift (show the single number), rings and scribble paused at frame 0, counts final from first paint, no halves, no turn. The in-app toggle from `motion.md` section 9 stays. The backdrop is static, so it still carries the look.

**Performance budget** (mid-range Android, about Moto G Power class, 375 x 812):
- Frame time: 16.7 ms target; ambient JS at most 2 ms per frame on the main thread; transitions are CSS/compositor.
- At most 2 full-screen composited layers animating at once; at most 40 small ones during a flood.
- Added JS at most 8 KB gz beyond `motion`; no new image or font assets.
- Canvas: DPR capped at 1 for R8.
- Degrade rule from `motion.md` section 10 keeps its trigger; at "low": pause ambient (rings, scribble, marquee), keep transitions and the count.
- Pause everything on `visibilitychange` hidden.

## 7. Gap list: current build against the genre

Current build seen at 375x812 on the live URL (`https://solana-wrapped-rosy.vercel.app`) with the three baked reports. Burst tool: `scratchpad/wv2/burst.mjs` (150 ms between screenshots). Frames live in `scratchpad/wv2/b1/` (report 5FZf..., rows s0 to s8), `scratchpad/wv2/b2/` (report FKey..., 200 ms), `scratchpad/wv2/b3/` (report 28K7..., rows s0 to s11), `scratchpad/wv2/b0/` (landing). `s0` is load; `sN` is the burst after the Nth ArrowRight press, and the first press after load only settles the intro. Strips are in `current.png`.

Overall [seen]: every screen is a still paper page with 11 to 13 px labels and hairline rules, one 48 px figure, and then a text list. The only motion is a seam wipe (about 300 to 450 ms), a count, a halves reveal and a card turn. The backdrop (Band) is not visible at phone width. No loops are visible anywhere (frames across a 3.6 s hold are identical).

| Screen | Burst path | What the frames show | Gap vs genre |
|---|---|---|---|
| Loading to intro | `b1/s0-00..s0-24` | Loading card with an outlined box ("Reading your transactions..."), then the title in a second outlined box, rows staged one by one | No shape moves; title is 22 px. Genre: marquee year type and a ring stack that speeds up (P7, P9) |
| Intro | `b1/s1-*` | Title, period and wallet rows, teaser, "Click or press to continue"; frames identical over 3.6 s | No idle loop, no backdrop. Teaser (the hook) is 18 px |
| Totals | `b1/s2-*` | Wipe in ~2 tiles (about 300 ms), count 0 to 640 linear over about 1.8 s, the figure is about 48 px tall | Correct count timing (g-1), but no marquee scale, no shape under the number, no landing pulse |
| Trades | `b1/s3-*`, `b1/s4-*` | Orange block with figure counts $0 to $5,666 in 1.8 s, then the toughest figure static | One accent block only; no pair transition, no trail, no punch on landing |
| Graveyard | `b1/s5-*`, `b1/s6-*` | Ink screen, "0 of 25" to "2 of 25" at 2.6 s (counts slowly), row list | No shape motion on ink; ink screen is the least-genre one: large black field, nothing in it |
| What if | `b1/s8-*`, `b3/s8-*` | Black halves open at about 0.9 s, figure types in digit by digit (mixed with the open), `$9,672` or `$339` | Halves are the right pattern (P-open), but the reveal has no setup shape, no stagger beyond rows, and the figure is still small |
| Card | `b3/s10-*`, `b3/s11-*` | Dark block, turn about 0.7 s, small card face with 11 px text, Share, end row | Turn is correct; the card face is tiny and has no drawn line, no shape. Genre: the card is the largest, loudest frame |
| Landing | `b0/s0-*` | Static; paste form | No marquee, no ring, no backdrop |

## 8. Notes for the other lanes

- **Art direction** (wv1): 2025's type is the loud element: giant extended caps for numbers (a "21" filling the frame, stacked genre labels in black boxes), and the shapes are all black and white with one accent. 2024's text is small and white on ink while the shape is huge and saturated. Both agree: type size does not carry the screen, the shape does. [seen]
- **UX anatomy**: segmented progress at the top, one share pill at the bottom center, same position every story, arrives about 3 s after the screen lands. [seen]
- **Conflicts with `docs/design/motion.md`:** rule 5 ("animate only transform and opacity, flat color only"), "nothing loops", "No blur, gradient, shadow, clip-path", "one accent block per screen", and section 4.9's tiny 24 px drift all stop the genre look. The stair shapes are compatible with flat and radius 0; they need loops, big shapes, and more than one accent block (2025 uses one saturated hue per story plus black and white). Decide which of these rules cube lifts.
- **Audio-reactive and finger-reactive (2026):** not seen this lane. From lane 28's clips and Fast Company's text [source], silent they look like an idle shape loop. Our equivalent is R4 and R5 reacting to pointer movement (a pointer-driven speed multiplier on the ring rotation; cost: one `pointermove` listener, no new layer). [inferred]

## 9. Things I could not verify

- No exact easing curves; all are [inferred].
- No device timing: costs above are estimates.
- 2021 is low-res; 2022 and 2023 motion are from text only.
- 27 to 30 fps variable-rate recordings, so a 0.1 s inaccuracy is normal.
- Hold-to-pause, swipe and the share card's own animation were not in the clips.
