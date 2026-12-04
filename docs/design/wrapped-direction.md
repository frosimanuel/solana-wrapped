# Wrapped direction: the look, the motion and the screens (D-046 synthesis)

Written by the orchestrator on 2026-12-04 from the three research lanes:
`docs/research/wrapped-visual-1-art-direction.md` (wv1), `wrapped-visual-2-motion.md` (wv2) and
`wrapped-visual-3-ux-creative.md` (wv3). Decisions D-047 to D-049.

> **D-059 (Dec 4, ~17:30 UTC) supersedes this file's look:** section 3 (Palette), the flat-field parts of section 5
> (Shape kit and texture) and the field backgrounds in section 8. The 2026 reference is a dark, warm near-black base
> with heavy grain, a blurred iridescent aura at the screen edges with a calm dark middle, light ink, wide rounded
> type with pastel numerals, and holographic foil objects. Field keys now name aura hue sets. Layouts, type steps,
> chrome, motion (section 6) and screen structure (section 8 minus backgrounds) still hold. The aura spec lives in
> `docs/design/aura.md` once lane U2 writes it.

**Authority.** `docs/VISION.md` wins over this file. This file wins over `docs/design/style.md` and
`docs/design/motion.md` wherever they disagree (section 10 lists what survives from each). The research files
are the source for recipes. Where this file names a recipe ("wv2 R5"), build it as the research describes, with
the changes this file makes.

**Still in force, unchanged:**
- No "Spotify" in product copy or the README. No Spotify logo, typeface, artwork, photos or exact layouts.
  Reference media stays out of the repo.
- Every number shown is the real engine value, with its provenance in Method.
- "Powered by CoinGecko API" plus the SVG logo on every data screen, from `lib/content/attribution.ts` (D-015).
- D-043 money format.
- The reader drives (D-040): nothing advances a screen on its own.
- The video waits for cube's sign-off (D-041).

## 1. The idea in one paragraph

Each screen is a poster that happens to hold your data (wv1 section 0). The frame is one saturated color field,
edge to edge. One element is huge, a short label sits above it, and cut-out shapes bleed off the edges. Every
screen plays in three beats:
1. **Setup:** a short line on the new field.
2. **Loud beat:** a shape moves, with no data in it.
3. **Reveal:** the figure lands.

The screens are joined by our own signature transition, the **candle flood**: flat candlesticks rise and fill the
frame with the next screen's color. The long tail of the project's name becomes the **comet tail** motif. Data that
would read as a table becomes an object:
- a receipt for the year in numbers;
- tombstones for dead tokens;
- a trading card for the share card.

A thin wallet gets the same field, the same shapes and the same hero size. The design carries the screen, and no
number is padded.

## 2. Invariants (each is checkable on a screenshot)

1. **One field per screen.** One full-bleed flat color from section 3. At 1280 the field fills the whole
   viewport, not only the phone-ratio stage. The stage has no border.
2. **One hero element**, set in Anton:
   - At 375 it fills the width or reaches 120 px, whichever comes first.
   - It never drops below 96 px, except for the 375x667 rule in section 4.
   - The size follows from the character count (section 4, `heroFit`). Nothing measures the DOM.
3. **A tag above the hero:** 11 px Space Mono Bold (amended Dec 4, U1), uppercase, tracking 0.08em.
4. **Scale contrast ≥ 8:1** between the hero and the body text on the same screen.
5. **Text is the field's ink only.** The accent color goes on shapes and slabs. Text sits on an accent only where
   section 3 gives a passing pair.
6. **Lists:** ruled and numbered, five rows at most (the receipt on screen 2 prints six, see the Dec 4 amendment). More rows become "+N more" in Method. Nothing scrolls inside
   a list.
7. **Shapes bleed.** At least one kit shape is cropped by the frame edge on every data screen.
8. **Grain:** on every field, under the text, and never over the footer band.
9. **The footer band** (36 px, section 7) sits at the bottom of every data screen.
10. **Neighbors differ.** No two adjacent screens share a field color, including after a thin wallet's skipped
    screens. The palette order guarantees this; a unit test pins it.
