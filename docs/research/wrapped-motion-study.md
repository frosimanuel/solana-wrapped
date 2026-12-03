# Wrapped motion study (lane 28)

Status: research, 2026-12-03. Input to the v2 experience and motion spec that replaces `docs/design/motion.md` (D-038).
Authority order: `docs/VISION.md` > this file. Nothing here is built yet.

**Evidence, updated after the clips (D-039).** The Fast Company 2026 article still cannot be fetched (HTTP 403), but its
publisher text and seven of its clips were downloaded locally by the coordinator and studied frame by frame. Those clips are
GIF-style mp4s of 1614x908 at 25 fps, 4 to 8 s each, showing several phone mockups side by side with one active. They give
real timings for the 2026 edition. They do not show the swipe or hold mechanics, any audio, or what happens between two
whole stories. Labels used below:

- **[S]** stated by a source I read (section 1).
- **[C]** measured from a clip (section 2.2). Frame n is at (n-1) x 40 ms. Where I only had the 4 fps contact sheets the
  value is marked "+-250 ms"; where I read individual frames it is "+-40 ms".
- **[M]** general knowledge from memory, not verified here.
- **[P]** my proposal for this product, not a claim about the reference.

Media stayed in the scratchpad, nothing from it is in the repo, and nothing from it may ship. Every duration in section 5 is
[P], derived from a [C] timing and then tuned for our flat look.

## 1. Sources

Read and useful:

| # | Source | What it gave |
|---|---|---|
| 1 | Spotify newsletter, Wrapped 2026: https://spotify.substack.com/p/spotify-wrapped-2026 | 2026 look "draws on the look of the globe and the contour lines of topographic maps". "For the first time, some visuals respond to audio, so abstract shapes move with the sound." Story list: Intro Track, Sound Status, Top Playlists, Listening Place (filmed footage of 25 settings), Your Year as a Book, Top Artist Trading Cards, Audio Twin, Time Machine, Listening Age. Intro Track lets you rewind to the first song of the year. Listening Receipts open from an icon bottom right. No motion specs. |
| 2 | Spotify newsroom, 2025 experience: https://newsroom.spotify.com/2025-12-03/2025-wrapped-user-experience/ | New playback controls: "adjust the speed of your experience and revisit specific moments" without restarting. Wrapped feed as a hub. Share card on each data story. Artist thank-you clips (audio and video). No gesture or motion detail. |
| 3 | Contra, motion designer portfolio for 2025: https://contra.com/p/WcBPgYQq-spotify-wrapped-2025 | Best technical source. Animations built in Rive, following motion guidelines from the studio Vucko. Rive files are real-time assets driven by each listener's data, not video. Four motion designers did the opening, Listening Age, top artist reveal, Top Artists Race. Rive draws the art; **text and buttons are native**. Layouts reflow around data length (short genre name = one-line bar, long = two-line). One 9:16 artwork re-anchors to four breakpoints from 320x568 to 428x926. On the Top Song quiz "rows light up as the text moves". |
| 4 | Rive case study: https://rive.app/blog/spotify-used-rive-for-spotify-wrapped-2025 | Vendor write-up. Wrapped is built from reusable pieces: layouts, transitions, badges, charts, share cards. Workflow: prototype motion with dummy data, then drive with real data. "Top Artist Sprint" shows top artists shifting rank month by month (data as motion). The system survived text length variation and last-minute changes. |
| 5 | TechCrunch, 2025: https://techcrunch.com/2025/12/03/spotifys-2025-wrapped-becomes-a-multiplayer-experience | Top Song Quiz: "try to guess which top song soundtracked your year before seeing the results". Wrapped Party, up to nine friends, live group awards. |
| 6 | Envato Elements, 2025 aesthetic: https://elements.envato.com/learn/spotify-wrapped-design-aesthetic | Typography and motion feel: condensed italic type, black, white, green, red palette, geometric Bauhaus shapes, flat and grunge graphics. Motion "subtler than earlier years but gritty, organic, stop-motion", "psychedelic animations over clean black or white backgrounds", transitions with "a retro French New Wave feel, with jaunty movement and noisy overlays". Artist data in "teardrop-shaped animations that flow and overlap". Secondary source, opinion. |
| 7 | Alex Jimenez, design substack: https://alexjimenezdesign.substack.com/p/three-design-elements-that-made-spotify | Text stays on flat color fields while the shapes get wild. Numbers used as graphic shapes: enlarged, cloned and repeated into patterns, "more powerful when animation was applied". Each theme is a cascade of two or three looks: animated intro panel, then a plain text screen, then a share layout; a jump to a larger condensed face. No timings. |
| 8 | It's Nice That, 2022: https://www.itsnicethat.com/features/spotify-wrapped-campaign-identity-2022-graphic-design-301122 | Each shape layer has its own "behaviour" and "personality"; "all the shapes have their own motion language". Opening: a grid of eight forms cycling rapidly through palette colors; overlapping shapes morphing on black. A 250-page toolkit for agencies. |
| 9 | The Brand Identity, 2023: https://the-brandidentity.com/interview/raw-playful-and-laced-with-a-chaotic-energy-we-dive-into-the-making-of-spotify-wrapped-2023 | "From the very first part of our explorations, we look for design solutions that can naturally move." Test: does it keep its integrity as it scales big to small. Nothing on transitions. |
| 10 | Fast Company 2025 mirror (via search result): https://fastcompanyme.com/?p=46098 and Hypebeast: https://hypebeast.com/2025/12/spotify-wrapped-2025-marc-hazan-interview | 2025 look: mixtape and DIY, black and white base, color reserved for artist images and covers, handmade cut-outs and doodles. "Chaos and clarity" tension (Spotify creative director, via newsroom coverage). No motion detail. |
| 11 | Spotify Design 2022 motion article (found by search, **not read**): https://spotify.design/article/making-moves-designing-motion-for-2022-wrapped | Redirects to a 404. A search summary says it describes motion templates for in-app data stories and Lottie as the implementation. Treat as unverified. |
| 12 | Fast Company 2026, "Inside the design of Spotify Wrapped 2026": https://www.fastcompany.com/91650768/spotify-wrapped-2026-inside-the-design (publisher RSS text read locally; page itself 403) | In its own words the piece says: the 2026 interface puts the user in charge of pace by swiping, TikTok or Reels style, instead of timed cards; an aura-like glow pulses with the music and the movement of the finger; objects are physical metaphors (a vinyl box, a pack of trading cards, a receipt); Party is asynchronous; the Listening Place content was filmed rather than generated, and the team chose not to use AI art; the design takes the whole year. Seven clips from it are studied in 2.2. |

