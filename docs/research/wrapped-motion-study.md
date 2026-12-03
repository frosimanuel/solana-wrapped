# Wrapped motion study (lane 28)

Status: research, 2026-12-03. Input to the v2 experience and motion spec that replaces `docs/design/motion.md` (D-038).
Authority order: `docs/VISION.md` > this file. Nothing here is built yet.

**Read this first: the evidence is thin.** The Fast Company article cited by cube could not be read (HTTP 403 to every
automated fetch; the Wayback availability API returned no snapshot, and the fetch tool refuses `web.archive.org`). No
source I could read gives durations, easing, tap or hold behavior, or the exact transition between two stories. Spotify
does not publish them. So the motion grammar in section 2 is labelled line by line:

- **[S]** stated by a source I read (cited in section 1).
- **[M]** general knowledge from memory about story-format apps, not verified in this lane.
- **[P]** my proposal for this product, not a claim about the reference.

Every duration below is [P]. Nobody measured the reference.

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

Could not read:

- **Fast Company 2026, "Inside the design of Spotify Wrapped 2026"** https://www.fastcompany.com/91650768/spotify-wrapped-2026-inside-the-design : 403. Only the search engine's summary of it reached me, which says the interface "prioritizes user input", with "an aura-like design that pulses and moves in time with the music and the movement of the user's finger", and that the design takes all year. **Secondhand through a search summary; unverified.**
- Creative Review on the 2026 campaign https://www.creativereview.co.uk/spotify-wrapped-2026-global-campaign/ : 403. Search summary only (psychedelic art direction, neon palette, morphing shapes that follow the rhythm of top songs). Unverified.
- Wayback copy of Fast Company: no snapshot found, host refused by the fetch tool.
- rareui.com: Vercel security checkpoint on every path (HTTP 429, then a challenge page). I did not try to get around it. I listed nothing from it.
- Video walkthroughs of the 2026 story: none found as text. Nobody I could read describes per-card hand-off timing.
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
9. **Audio reactive in 2026** (1): shapes move with the sound. Fast Company's summary adds a pulse that follows the finger (unverified).
10. **Sound exists**: artist thank-you clips (2) and the music itself driving visuals (1). No source describes interface sound effects.

**Common story-app pattern, not verified for this reference [M]**

- Segmented progress bar on top, one segment per card, current one fills over the dwell time; tap right = next, tap left = back; hold = pause; swipe down = close. Hold-to-pause and per-card seconds are not in any source I read. The 2025 speed control (2) tells us pacing is configurable.
- A card arrives in layers: background field first, then the teaser line, then a beat, then the number. This is how every story-style recap I know works; I could not source it for this edition.
- Count-ups ease out and settle on the final figure; the label or unit lands after the number.

**What I could not establish**: durations, easing, the exact hand-off between two cards (wipe, morph or cut), reduced-motion behavior, and the finale. Everything in section 5 is a proposal built from the pattern above and the facts above.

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

Shared vocabulary for the whole experience (all durations [P], to be tuned on a real phone):

- **Block**: a flat full-bleed rectangle in accent or ink. It is the only "transition object". Moves by `translate`, never scales its content.
- **Beat**: a still pause before a reveal, 300 to 450 ms.
- **Roll**: digits move up in a clipped strip; settles on the true value.
- Easing: out-expo style for arrivals, ease-in-out for the Block. One spring is allowed for the stamp.
- A tap anywhere in the middle of a hand-off or reveal **jumps to the settled state of the current slide**; a second tap advances. Settled frames are always legal screenshots: tone, sign glyph, unit and the attribution footer exist from the first frame and never animate away.

### 5.1 The hand-off between slides (the main thing cube asked for)

Cover and reveal, 420 ms total, using one Block:

1. 0 to 180 ms: the outgoing content drifts up 16 px and fades to 0 while the Block slides in from the bottom edge (translateY 100% to 0). The Block fully covers the card at 180 ms.
2. 180 ms: swap. The new slide mounts under the Block, its elements in their start state. Nobody sees two hero numbers because the Block covers the swap.
3. 180 to 420 ms: the Block continues up and out (0 to -100%). The new slide's first layer rises into place as the Block leaves its edge (stagger in section 5.3).

Block color follows the destination mood: accent for a win, ink for the graveyard (loss slides are never accent, per style.md), paper for neutral slides. Direction: forward = up, back = down, so the gesture reads as spatial. Top bar, progress segments and the attribution footer sit above the Block (z-order) so they never disappear. Rapid taps: cancel the running hand-off, finish the swap, start the next one at 180 ms in; never queue more than one.

Variation to avoid sameness (still the same Block, 3 variants): bottom-up (default), a diagonal-free side slide for the graveyard (right to left, slower, 520 ms), and a hold-and-split for the card (two half-blocks open like a shutter). Three variants is the cap.

### 5.2 Progress, pacing, controls

- Segmented bar stays (7 segments max). Add **auto-advance with a per-slide dwell**, long enough to read: roughly 7 s for number slides, 9 s for what-if, none on the card. [P]
- Hold anywhere = pause (segment freezes); release resumes. Left/right tap as today. A visible pause and a "1x / 0.5x" control (the reference added a speed control in 2025, source 2).
- **Conflict to settle:** `docs/design/slides.md` section 1 bans auto-advance (WCAG 2.2.1). Resolve with: a visible pause button, hold to pause, off by default under reduced motion, and a setting that turns auto-advance off for good. Cube decides (open question 1).

### 5.3 Reveal choreography of a hero number (template)