11. **Two type levels per reveal at most:** the hero, plus one sentence or one list. Provenance goes to Method.
12. **Every settled frame is a legal screenshot:** tone, sign, unit and attribution are all visible
    (motion.md constraint 2, kept).

## 3. Palette

One field per chapter, in this order. Ink, accent and contrast follow wv1 section 4.1. The orchestrator checked
every ratio below with the WCAG 2.x formula on 2026-12-04.

| Screen | Field | Ink | Ink on field | Accent (shapes) | Text allowed on accent | Logo variant |
|---|---|---|---|---|---|---|
| Landing, Loading | night `#0E0B14` | `#EFEAF7` | 16.52 | lilac `#B9A7FF`, lime `#D8FF3D` | ink on lilac: no; lilac text on night 9.32 | white |
| 1 Intro | ultraviolet `#2B1BD6` | `#F4F0FF` | 8.41 | lime `#D8FF3D` | lime text on ultraviolet 8.20 | white |
| 2 In numbers | sun `#FFD400` | `#14110A` | 13.16 | red `#FF3B1F` | ink on red 5.29 | moonnight |
| 3 Best and toughest | coral `#FF5A3C` | `#120A08` | 6.32 | cream `#FFF3C4` | ink on cream 17.59 | moonnight |
| 4 Graveyard | night `#0E0B14` | `#EFEAF7` | 16.52 | lilac `#B9A7FF` | lilac text on night 9.32 | white |
| 5 What if | mint `#14D9A0` | `#06231B` | 9.07 | violet `#7A2CFF` | `#F4F0FF` on violet 5.16 | moonnight |
| 6 How you compare (hidden, D-036) | pink `#FF8FC7` | `#1B0620` | 9.15 | ultraviolet `#2B1BD6` | `#F4F0FF` on ultraviolet 8.41 | moonnight |
| 7 Your card, End | lime `#D8FF3D` | `#10130A` | 16.34 | ultraviolet `#2B1BD6` | lime or `#F4F0FF` text on ultraviolet only; ink on ultraviolet fails (1.99) | moonnight |

**Logos.**
- `public/brand/coingecko-api-lockup.svg` is the white wordmark for dark fields.
- `coingecko-api-lockup-light.svg` is the moonnight wordmark for light fields (moonnight on sun 13.14, coral
  6.07, mint 10.27, lime 16.39).
- Logos are never recolored and never sit on a plate.
- **Fallback:** if the gecko reads poorly on lime in the screenshot loop, the card field becomes ultraviolet and
  the End screen stays lime.

**The order rule.** Landing and Loading are both night, then the chapters run ultraviolet, sun, coral, night,
mint, (pink), lime. These are seven distinct colors, so any skip still leaves different neighbors. The one repeat
is night for Loading and for the Graveyard, which are never adjacent.

## 4. Type

Three families, all OFL-1.1 (Fontsource API, checked 2026-12-04), self-hosted with `next/font/local`:

| Role | Family | Weights | Source |
|---|---|---|---|
| Hero numbers, short uppercase headlines (≤ 3 words) | **Anton** | 400 | `google/fonts` `ofl/anton`, ttf + OFL.txt |
| Sentences, body, buttons | **Bricolage Grotesque** (already shipped) | 400, 600, 800 | in `public/fonts` |
| Tags, list numerals, data rows, provenance, footer | **Space Mono** | 400, 700 | `google/fonts` `ofl/spacemono`, ttf + OFL.txt |

Unbounded (a wv1 option) is out: it would be a fourth family, and its wide forms wrap badly at 375. Each new file
gets its source URL and sha256 in `public/fonts/README.md`.

**Tokens** (they replace the style.md type tokens; `lib/design/tokens.ts` holds them and `app/globals.css`
mirrors them):