Could not read:

- Creative Review on the 2026 campaign https://www.creativereview.co.uk/spotify-wrapped-2026-global-campaign/ : 403. Search summary only (psychedelic art direction, neon palette, morphing shapes that follow the rhythm of top songs). Unverified.
- Fast Company page itself and any Wayback copy: not fetchable. The publisher text and clips were provided locally.
- rareui.com: Vercel security checkpoint on every path (HTTP 429, then a challenge page). I did not try to get around it. I listed nothing from it.
- Video of the full 2026 story, swipe and hold behavior, and anything audio: not seen. The clips are short loops.
- Production app and the example wallet: I fetched the HTML only (no browser). The page server-renders the loading state, so I did not see the baked report. The slide structure comes from the repo docs and components instead.

## 2. Motion grammar (what the reference does, in words)

What is actually established is small. I keep the facts separate from the common pattern.

**Established [S]**

1. **Story format.** One vertical 9:16 card at a time, exported to social, with a share card per data story (sources 2, 4).
2. **Motion is data-driven, not video** (3, 4). Art moves in a runtime asset fed by the listener's numbers; layouts reflow to data length.
3. **Art animates, text sits on flat color.** Wild shapes behind, plain type on a flat field (3 for the native text split, 7 for flat fields).
4. **Each theme is a short cascade** (7): animated intro panel, then a calm text screen, then a share layout. Contrast of loud and quiet is the rhythm.
5. **Numbers and words are shapes** (7): big, cloned, repeated into patterns; a jump to a larger condensed face.
6. **Shape layers have their own motion personality** (8): overlapping forms morph, a grid of forms cycles colors on the opening.
7. **Data as motion** (4): top artists change rank month by month ("Top Artist Sprint"); a "race" screen (3).
8. **Interactive beats** (5, 1, 2): guess the top song before the reveal; rewind to the first song; browse earlier years; icon opens a receipt; speed control and revisit a moment.
9. **Audio reactive in 2026** (1): shapes move with the sound. Fast Company's text (source 12) says the glow also follows the finger; the clips show the loops but not the finger coupling.
10. **Sound exists**: artist thank-you clips (2) and the music itself driving visuals (1). No source describes interface sound effects.

**Correction to the first draft.** I had assumed tap-through cards with dwell timers, and listed auto-advance as an open
question. The 2026 article says the opposite: the user sets the pace by swiping, and the clips show every beat settling and
then holding with no timer-driven exit. Auto-advance is therefore not part of the reference; section 5.2 follows.

**Common story-app pattern, still unverified for this reference [M]**: segmented progress on top, tap right or left, hold to
pause. Nothing in the clips or article confirms or denies these.

### 2.1 What the clips show, in one paragraph

Each clip is one story sitting among its neighbours in a row of phones, with a slow dark-to-dark background glow behind all of
them that shifts hue between clips (green, violet). Inside the active phone the same four-part rhythm repeats: (1) the
previous object is still there as the starting state; (2) one hero object or number changes by a physical move (counts,
opens, flips, wipes up); (3) text stages in around it, in order; (4) everything holds still, except one ambient loop (a
glowing rim, sparkles, a drifting band) that never stops. Nothing is cut. A change is always a move of something already on
screen. That continuity is the main thing to copy.

### 2.2 Per-clip timelines

Clip rate 25 fps, so 1 frame = 40 ms. Ease is inferred from spacing of positions across frames, not read from code.
"Hold" = nothing the viewer perceives as motion except the ambient loop.

**g-1, count-up stat (149 frames, 5.96 s). Coordinator guess "strong ease-out, about 2 s": corrected.** Frame reads +-40 ms.