1. Hand-off lands (section 5.1, 240 ms of reveal).
2. **Teaser line** arrives: one short sentence in the label style, words rising one by one, 40 ms per word, e.g. "Your busiest day was...". Number slot is reserved and empty.
3. **Beat** 350 ms.
4. **Roll** the number, 700 to 900 ms by magnitude, last digit ends 40 ms after the others, ease-out. Width never changes (tabular figures, fixed slot). Sign glyph and unit are already in the DOM from step 1, in tone color (screenshot rule); the digits alone move.
5. **Stamp** the secondary facts (token chip, dates), 60 ms stagger, 220 ms each. Loss slides get no overshoot or bounce (keeps v1's rule that no bounce touches losses).
6. Punchline fades in last. Settled at about 2.2 s. Tap before then = settled at once.

Two different hero numbers never share the screen: slides with two (best and toughest) reveal the win, hold 500 ms, then the toughest slides in under it at smaller size; the win stays at its settled size, so it is one number that has already ended, not mid-motion. If cube prefers strictness, split into two slides.

### 5.4 Landing

- Arrival: the headline sets word by word (40 ms stagger, slide-up and fade), then the field, then the button. Under 900 ms.
- Ambient: one slow flat shape loop behind (an accent block drifting 24 px over 8 s, `translate` only). Pauses when the field has focus and under reduced motion.
- Submit: the button label stays; a Block sweeps up (the same 420 ms hand-off) into the loading screen, so landing to loading feels like the first story card.

### 5.5 The loading wait (tens of seconds, the best chance)

The job already reports real stages and counts ("found 412 so far", "Pricing 37 tokens"). Use them, never invent progress:

- **Ticker rail**: a Marquee-style row of token symbols or short mints that the job has actually found. New ones slide in from the right when the poll reports them; the rail is not a loop of fake items. If nothing is reported yet, the rail is empty, not decorative.
- **Counters** (trades found, tokens priced) use Digit Swap when a poll delivers a new number. No interpolation between polls (v1's rule still holds: no invented numbers).
- **Ambient** shapes are allowed now (v1 banned all loops): a slow flat Block drifting behind the lines, 12 to 16 s per cycle. It carries no progress meaning, and the progress bar still appears only when the job reports `percent`. Do not make the loop speed up toward the end.
- **Stage change**: the active line fills with ink (a Block wipe inside the line, 240 ms), earlier lines get a check stamp. Copy for the stages already exists (`ReportRunner.tsx`).
- **Handover to the deck**: when the job finishes, the Block sweeps in (accent) and the first story card rises out of it. The wait ends as the first beat of the show, not as a page swap.
- If the run finishes in under 2 s (baked wallet), skip the rail and go straight to the hand-off.

### 5.6 Slides

**Your year (intro).** Arrival: after the Block leaves, "Your 2026 on Solana" sets word by word, the address chip stamps, the teaser ("14 trades, 6 tokens, and 3 of them didn't make it.") rolls its three numbers in sequence, 250 ms apart (one number moving at a time, the others already final). Ambient: the shape behind slowly breathes (opacity only). Hand-off: default bottom-up.

**In numbers (totals).** Trade count is the hero; template 5.3. The "N days" line comes after the roll as a typed-in line (steps, 20 ms per character). Secondary tiles pop by stamp, in order. Number as shape: the count appears once more, huge and cropped by the card edge, in paper-on-paper rule color, as a still backdrop (no motion). Hand-off to the next: the count slides up with the Block, so the next slide feels earned.

**Best and toughest.** Win first: the token chip stamps, the profit rolls with the plus and up triangle already in place; the multiple stamps. Beat 500 ms. The toughest slides in from below, smaller, in loss tone, `settle` only, no stamp. Dead token: a tombstone mark appears with the chip. Ambient: none (calm after the loud arrival, the reference's loud-then-quiet rhythm, source 7).

**Graveyard (ink, inverted).** Hand-off uses the slower side slide in ink (520 ms). The hero "N of M" rolls slowly (1.1 s). Rows enter one by one, 180 ms apart, from the left like names read aloud; each row's "last active" date types in after the row lands. Ambient: nothing loops here; stillness is the point. A dead date can "count days alive" (a Roll from 0 to the real number) for the longest-lived token only, once.

**What if.** The place for guess-before-reveal, built from data we have: "You sold WIF. How much did it climb in the next 30 days?" Three chips (under 2x, 2x to 5x, over 5x). Tap one, a beat of 400 ms, then the real number rolls and the chip you picked is marked right or wrong in plain words. Skip link "Just show me" is always visible, and the non-interactive path is the default for reduced motion and for a wallet with one counterfactual. This is a general quiz mechanic (source 5), not their feature. Settled frame after reveal: sign, unit, multiple, both dates, CoinGecko attribution. The days hero ("4 days before") rolls after the reveal. Cycling to the next counterfactual uses an in-card slide (a card-width wipe, 280 ms), never the full Block, and only one hero is on screen at a time.

**Percentile (hidden for now).** When it returns: four bars grow in 60 ms stagger, the hero "Top N%" waits for the last bar, beat, roll, then the sample line fades in. The bars use `scaleX`/translate inside overflow-hidden slots (as in v1).

**Your card (finale).** See 5.7.

### 5.7 Finale, the end of the deck, and the share moment

The dead end today is the last slide with NEXT greyed out. A finale needs three things: a payoff, an action, a way back in.

1. **Recap montage** before the card: 5 to 6 beats of 700 ms, each a single big figure from the report (trades, best multiple, tokens that died, SOL result) with its unit, one at a time, hard-cut inside a held Block color field. One number is on screen at any moment, so the two-hero rule holds. Skippable with one tap (goes to the card).
2. **Card assembles**: the share image builds from its parts (title, chips, best-moment sentence, address) over 900 ms and ends as the exact image people will post. Settled = the share image.
3. Share, copy, download, "Pick a different moment" live under it (existing). Add **Replay the year** (restart the deck with the hand-off) and **See another wallet** (back to landing). Both are visible, not in a menu. The last progress segment never shows a disabled NEXT; the right arrow becomes "Replay".
4. **Share moment**: on copy or share, the check stamps and the card does one small `translate` nudge (8 px, 160 ms). No confetti.
5. End state loop: a very slow ambient Block on the card page only. Reduced motion: static.

### 5.8 The share page (`/s/...`)

Mostly the card. Arrival: the card assembles (shortened to 500 ms), then a single action "Make yours" with the landing's word-by-word headline. No auto-advance, no montage (the visitor came for one image). OG images stay static (`opengraph-image.tsx`).

### 5.9 Reduced motion and device budget

- **Full non-animated path.** `prefers-reduced-motion: reduce` gives: no Block, no roll, no stagger, no loops, no auto-advance, instant swap, everything final at frame 0 with the same content. Wire `MotionConfig reducedMotion="user"` and a CSS media query for the CSS parts.
- Add an in-app "Reduce motion" toggle in the top bar for people whose OS setting is off. Stored in memory for the session, not in a cookie, to avoid new storage rules (cube may want `localStorage`; open question).
- **Skip behavior**: any tap during a reveal sets the slide to its settled state in the same frame; a second tap advances. Keyboard: Space and ArrowRight do the same.
- **60 fps on a mid phone.** Transform and opacity only for the Block, text, stamps, rolls, rows, bars (inside overflow hidden). Where something else is needed:
  - `clip-path` on the in-card wipe and the share-card assemble: small area, test on a mid Android; fallback is a translate-based wipe.
  - A digit roll uses a translated strip, not text re-layout; avoid animating `font-size`, `width`, `top` or `filter`.
  - `will-change: transform` only on the Block and only during the hand-off.
  - Never run two loops at once (one ambient shape per screen). No blur anywhere (style.md).
  - Budget: 34 KB gz Motion plus under 10 KB of our code; load the feature bundle async after the first paint so the landing LCP is untouched.
- **Legal frames**: tone color, sign glyph, unit, and the CoinGecko attribution (`lib/content/attribution.ts`) are static DOM, outside any animated wrapper. An automated check can screenshot each slide at 0.5 s, 1.5 s and settled and test for them.

## 6. Constraints check against D-038

| Constraint | How the proposal meets it |
|---|---|
| Two hero numbers never share the screen mid-transition | The Block covers the swap; in-slide pairs reveal one after the other, and the first has ended; the montage shows one figure at a time. |
| Every settled frame is a legal screenshot | Tone, sign, unit and attribution are static DOM from frame 0; only digits and position move. |
| Full non-animated path | Section 5.9. |
| Tapping through stays fast | A tap jumps to settled; the hand-off is 420 ms and cancellable; a second tap advances. |
| 60 fps on a mid phone | Transform and opacity first; exceptions named (clip-path, small areas). |
| Flat look | Blocks, type and numbers only. No gradient, blur, shadow, rounding. |
| No reference art, brand or name | Section 3. |

## 7. Open questions for cube

1. **Auto-advance.** Allowed with pause, hold and an off switch (needs a change to `slides.md` section 1 and the WCAG note), or keep tap-only and let the motion carry the immersion?
2. **Guess-before-reveal on What if.** In or out? It adds one interactive moment but a wallet with one counterfactual gets a quiz of one.
3. **Montage before the card.** Worth about 4 s of the demo video, or too long next to the 3 minute cap?
4. **Sound.** I found no source on interface sound in the reference. Do we want any (off by default, one tick on roll)? Default proposal: none.
5. **Library.** Motion 14.14.0 is the pick. Is a 34 KB gz cost on the report route fine, and is it fine to load it only after first paint?
6. **Reduce-motion toggle storage.** Session memory only, or `localStorage`?
7. **Fast Company 2026.** If cube can paste its text or a screenshot of the relevant paragraphs, I can revise sections 2 and 5 against what it says about the aura that follows the finger and the audio reaction; as it stands, the 2026-specific claims are search-summary level.
8. **rareui** needs a person with a browser to list its parts; the Vercel checkpoint blocked this lane.