| Token | Spec |
|---|---|
| `hero` | Anton. `heroFit(chars)` = `min(240px, 30svh, max(96px, (100cqi - 48px) / (chars × 0.47)))` (amended Dec 4), line-height 0.85. Tabular widths come from the reserve rule below. |
| `headline` | Bricolage 800, 36 px at 375 (32 px below 700 px of height), 44 px from 768. Line-height 1.0, tracking −0.02em. |
| `display-word` | Anton uppercase, 56 to 72 px, for one- to three-word headlines ("THE GRAVEYARD"). |
| `row` | Bricolage 600, 22 px, with a Space Mono 700 numeral at 28 px. Ruled with a 2 px ink line at 20% opacity. |
| `sentence` | Bricolage 400, 17 px, line-height 1.3 (amended Dec 4: the three art options converged on 17). |
| `tag` | Space Mono 700, 11 px, uppercase, tracking 0.08em. |
| `body` | Bricolage 400, 16 px. Never under 14. |
| `footer` | Space Mono 400, 11 px. Never under 11. |

**Count reserve.** Anton has no tabular figures. A counting hero renders the final string invisibly to reserve
its width, and the counting string sits over it, right-aligned. Nothing reflows during a count.

**At 375x667**, the hero may drop to 88 px and the headline to 32 px. D-044's "scroll rather than shrink" stays
for sentences and lists only. Section 8 names the screens where that applies.