| Beat | Frames | ms | What moves | Ease (inferred) |
|---|---|---|---|---|
| Zero held | f1 to f7 | 0 to 240 | nothing; arc shapes drift | hold |
| Integer count | f7 to f47 | 240 to 1840 | the number steps up in integers; spacing between step times is nearly even, so it reads as a near-linear count | linear for ~1.3 s, then ease-out over the last ~300 ms |
| Land | f47 | ends ~1760 to 1840 | final value reached; no overshoot | ease-out tail |
| Caption | ~f55 to f70 | ~2200 to 2800 | rule and caption fade in under the number | fade, ~400 ms |
| Hold | f70 to f149 | 2800 to 5960 | arc rings drift slowly | hold plus ambient loop |

I could not establish the loop period of the arcs (my comparison script failed and was discarded).

**g-2, heart object (200 frames, 8 s). +-250 ms (contact sheet).**

| Beat | ms | What moves | Ease |
|---|---|---|---|
| Arrive | 0 to ~500 | object comes into focus (blurred to sharp) | ease-out |
| Glow hold | ~500 to ~3500 | object sharp with a pulsing glow | hold plus pulse loop |
| Open | ~3500 to ~4200 | object splits into two halves revealing a second state | ease-in-out, ~700 ms |
| Hold | ~4200 to 8000 | second object holds | hold |

**g-3, playlists (200 frames, 8 s). +-250 ms.**

| Beat | ms | What moves | Ease |
|---|---|---|---|
| Vortex to stack | 0 to ~750 | a spiral object collapses into a stack of covers | ease-out |
| List reveal | ~750 to ~1500 | four lines of text appear one after another, top to bottom | stagger, ~250 ms apart |
| Focus cycle | ~1500 to 8000 | highlight moves from one cover and line to the next on a ~2 to 3 s repeat, others dim | step plus ease, loops |

**g-4, portal then wipe (199 frames, 7.96 s). Frame reads +-40 ms.**

| Beat | Frames | ms | What moves | Ease |
|---|---|---|---|---|
| Headline in | f1 to f6 | 0 to 200 | three-line headline fades in on a dark oval inside a glowing rim | fade, 200 ms |
| Portal hold | f6 to f76 | 200 to 3000 | rim hue cycles continuously; headline and small line are still | hold plus ambient loop |
| Wipe up | f76 to f86 | 3000 to 3400 | the whole card moves up and out while a full-bleed picture rises from the bottom; for a few frames both are visible, joined at a straight horizontal edge | ease-in-out, ~400 ms |
| Title in | f86 to f91 | 3400 to 3600 | title text fades in over the picture | fade, 200 ms |
| Picture alive | f91 to f111 | 3600 to 4400 | the photo itself moves (a filmed subject) | in the footage |
| CTA in | f106 to f116 | 4200 to 4600 | pill button and body line stage in | fade and rise, ~300 ms |
| Hold | f116 to f199 | 4600 to 7960 | nothing | hold |

**g-6, trading card (103 frames, 4.12 s). Frame reads +-40 ms.**

| Beat | Frames | ms | What moves | Ease |
|---|---|---|---|---|
| Card seen from the back | f1 to f4 | 0 to 120 | dark card sits in the phone | hold |
| Turn to edge | f4 to f13 | 120 to 480 | card turns around its vertical axis until only a thin vertical line shows | ease-in, ~360 ms |
| Turn to face | f13 to f25 | 480 to 960 | card turns back out, now facing the viewer, still dark | ease-out, ~480 ms |
| Face reveal | f25 to f40 | 960 to 1560 | the artist picture and the shimmer come up on the card face | fade, ~600 ms |
| Label | f25 to f31 | 960 to 1200 | small "Your top artist" label fades in above | fade, 240 ms |
| CTA | f46 to f50 | 1800 to 1960 | pill button fades in below | fade, ~200 ms |
| Hold | f50 to f103 | 1960 to 4120 | tiny sparkles twinkle around the card the whole time | hold plus ambient loop |

**g-8, age check (204 frames, 8.2 s). +-250 ms.** Starts with a set of round avatars already placed; one avatar slides
into a ring (about 0 to 1.5 s); a flat card stack below holds; at about 4.5 to 5.5 s a ripple of rings expands from the
chosen avatar and a pill button fades in at the top; hold. The motion is "pick one, ripple outward, show the next control".

**g-9, listening places (151 frames, 6 s). +-250 ms.** Two small spheres overlap and settle into a pair of discs at the start
(about 0 to 1 s); a globe sits behind and a colored band drifts slowly across the phone bottom for the whole clip; text and
the button are still. The band drift is the only constant motion, and the drift speed is slow enough that it reads as
breathing rather than movement.

### 2.3 Reusable patterns (named, timed, with the reference clip they come from)

| Pattern | Timing [C] | Source clip | What it is |
|---|---|---|---|
| **Count to value** | 240 ms hold of zero, ~1.5 s near-linear integer steps, ~300 ms ease-out landing, no overshoot | g-1 | Hero number reaches the true value and stops. Caption comes ~400 ms after landing. |
| **Rim hold** | 200 ms in, ~2.8 s hold with a looping rim | g-4 | A statement sits inside a framing shape that stays alive. The viewer has time to read. |
| **Wipe up** | ~400 ms, ease-in-out | g-4 | One card leaves up, the next rises from below, joined at a flat horizontal seam. Both move. No blank frame. |
| **Turn reveal** | ~360 ms in, ~480 ms out, face content fades over the next ~600 ms | g-6 | An object turns edge-on and comes back showing the answer. |
| **Open in halves** | ~700 ms | g-2 | One object parts into two and shows what was inside. |
| **Staged text** | 200 to 250 ms fade, ~250 ms between lines | g-3, g-4, g-6 | Lines appear in reading order after the move ends, not during. |
| **Ripple** | ~1 s | g-8 | Rings expand from the thing you picked, then the next control appears. |
| **Focus cycle** | one item every ~2 to 3 s | g-3 | One row lit, the others dimmed, steps down the list on a loop. |
| **Ambient band** | continuous, slow | g-1, g-4, g-6, g-9 | One looping background element the whole time; it never carries data. |

**Hand-over between screens (the continuity rule).** In the clips the neighbouring phones are visible and the background
glow changes hue under all of them, so the viewer reads the sequence as one surface that moves, not separate pages. Three
mechanisms recur: (a) a shared background element that never resets (the glow, the band); (b) a hero object that finishes
one move and the next move starts from that final state (g-2 open, g-6 turn); (c) a wipe up where the old card is carried
out by the new one (g-4). Nothing fades to black or cuts. We copy all three (section 5.1).

## 3. General pattern vs the reference's own