**Share image (Satori).** `lib/card/fonts.ts` keeps its 300 KB cap (`CARD_FONT_BYTES_CAP`, a test).
- The card renders with Anton plus Bricolage ExtraBold only.
- If Anton's ttf pushes the total over the cap, subset Anton to the characters the card uses (digits, `$ , . % x
  K M + −`, A to Z).
- The cap is never raised.

## 5. Shape kit and texture

Everything is drawn in code as SVG or CSS, `aria-hidden`, colored through `currentColor` or the field CSS
variables. It lives in `components/kit/`. Rive and Lottie are not used (wv2 R11: no gain over code for flat
shapes, and they add a runtime).

| Shape | Use | Recipe |
|---|---|---|
| **Comet tail** (signature) | Intro, Card, Landing. The "long tail" made visible. | wv1 4.3. Head r=48, tapering over about 600 px, drawn on with `pathLength=1` and dashoffset (wv2 R5), then drifting 12 px over 8 s. |
| **Candle flood** (signature transition) | Between every two screens | Section 6. Owned by the stage, not the kit. |
| **Ring stack** | Totals, What if, Landing, Loading | wv2 R4. 3 to 5 concentric flat rings with square caps; one highlight steps around with `steps(12)`. |
| **Burst** | Behind a hero on settle | A 12- to 16-point star polygon, one flat color, rotating 0.5°/s. |
| **Dot grid** | Graveyard soil, Card back | `radial-gradient(circle, currentColor 1.5px, transparent 2px) 0 0 / 16px 16px`, masked to fade (halftone). |
| **Tilt slab** | The key word or token in a sentence | A flat accent block rotated −4° to −7° with a hard 6 px ink offset shadow (no blur). Text inside it uses a passing pair from section 3. |
| **Scribble** | The underline on a key figure, the Card outline | wv2 R5. Three seeded jittered paths swapped with `steps(3)` every 150 ms (6.5 fps boil). |
| **Tombstone** | Graveyard | A rounded-top slab with the token logo if `logoUrl` exists, else its symbol in Anton. "Lived N days" and the death date in Space Mono. |
| **Receipt** | In numbers | A cream paper strip with a zigzag torn edge (clip-path), ruled Space Mono rows and a total line. |
| **Trading card** | Your card | A 4:5 face with a token or archetype emblem from the kit, the stat rows and the comet tail crossing one corner. |

**Grain** (D-051, amends wv1 4.4 and wv2 R7):
- A tileable, seamless grayscale texture (`public/textures/grain-fine.webp`, 256 px, and `grain-soft.webp`, 384 px;
  provenance in `docs/design/textures.md`). The old feTurbulence data URI is gone.
- Static on every `.field` surface through `.field::after` (landing, loading, share page): `--grain-opacity` times 1.5,
  multiply on light fields, screen on dark ones. Surfaces that set `--grain-opacity: 0` (the screen container) stay clean.
- In the Backdrop it **boils**: `.sw-grain`, an element 48 px larger than the Backdrop on each side and clipped by it,
  translated in six stepped offsets per 0.8 s (transform only). Stronger than the static one: `--grain-live-opacity`
  0.55 with overlay on light fields (mean-neutral, so ink contrast holds) and 0.11 with screen on dark ones.
- Under the text and the chrome, so it never crosses the footer band. Reduced motion: static. Hold to pause: stopped.

**Never copy** (wv1 4.7): the reference's stairs, polygons, 2025 rings in its colors, checkerboard, doubled year,
chrome lettering, monograms, persona captions, illustrations, photos, green, fonts or any exact layout. Our motifs
are candles, the comet, tombstones, the receipt and the trading card.

## 6. Motion

**Layers** (wv2 sections 3 and 6 R6):
1. **Backdrop.** One persistent layer behind the screens. It replaces `components/stage/Band.tsx` and owns the
   field color, the grainy forms, the boiling grain and the candle flood. It lives outside the Screen, so it carries
   across screen changes. **Forms (D-051):** three per field (`FORMS` in `Backdrop.tsx`), each a `div` colored with
   `--glow-a` or `--glow-b` and masked by a grayscale stipple texture (`public/textures/form-*.webp`), placed off-center
   and cropped. Each drifts (a few percent), turns (at most 10 degrees) and breathes (0.94 to 1.08) over 12 to 24 s on
   its own clock, transform only, no blur. When the field changes after the flood, the new forms swell in once (800 ms).
   The glows keep the field's ink at 4.5 to 1 or better (`GLOWS` in `lib/design/fields.ts`, pinned by test). The screen
   container stays transparent so they show through.
2. **Screen.** The current chapter's content.
3. **Chrome.** The segment bar, close, footer band and share pill. It never animates with the screen.

**Three beats per screen.** Times are ms from T0, the moment the screen becomes active (the F7 gate stays). Each
screen's numbers are in section 8.
- **Exit.** Outgoing content fades and moves 16 px out over 250 to 300 ms. Exit always comes before enter, so two
  numbers never overlap (motion.md constraint 1, kept).
- **Candle flood**, 600 to 700 ms:
  - 14 flat candlesticks with wicks rise from the bottom edge in the next field's color.
  - Stagger: `calc(abs(i - 7) * 30ms)`, so the center rises first.
  - Heights are seeded per screen, so they are deterministic.
  - The candles meet, the field becomes solid, and the candles drop away.
  - Going back runs the flood downward from the top (D-042's "back wipes down" kept).
  - Decorative and `aria-hidden`. It is never labeled or shaped as the wallet's chart.
- **Setup**, T0+0 to about T0+1,200. The setup line rises 12 px and fades in over 320 ms (copy in section 8).
- **Loud beat**, about T0+900 to T0+2,000. The screen's motif move.
- **Reveal**, about T0+1,800 to T0+3,400:
  - The hero lands (a count of 1.4 s where section 8 says count).
  - The sentence follows, then the rows at 250 ms apart.
- **Settle.** A tap during any beat jumps to the settled reveal; the next tap moves on (D-040 rule kept).
  Reduced motion mounts settled.
- **Ambient loop** from the reveal on: transform-only drift, rotation or boil. It pauses on `visibilitychange`
  and on hold.

**Rules lifted from motion.md section 1, constraint 5** (D-048):
- Loops are allowed in the ambient layer.
- More than one accent and more than one shape per screen are allowed.
- `clip-path` is allowed for the receipt edge, the tombstone tops and the flood.
- Hard offset shadows (no blur) are allowed on tilt slabs.
- Gradients are allowed only as masks and halftone fades. Never as a glossy or colored fill.

**Rules kept:**
- Animate `transform` and `opacity` only (plus `stroke-dashoffset` for draw-on).
- No blur, no overshoot, no bounce.
- Exit before enter.
- The count lands byte-equal on the engine value.
- Reduced motion has a full path.

**Reduced motion** (prefers-reduced-motion, or the in-app toggle that D-040 remembers):
- Screens cut, or crossfade in 150 ms. No flood.
- Every screen mounts settled. Ambient shapes are static, and the scribble shows one path.
- The in-app toggle also covers WCAG 2.2.2 (pause, stop, hide) for the ambient loops, so it stays reachable from
  Method.

**Performance budget** (wv2 section 6):
- At most 2 full-screen animating layers at once, and at most 40 small ones during a flood.
- At most 8 KB gz of added JS beyond the current route. No new runtime dependency.
- If a canvas is used, its DPR is capped at 1.
- Everything pauses when the tab is hidden.
- A 375 phone must hold 60 fps on the flood in Chrome's 4x CPU throttle. Check it once in Wave C.

## 7. Chrome

- **Segment bar.** Kept: one segment per screen, the current one fills.
  - Restyled: 3 px tall, ink at 25% opacity, the fill in full ink.
  - The segments still navigate (D-042).
- **Close (X).** Top right, 44 px target. It goes to `/`. New.
- **Hold to pause.** New.
  - A pointer held ≥ 250 ms anywhere on the screen pauses the staging and the ambient loop.
  - A "Paused" tag shows while paused. Release resumes.
  - The release that ends a hold never counts as a tap.
- **Tap zones.** Left 35% back, right 65% forward (current values, tests pin them). The tap hint is unchanged
  (D-045).
- **Footer band.** 36 px tall, 16 px side padding, inside the safe area, on every data screen:
  - Left: the logo variant from section 3 (at least 14 px tall) and the attribution text, 12 px Space Mono in
    the field's ink.
  - Right: a "Method" link that opens the existing provenance drawer.
  - No shape and no grain cross it.
- **Share pill.** At the bottom of every data screen, just above the footer band. Quiet and the same size on every
  screen.
  - It opens the existing share flow (the card's image and link).
  - It passes that screen's line as the post text if the flow accepts text; otherwise it jumps to the card.
  - No new endpoint.

## 8. Screens

Setup lines are examples. The copy lane owns the final wording in `lib/slides/copy.ts`. Every line must be true for
every wallet that reaches the screen. "Thin" means the 28K or FKey pattern: 5 or 6 screens, no win, few
counterfactuals, percentile hidden.

### Landing (`/`), night
- **Setup:** "Your Solana year", as an Anton marquee strip that crosses once and parks cropped. The comet tail
  draws on behind it.
- **Reveal:** the paste field and connect (existing parts restyled), the demo chips for the three baked wallets,
  and the sample line.
- **Loop:** the ring stack rotates slowly (lilac), and the scribble boils under "year".
- **Desktop:** the field fills the viewport; the stage column is 420 px.

### Loading, night
- Nothing shows for 300 ms, so baked reports don't flash.
- Then the ring stack speeds up, and the highlight steps one notch per **real** job stage, with the stage line
  swapping.
- When done, the candle flood runs in ultraviolet into the Intro.

### 1 Your year, ultraviolet
- **Setup:** tag `{period}` · `{short address}`, and the Anton display word "YOUR YEAR".
- **Beat:** the comet tail sweeps in from lower left to top right.
- **Reveal:**
  - With a missed or dodged sale: hero = the multiple ("12x") or the drop ("−87%"). The sentence is the hook,
    with the token on a lime tilt slab.
  - Thin wallet: hero = the trade count. The sentence is the count teaser ("14 trades, 6 tokens, and 3 of them
    didn't make it."). Same size, same shapes.
- **Fields:** the view-model's new structured `hero` (copy lane). Never parsed from the teaser string.

### 2 In numbers, sun (the receipt)
- **Setup:** "First, the receipt."
- **Beat:** the red ring stack expands from off-screen right.
- **Reveal:**
  - Hero = volume, counted, when `volumeUsd ≥ 1,000`. Otherwise hero = the trade count.
  - Then the receipt prints row by row (stepped, 120 ms per row): trades, tokens, active days, volume, fees
    (`fees.usd`; "not counted" when unknown, never $0), failed transactions.
  - Total line: the top token.
- **Thin:** the same receipt with fewer rows. Missing rows are dropped, not zeroed.
- **At 375x667:** the receipt may scroll with the More cue.

### 3 Best and toughest, coral
- **Setup:** "One trade went right." or "Two trades stood out.", depending on which of win and loss exist.
- **Beat:** a cream burst grows behind the hero slot.
- **Reveal:**
  - The best trade first. Hero = the multiple, with profit and hold days in one sentence ("on paper" when
    `realized` is false).
  - Then the toughest slides through (wv2 T7; exit before enter). Hero = the loss.
  - The token sits in a trading-card chip with its logo.
- **Thin:** with the loss only, one reveal and no slide-through.

### 4 The graveyard, night
- **Setup:** Anton display word "THE GRAVEYARD".
- **Beat:** dot-grid soil rises at the bottom edge.
- **Reveal:**
  - Hero = "N of M" (dead of checked, counted as integers).
  - The top three dead tokens rise from the soil as tombstones (stepped, 250 ms apart): logo or symbol, "lived
    N days" (`livedDays`), death date.
  - The rest become a ruled list of up to five rows. Beyond that, "+N more" opens Method.
- **Thin:** one dead token gets one centered tombstone at 1.4x scale. A full screen, not a sad list.

### 5 What if, mint
- **Setup:** "One sale, looked at again."
- **Beat:** the violet ring stack, then the two halves cover the slot.
- **Reveal:**
  - The halves open (kept from v2). Hero = the multiple or the drop.
  - Sentence: "You sold {token} {N} days before a {x}x." Or, when dodged, "…before it fell {pct}%".
  - Then the SOL rows, if `solStory` is complete.
- **Thin:** the screen is absent when there is no counterfactual. Never padded with `solStory`.

### 6 How you compare, pink
Hidden in production (D-036). The palette is reserved. Build nothing beyond the field until the sample passes.

### 7 Your card, lime (the poster)
- **Setup:** "So, who were you this year?"
- **Beat:** the card turns in (kept: turn reveal). The comet tail crosses the corner, and the scribble draws the
  outline once.
- **Reveal:**
  - Card title = the **archetype** (section 9) in Anton.
  - Three stat rows: trades, the dead tokens or the top token, and the lead line (missed sale, D-037).
  - The short address and the footer band.
- **Actions:** Share and Replay. The End row keeps "test again" (cube's Dec 3 ask).
- **Thin:** the archetype falls back to "The Quiet One". Missing rows are dropped.
- **At 375x667:** D-044's card rules stay.

### End, lime
"Replay", "Try another wallet" and "Method", plus the footer.

### Share page `/s/{id}` and the OG image
- The share image is its own poster on the lime field: archetype title, three rows, the comet tail, attribution
  bottom-left.
- The page around it uses the same field and the "Make yours" action (D-045).
- 1200x630 OG and 4:5 card, rendered by Satori with the fonts in section 4.

## 9. Archetype (new, deterministic, explained)

`lib/slides/archetype.ts`, a pure function of the report. The first rule that matches wins. Method shows the
matched rule as a "why" line, for example "Why: you sold one token 4 days before a 12x."

| Order | Name | Rule (all fields real; `priced` true where money is involved) |
|---|---|---|
| 1 | The One That Got Away | a `missed` counterfactual with `multiple ≥ 10` |
| 2 | The Sniper | `win.realized` and `win.holdDays ≤ 1` and `win.multiple ≥ 2` |
| 3 | The Escape Artist | a `dodged` counterfactual with `dropPct ≥ 50` |
| 4 | The Gravedigger | dead ≥ 3 and dead ÷ checked ≥ 0.4 (the graveyard's own denominator) |
| 5 | The Grinder | `tradeCount ÷ activeDays ≥ 20` |
| 6 | The Token Tourist | `tokenCount ≥ 10` and `tokenCount ÷ tradeCount ≥ 0.3` |
| fallback | The Quiet One | none of the above |

- No archetype comes from a placeholder or hidden section.
- "Night Owl" is out, because the busiest hour is UTC only.
- The names and the tone are a cube taste call (WAITING-ON-CUBE). Defaults apply until cube answers.

**Profit names.** Three different profit figures exist: the best trade's `profitUsd`, `solStory.yourResultUsd` and
`pnlTotalUsd`. Every place that shows one names which it is. The copy lane adds the labels; Method explains each.

## 10. What survives from style.md and motion.md

**Survives:**
- The 2 px focus ring.
- Contrast ≥ 4.5 for body text and ≥ 3 for text at 24 px and up.
- Mobile-first at 375.
- Bricolage.
- Tabular numerals where the face has them.
- D-043 money.
- The screenshot-loop exit gate (375x812, 375x667, 1280x800).
- The parts library rule (shadcn, beui, rareui; the look comes from this file).
- From motion.md: constraints 1 to 4, 6 and 7, the count hook, the T0 gate, the settle rule, back and keyboard
  (5.2), reduced motion and the D-044 card rules.

**Superseded:**
- style.md's three references and paper-and-ink palette.
- The single acid accent.
- radius 0 as an absolute. Shapes may be round; controls keep radius 0.
- The old type tokens.
- The "Banned" list items for gradient, shadow and texture.
- motion.md constraint 5, the 4.9 band and the side bands at 1280.

Both files get a banner pointing here.

**Tests.** Tests that pin the old look (class names such as `text-headline`, `py-5`, `gap-3`; the tokens pins;
Band) are rewritten against this file. Each lane report names every test it removed or rewrote and the clause of
this file that replaces it. Tests on data, honesty, attribution, money, navigation and accessibility are not touched.

## 11. Honesty checks for the build

- The candles in the flood are decoration. No axis, no label, no tooltip, nothing that reads as "your chart".
- No number appears that the report does not hold. Shapes carry the thin screens.
- The synthetic demo wallet, if any, is never shown as a real result.
- The percentile stays hidden (D-036), and nothing elsewhere mentions it.
- Every data screen keeps the footer band. The share image keeps its attribution.

## 12. Build lanes

All lanes are Sonnet, in the main checkout, on disjoint files. Each commits with explicit paths and never pushes.
They run targeted tests while iterating and leave the full gates to the orchestrator. Each final report covers:
- files touched;
- tests added, removed or rewritten, with the clause that justifies each;
- screenshots taken;
- what it saw outside its scope.

**Wave A, foundation, in parallel:**
- **A1 tokens.**
  - Files: `lib/design/tokens.ts` (adds `fields`, `wrappedType` and `heroFit`; keeps the old exports until Wave C),
    `tests/lib/design/*`, `app/globals.css` (field CSS variables `--field`, `--ink`, `--accent`, `--accent-2`
    under `[data-field="…"]`; type utilities; `.field` grain), `lib/slides/fonts.ts`, `public/fonts/*`.
  - Tests: a WCAG contrast test over the section 3 table and a neighbor-color test over every skip pattern.
- **A2 kit.**
  - Files: `components/kit/*` (comet, ring stack, burst, dot grid, tilt slab, scribble, tombstone, receipt shell,
    trading-card shell, grain), `app/dev/kit/page.tsx` (`notFound()` in production), `tests/components/kit/*`.
- **A3 stage.**
  - Files: `components/stage/*` (Backdrop replaces Band; the candle flood; the field per screen; the beat machine;
    hold to pause), `components/slides/StoryShell.tsx` and `Deck.tsx` (chrome: bar, close, footer band, share
    pill slot), `lib/motion/*`, and their tests.
- **A4 copy and model.**
  - Files: `lib/slides/copy.ts`, `lib/slides/view-model.ts` (additive: `setup`, `hero`, `archetype`, profit
    labels), `lib/slides/archetype.ts`, tests.
  - Additive only, so the current slides still compile.

**Wave B, screens**, after Wave A is gated and pushed. One lane per row, each owning its component and its tests:
- B1 Intro
- B2 In numbers
- B3 Best and toughest
- B4 Graveyard
- B5 What if
- B6 Card and End
- B7 Share page, OG image and `lib/card/*`
- B8 Landing, Loading and not-found

**Wave C:**
- The screenshot loop on the three sizes for three wallets, and the frame check.
- Fixes.
- Removal of the dead old-look exports.
- Gates, push, and the production checks.
- Then cube's sign-off (D-041), then the video.

**Servers.** During a wave the orchestrator runs one shared `next dev` on port 3100 with `DEMO_WALLETS` set, and
stops it after the wave. Lanes screenshot against it with `cdp-tools/shot.mjs` and their own headless Chrome on
their own CDP port. They only open `/`, `/dev/*` and `/w/<baked demo address>`.


## Amendment, Dec 4 2026 (Wave C, lane U1, step 1)

Cube asked for one higher, unified look instead of thirteen posters (D-056). This amendment overrides the matching
lines above; the code follows it (`lib/design/fields.ts`, `lib/design/tokens.ts`, `app/globals.css`).

**Fields.** One palette: night `#0E0B14`, ultraviolet `#2B1BD6`, sun `#FFD400`, coral `#FF5A3C`, pink `#FF8FC7`,
plus one F6 slot, `sky` `#6EC6F5` (the o1 value, **provisional: the art pick may retune it**, and the tests recompute
every contrast from the token, so retuning is one hex in `fields.ts` and `globals.css`). Lime `#D8FF3D` is a small
accent on night and ultraviolet only, never a field. **No green field anywhere the deck can resolve (D-052).**
The section 3 table rows for What if (mint) and Your card, End (lime) are superseded:

| Slot | Preferred field (`PREFERRED_FIELD`, provisional until the art pick) |
|---|---|
| intro | ultraviolet |
| totals | sun |
| trades | coral |
| graveyard | night |
| what-if | sky |
| percentile (hidden) | pink |
| card | sun |
| Landing, Loading, End | night |

`mint` and `lime` remain in `FieldName` for now as deprecated aliases (`mint` is `sky`, `lime` is `sun`) so other
lanes keep compiling. Step 2 deletes them once nothing uses them. The order rule above ("seven distinct colors") no
longer holds: neighbors are decided by `PREFERRED_FIELD` and then re-run after skips (V1's `assignFields`). The one
shape where two neighbors prefer the same field is intro, totals, card with every middle screen skipped (totals and
card are both sun); the re-run resolves it.

**Type scale.** Sentence 17 px (was 20), tag and footer 11 px (were 12), hero gutter 48 px (two 24 px margins) with
a 30svh cap, and a 0.14em bottom pad on the hero so the tag clears a comma. Headline 36 (32 short), row 22 with a 28
numeral, display-word 56 to 72 and body 16 are unchanged. A tag that shares a word with the hero's unit is dropped.

**Margin and chrome.** One 24 px margin at 375 (`--margin`, `wrappedChrome.marginPx`). One chrome position: the tag
top-left, the attribution at the bottom. This supersedes "a tag above the hero" where a screen has no hero tag.

**Invariant text.** Invariant 6 now reads "five rows at most, except the receipt's six" (trades, tokens, active
days, volume, fees, failed), which is what screen 2 already prints.