Allowed for us (anyone's technique, no expression copied):

- Story format, segmented progress, tap zones, hold to pause, a speed or pause control.
- Cascade rhythm: loud arrival, quiet reading screen, then share layout.
- Count-up and digit-roll numbers, teaser line then beat then number.
- Wipe and cover transitions with a flat color field; kinetic type (words entering one by one, a number scaling in).
- Numbers as graphic shapes (big, repeated, cropped); data as motion (a rank race, bars growing).
- Guess before reveal; rewind or replay; per-card share.
- Shapes that react to a signal. Ours is not audio; see section 5 (the loading wait).
- Reduced-motion path, text and buttons native HTML on top of animated art.

Owned by the reference, we do not use:

- Its art: topographic contour lines and globe imagery (2026), teardrop forms, doodles, cut-outs, grunge textures, the 3D Wrapped logo, filmed footage, original illustrations.
- Its palette and type: the green and black identity, neon palette, condensed italic faces, mixtape and cassette-label styling.
- Its layouts and named features: Listening Age, Clubs, Trading Cards, Audio Twin, Time Machine, Sound Status, Receipts, Party, the quiz as a branded set piece.
- Its music and audio-reactive visuals as a signature.
- Its name: product copy, README and UI never say it (VISION rule). This study may, for reference only.

Our look stays `docs/design/style.md`: paper `#F4F1EA`, ink `#111111`, one accent `#FF4F00`, Bricolage Grotesque, radius 0, no gradient, blur or shadow. The immersion comes from motion of flat blocks, type and numbers, which is also the one thing the reference uses a lot of (point 3 above).

## 4. Parts and libraries

### 4.1 Components (parts come from libraries, look from style.md)

Read on beui (MIT, installed with `npx shadcn@latest add @beui/<slug>`; built with Motion and Tailwind per the site). Index: https://beui.dev/components/motion . Per-component pages from https://beui.dev/llms.txt :

| Need | Component | URL | Fit |
|---|---|---|---|
| Hero number reveal | Number Ticker (digits roll like reels) | https://beui.dev/components/motion/number/ticker.md | Best fit. Digit roll is a `translateY` of a strip, so no layout work. Check it respects tabular figures and a final-value settle. |
| Count up | Animated Number (counts when scrolled into view) | https://beui.dev/components/motion/number/animated.md | Trigger is scroll-in-view; ours is slide-active. Reuse the easing idea, drive it from slide state. |
| Value changes in fixed slots | Digit Swap | https://beui.dev/components/motion/number/digit-swap.md | Good for the percentile and the what-if "days" number when the card cycles. |
| Headline arrival | Text Reveal (words or letters slide up with a spring and soft blur) | https://beui.dev/components/motion/text-animation/reveal.md | **Drop the blur** (style.md). Keep the slide-up and per-word stagger. |
| Name change, grave rows | Text Cascade, Text Scramble | https://beui.dev/components/motion/text-animation/cascade.md , https://beui.dev/components/motion/text-animation/text-scramble.md | Scramble suits the loading wait (a token code settling into a real ticker). Check it never shows a wrong real-looking name. |
| Hand-off between slides | Wave Reveal (a wave carries one screen into the next) | https://beui.dev/components/motion/wave-reveal.md | Idea fits; its look is colorful and curved. We would restyle to a flat accent block with square edges, or write our own (section 5.1). |
| Wipe via clip-path | Theme Toggle (View Transition API with rectangle, circle or slat reveal) | https://beui.dev/components/motion/theme-toggle.md | Reference for how to use View Transitions with a clip-path wipe; not a component we need as is. |
| Marquee | Marquee | https://beui.dev/components/motion/marquee.md | For the loading wait (tokens found so far scrolling). Pause-on-hover is built in; we also need a pause under reduced motion. |
| Other beui motion parts worth a look | Scroll Animation, Shared Layout Background, Tabs, Card Dealer (blocks) | https://beui.dev/components/motion/scroll-animation , https://beui.dev/components/motion/shared-layout-bg , https://beui.dev/components/blocks/card-dealer | Card Dealer is a candidate for the "card assembles" finale; not inspected. |

rareui (https://rareui.com): **not readable in this lane** (checkpoint). Someone with a browser should open it and list text reveal, ticker and marquee parts. Do not assume it has any.

shadcn/ui (https://ui.shadcn.com) has no motion parts of its own beyond Radix open/close transitions (memory); use it for the static controls.

### 4.2 Motion library recommendation

**Pick: `motion` (motion/react) 14.14.0**, plus the CSS we already have (`tw-animate-css`) for simple arrivals.

Facts, all checked 2026-12-03 unless marked:

- `motion@14.14.0`, published 2026-11-13 (20 days old; a `15.0.0-alpha.0` exists, 2026-12-01: do not use). License MIT. Peers: react `^18 || ^19`. Depends on `framer-motion` 14.14.0 and `tslib`. (`npm view`.)
- Size, measured with esbuild minify + gzip -9, react external, in a scratch dir:
  - `LazyMotion` + `domAnimation` + `m` + `AnimatePresence` + `MotionConfig`: **34.2 KB gz**.
  - Full `motion` component: 47.8 KB gz.
  - Vanilla `animate` from `motion/mini` (WAAPI based): 3.3 KB gz.
  - The docs' "about 5 kb with LazyMotion" is the initial render only; the feature bundle loads on top (https://motion.dev/docs/react-lazy-motion). Use 34 KB as the planning figure.
- Reduced motion: `<MotionConfig reducedMotion="user">` turns off transform and layout animations for users with the OS setting and keeps opacity and color (https://motion.dev/docs/react-accessibility). That matches our rule "full non-animated path", but we still need our own switch (section 5.9) because the setting is often off.
- SSR and Next 16 App Router: components need `"use client"`; initial styles render on the server. The repo's slides are already client components (`StoryShell.tsx` is `"use client"`).
- Why not the others:
  - **GSAP 3.15.1** (2026-11-04): 28.4 KB gz for `gsap.min.js` (my gzip of the jsdelivr file), no React dependency, strong timelines. License is GSAP's "Standard no charge" license (https://gsap.com/standard-license, not read; free to use from memory). There is a `4.0.0-beta.5`. Timelines are imperative and need manual cleanup in React; the beui parts we want are built on Motion, so we would run two engines. Choose GSAP only if cube wants a long scripted finale timeline.
  - **CSS + WAAPI only**: free, and fine for arrivals, loops and the wipe block. Weak at exits (needs presence tracking), interruptible hand-offs and press-and-hold gesture state. Plan: CSS for anything that is one element and one-way; Motion for the hand-off, presence and number reveals.
  - **View Transitions API**: not the base. Partial browser support (memory), slides are client state not navigations, and the v1 spec found no `viewTransition` option in Next 16.4.6's config schema (`docs/design/motion.md` line 194; I did not re-check). A progressive enhancement for one cross-route moment (landing to loading) at most.
- Rule: every animated property is `transform` or `opacity`, with the exceptions in section 6.

## 5. Proposals per screen

Rule that decides every proposal: **copy the reference's structure as literally as the flat look and D-038 allow.** The
translation table for the effects we cannot use:

| Reference effect | Flat translation |
|---|---|
| Glowing, hue-cycling rim (g-4) | 2 or 3 concentric square-cornered flat bands that breathe (scale 1 to 1.03, 4 s alternate) and step through ink, accent and rule color by opacity of stacked layers |
| Blurred-to-sharp arrival (g-2) | opacity 0 to 1 over 500 ms, no blur |
| Holographic shimmer on a card (g-6) | a flat diagonal stripe (one solid color, 12 percent opaque) crossing the face once in 500 ms |
| Sparkles (g-6) | 5 or 6 tiny solid squares that twinkle by opacity steps |
| Background glow that shifts hue (all) | the persistent band layer in 5.1 recolors by crossfading two stacked flat layers |
| Filmed footage inside the card (g-4, g-9) | not used; we have data, not footage. The "picture alive" beat becomes a chart or a row |

Vocabulary used below (patterns from 2.3):

- **Wipe up**, **Count to value**, **Staged text**, **Rim hold**, **Turn reveal**, **Open in halves**, **Ripple**, **Focus cycle**,
  **Ambient band**.
- Easing: ease-in-out for moves, ease-out for landings, linear for the count body. No spring, no overshoot anywhere; a loss
  slide never bounces.
- A tap during any beat jumps the slide to its settled state in the same frame; a second tap advances. Settled frames are
  always legal screenshots: tone, sign glyph, unit and the attribution footer are static DOM from frame 0.

### 5.0 Mimic map (one line per screen; details in 5.1 to 5.8)

| Screen | Closest clip and pattern | Route and dependency |
|---|---|---|
| Hand-off between all screens | g-4 Wipe up, 400 ms, plus persistent Ambient band | Motion (`AnimatePresence`, interruptible); band is CSS only |
| Loading | g-4 Rim hold with real stage text | CSS only for the rim; Motion only for the exit wipe |
| Intro | g-4 Rim hold, 200 ms headline, 2.8 s hold | CSS only |
| Totals | g-1 Count to value, caption 400 ms after landing | Motion `animate` (mini, 3.3 KB) or a 20-line rAF hook; band CSS only |
| Trades | g-1 count for the best result, g-3 Staged text for facts | Motion `animate` plus CSS |
| What if | g-2 Open in halves, number already final underneath | CSS only (transform transition on a class) |
| Graveyard | g-3 Staged text, then Focus cycle, ink | CSS only |
| Percentile | g-1 count, then g-8 Ripple from the bar marker | count via Motion `animate`; ripple CSS only; markers are SVG rects |
| Card | g-6 Turn reveal, label, CTA, twinkle squares | CSS only (3D transform) |
| Finale end of deck | g-9 settle: the band keeps breathing, Replay rises in | CSS only |

Nothing in this map needs canvas. SVG is used only for the concentric bands and the percentile markers (static shapes
animated by CSS transform). Canvas would only matter if we added audio-reactive shapes, which we do not.

### 5.1 The hand-off: Wipe up, and what never resets

Mimics g-4 (3000 to 3400 ms). **Both cards move**: the outgoing slide translates 0 to -100% while the incoming slide
translates 100% to 0, 400 ms, ease-in-out, joined at a flat horizontal seam, no blank frame. Forward = up, back = down.

Two things we add so the D-038 rules hold:

1. **The incoming slide arrives in its pre-reveal state.** Its hero number slot is empty (only the label and teaser line are
   present), so during the 400 ms the only hero number on screen is the outgoing one, already final. Count to value starts
   only after the wipe lands. This is how "two different numbers never overlap" holds with a two-card wipe.
2. **Persistent Ambient band.** A fixed layer behind the slides holds the concentric flat bands. It does not reset between
   slides. On paper slides the slide backgrounds are transparent so the band shows and the seam is invisible (content
   slides over a surface that stays); on ink slides (graveyard, card) the incoming slide brings its own ink background, so
   the seam shows, like g-4. Recolor between moods by crossfading two stacked band layers (opacity, 400 ms), never by
   animating a color.

Top bar, progress and the attribution footer sit above all of it. Rapid taps: finish the running wipe at once, start the
next; never queue more. Route: Motion (`AnimatePresence` with two layers) for interruptibility; the band is CSS keyframes
(`transform: scale`), zero JS.

### 5.2 Pacing and controls: the user drives, with the finger following

The article's central claim is that the reader sets the pace by swiping. So the reference has **no timed cards**. We follow:

- **No auto-advance by default.** Every slide runs its reveal, then holds forever with only the Ambient band moving. This also
  satisfies `docs/design/slides.md` section 1 (WCAG 2.2.1) with no exception to write, and closes the old open question.
- **Finger-follow drag** (the closest thing to the "responds to your finger" claim): while dragging up, the incoming slide
  follows the finger 1:1 (`translateY` from a CSS variable); release past the existing `StoryShell` threshold (48 px or
  0.3 px/ms) finishes the Wipe up in the time left; otherwise it settles back in 200 ms. Taps and keyboard still advance.
  The band could also shift a few pixels with the drag (transform only). I could not see the reference's drag, so the
  coupling is [P].
- Progress segments mark position in the deck, not time. Optional "Autoplay" switch, off by default, 8 s per slide, for demo
  recordings; not in the first build.
- A visible pause control is only needed if Autoplay exists.

### 5.3 Hero number template: Count to value (g-1)

Timeline [P, from g-1 [C]], starting when the wipe lands (t = 0):

1. 0 to 240 ms: the number reads **0** in final format (unit and sign already in the DOM in tone color). Hold.
2. 240 to 1740 ms: count up in steps, near-linear. About 40 steps for big values, true integer steps for values under 40.
   Width never changes (tabular figures, fixed slot).
3. 1440 to 1740 ms: the last ~300 ms ease out and land on the true value. No overshoot. After this the value never changes.
4. 2140 ms (400 ms after landing): rule and caption fade in, 400 ms.
5. Settled at about 2.6 s. A tap before then writes the final value at once.

Only this count may show a non-final value, and it always ends on the true one. For a value that is a ratio or has
decimals (a 4.2x multiple), count the integer part with decimals shown at the final precision once the value passes its
last integer. Rule: if the true value is 0, there is nothing to count; show it and run steps 4 and 5.

Two different hero numbers: slides with a best and a toughest run the best count, hold 500 ms, then stage the toughest in
under it (Staged text, final value, no count, smaller). One number has already ended; the other never counts. If cube
prefers strictness, split them into two slides.

### 5.4 Landing

Headline sets in Staged text (200 ms fade per line, 250 ms apart), then the field, then the button; under 1 s. Behind it the
Ambient band (CSS only). Submit starts the Wipe up into the loading screen, so landing to loading already feels like a
story card. Route: CSS only for the arrival and band; Motion for the wipe.

### 5.5 The loading wait: Rim hold with real stage text (g-4)

Same structure as g-4's first 3 s: a statement inside a framing shape that stays alive. The framing shape is the concentric
band stack, breathing and stepping colors on a 6 s loop. The statement is the **real stage line** from the job (copy exists
in `ReportRunner.tsx`); when the stage changes, the line fades out and the new one in, 200 ms each. Never invented progress:

- Counters ("found 412 so far", "pricing 37 tokens") update in place when a poll delivers a new value, with no interpolation.
  The count-up rule is only for the landed hero number, never for poll values.
- A progress bar appears only when the job reports `percent`. The band loop speed never changes with progress.
- Optional ticker rail of tokens actually found (new ones slide in from the right on a poll); empty until the job reports.
- When the job finishes, the loading card leaves up and the Intro rises from below (Wipe up). A baked wallet that finishes in
  under 2 s skips the rail and goes straight to the wipe.

Route: CSS only for rim and stage fades; Motion only for the exit wipe.

### 5.6 Slides, each mimicking its closest clip

Beats below start when the Wipe up has landed. All durations [P], from the [C] timings in 2.2.

**Intro (g-4 Rim hold).** The statement "Your 2026 on Solana" sits inside the concentric band stack. Headline fades in
200 ms, then holds 2.8 s with the bands breathing and stepping colors (the rim loop). The teaser ("14 trades, 6 tokens, and
3 of them didn't make it.") enters in Staged text, one clause at a time, 250 ms apart, **no counting** (three numbers
counting at once would break the overlap rule). Address chip fades in last. Then the reader swipes. Route: CSS only.

**In numbers (g-1 Count to value, literal).** Trade count is the hero. Template 5.3 exactly: 240 ms of zero, 1.5 s count, 300 ms
ease-out landing, caption 400 ms later. Behind it the Ambient band drifts (g-1's arcs). Secondary tiles fade in after the
caption, 250 ms apart. The "N days" line comes after, as Staged text. Route: Motion `animate` (3.3 KB mini) or a rAF hook for
the count, CSS for everything else.

**Best and toughest (g-1 count plus g-3 Staged text).** The best result's profit counts (5.3, plus sign and up mark already
in place), the token chip and dates stage in under it. Hold 500 ms. The toughest stages in below, smaller, in loss tone,
final value, no count, no stamp. A dead token shows its tombstone mark with its chip. Route: Motion `animate` plus CSS.

**What if (g-2 Open in halves).** A flat ink block with the sentence ("You sold WIF 4 days before...") arrives as opacity 0
to 1 over 500 ms, holds about 3 s with a slow opacity pulse on its outline (0.6 to 1, 1.5 s loop; the glow hold). Then it
opens down the middle: two half-blocks translate left and right 100 percent, 700 ms ease-in-out, revealing the
counterfactual figure underneath. **The figure is already at its final value under the halves**, so it needs no count and
no non-final value is ever shown; a partly open frame shows part of the true number. Caption and dates stage in 250 ms
after the halves clear. To cycle to the next counterfactual, the next block arrives by an in-card Wipe up (400 ms, card
height); the figure under the old block is final and static, the new block covers none of it until it lands. A tap at any
point jumps to the opened state. Route: CSS only (transform transition driven by a class), plus the existing tap handler.
The optional guess-before-reveal (open question 2) would add three chips before the halves open.

**Graveyard (g-3 Staged text, then Focus cycle, ink).** The Wipe up arrives with an ink slide, so the seam is visible, as
in g-4. Hero "N of M" does Count to value in a slow variant (1.1 s body), then the rows stage in top to bottom, 250 ms
apart (g-3's list reveal), each with its death date already in place. After the last row, **Focus cycle**: one row in full
ink-on-paper contrast at a time, the others at ink-2, stepping down every 2.5 s on a loop; under reduced motion all rows
sit at full contrast. The cycle changes no number. Route: CSS only (animation delays, one loop).

**Percentile (g-1 count plus g-8 Ripple; hidden for now).** Four bars grow in 60 ms stagger (`scaleX` in overflow-hidden
slots, as in v1), the hero "Top N%" counts (5.3) once the last bar lands, then flat square rings expand from the marker
on the bar for 1 s (scale 1 to 3, opacity 0.6 to 0), then the sample line fades in. Route: count via Motion `animate`; bars
and ripple CSS only; markers SVG rects.

**Your card (g-6 Turn reveal, literal).** The share card enters face-down (a flat ink back with the mark). Timeline from
g-6: hold 120 ms; turn to edge 360 ms ease-in (`rotateY` 0 to 90 degrees, with perspective); turn to face 480 ms ease-out
(-90 to 0) showing the card's content already final but at 0 opacity; content fades up 600 ms; label ("Your best moment")
fades in 240 ms; CTA row fades in at 1.8 s; from the start, 5 or 6 small solid squares twinkle around it by opacity steps.
Settled frame = the exact share image. Route: CSS only (3D transform keyframes, no JS). Under reduced motion, show the
face. No blur, no shadow; the turning card has hard edges.

### 5.7 Finale: the end of the deck

The reference never cuts, and neither does our ending. The old plan of a hard-cut recap montage is **dropped** (it was
invented before the clips and contradicts them). The card Turn reveal is the finale (payoff). Under it, staged in order
after the CTA: Share, Copy, Download (existing), then **Replay the year** and **See another wallet**, both visible. The
right arrow on the last segment becomes "Replay"; no disabled NEXT. The Ambient band keeps breathing (g-9: the band drifts
for the whole clip), which is why the end feels alive. Replay runs the Wipe up in reverse to slide 1. On copy or share, the
check stamps and the card nudges 8 px for 160 ms. No confetti. Route: CSS only.

### 5.8 The share page (`/s/...`)

Mostly the card. Arrival: the card does the Turn reveal at 60 percent speed, then a single action "Make yours" with the landing's word-by-word headline. No auto-advance, no montage (the visitor came for one image). OG images stay static (`opengraph-image.tsx`).

### 5.9 Reduced motion and device budget

- **Full non-animated path.** `prefers-reduced-motion: reduce` gives: no wipe, no count, no stagger, no loops, instant swap, everything final at frame 0 with the same content. Wire `MotionConfig reducedMotion="user"` and a CSS media query for the CSS parts.
- Add an in-app "Reduce motion" toggle in the top bar for people whose OS setting is off. Stored in memory for the session, not in a cookie, to avoid new storage rules (cube may want `localStorage`; open question).
- **Skip behavior**: any tap during a reveal sets the slide to its settled state in the same frame; a second tap advances. Keyboard: Space and ArrowRight do the same.
- **60 fps on a mid phone.** Transform and opacity only for the wipe, halves, card turn, staged text, rows, bars (inside overflow hidden), ripple and band. Where something else is needed:
  - The count updates text, a small fixed-width paint with no layout change (tabular figures, fixed slot). It is the one non-transform animation; test on a mid Android, fallback is fewer steps (20).
  - No `clip-path` is needed now: the wipe, halves and card turn are all translate or rotate.
  - `will-change: transform` only on the moving layers and only during the move.
  - One loop per screen. On the graveyard the Focus cycle replaces the band motion (band holds still); on the card the twinkle squares do. No blur anywhere (style.md).
  - Budget: 34 KB gz Motion plus under 10 KB of our code; load the feature bundle async after the first paint so the landing LCP is untouched.
- **Legal frames**: tone color, sign glyph, unit, and the CoinGecko attribution (`lib/content/attribution.ts`) are static DOM, outside any animated wrapper. An automated check can screenshot each slide at 0.5 s, 1.5 s and settled and test for them.

## 6. Constraints check against D-038

| Constraint | How the proposal meets it |
|---|---|
| Two hero numbers never share the screen mid-transition | The incoming slide arrives with its number slot empty (5.1); in-slide pairs run one after the other and only one ever counts; the What if figure sits final under the halves. |
| Every settled frame is a legal screenshot | Tone, sign, unit and attribution are static DOM from frame 0; only digits and position move. |
| Full non-animated path | Section 5.9; every beat has a settled state, and the card shows its face. |
| Hero number non-final value | Only Count to value (5.3) shows one, and it lands on the true value. Poll counters on loading never interpolate. |
| Ambient loops have a reduced-motion fallback | Band, rim, focus cycle and twinkle squares are static under reduced motion (5.9). |
| Tapping through stays fast | A tap jumps to settled; the Wipe up is 400 ms and cancellable; a second tap advances. |
| 60 fps on a mid phone | Transform and opacity first; exceptions named (clip-path, small areas). |
| Flat look | Flat bands, blocks, type and numbers. Reference glow, blur and shimmer translated per the table at the top of section 5. No rounding. |
| No reference art, brand or name | Section 3. Only motion timing and structure are copied; nothing from the clips is reused as an asset. |

## 7. Open questions for cube

1. **Autoplay.** The reference is swipe-driven, so the default here is no auto-advance. Do you want an optional Autoplay switch for demo recordings (off by default), or none?
2. **Guess-before-reveal on What if.** In or out? It adds three chips before the halves open and a wallet with one counterfactual gets a quiz of one.
3. **Sound.** No source describes interface sound. Default proposal: none.
4. **Library.** Motion 14.14.0 for the wipe and the count. Is 34 KB gz on the report route fine, loaded after first paint? Everything else in 5.0 is CSS only; if cube prefers zero dependency, the wipe can be CSS transitions at the cost of interruptible taps.
5. **Reduce-motion toggle storage.** Session memory only, or `localStorage`?
6. **Finger-follow drag (5.2).** Worth building in the first pass? It is the closest match to the article's "aura follows the finger" claim but I could not see the reference do it.
7. **Not established.** The g-1 arc loop period; the exact eases (inferred from frame spacing, not read from code); anything about hold or press behavior, the rewind and speed controls, audio-reactive shapes, or what happens between two whole stories (the clips are short loops of single stories); g-8 and g-9 timings are +-250 ms. rareui still needs someone with a browser (Vercel checkpoint).
