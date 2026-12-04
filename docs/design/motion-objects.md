# Motion objects: one glossy object per screen (lane MS, D-064)

Written 2026-12-04. Design only: no code, no API calls. Consumer: lane MO (the generator in `scripts/motion/`). Inputs:
VISION 2026-12-04 (16:40 to 18:02 UTC), D-053, D-058, D-059, D-064, `docs/design/story-arc.md`, `docs/design/aura.md`,
`lib/slides/deck-shape.ts` (screen order, shapes), `lib/slides/beats/*`, `lib/slides/archetype.ts` (seven personas).
The reference clips are studied for grammar only. Nothing from them ships and no prompt names them.

## 1. Motion grammar (what the 2026 clips do)

Source: the 6-frame strip of the 8 s clip (frames at 0.6, 1.2, 3.6, 4.4, 5.0, 6.5 s) and the 4 fps contact sheets of the
other six clips (4 to 8 s). The sheets are small, so timings below are good to about 0.25 s.

**The 8 s object clip (heart box into cherries):**
| Time | What happens |
|---|---|
| 0.0 to 0.6 s | Object A sits low in the middle, small (about 30% of the width), over a blurred violet glow. |
| 0.6 to 1.2 s | A grows to about 55% of the width (ease-out) and turns a few degrees. The glow brightens behind it. |
| 1.2 to 3.6 s | Hold. Slow yaw, a moving highlight rolls over the finish. Nothing else happens. |
| 3.6 to 4.4 s | Anticipation, then the lid lifts and tilts away. Object B rises out of A, already lit. |
| 4.4 to 5.0 s | A drops out of the bottom of the frame. B stays and takes the centre. |
| 5.0 to 6.5 s | B settles, wider (about 80% of the width). The glow pulls back to the screen edges (halo behind B, pools at top and bottom). |
| 6.5 to 8.0 s | Hold with a slow float. This frame is the screen's resting state. |

**What the other clips add:**
- A number counts 0 to 20 in about 2 s, easing out, inside concentric arcs of glow (4 s clip).
- A ring or disc warps into a stack of tiles within the first second, then the stack holds (8 s clip).
- A pill-shaped rim of glow cycles its hues slowly for the whole clip while the text sits inside it (8 s clip).
- Cards enter one by one, about 0.5 s apart; the last one goes from dark to lit at about 1.2 s (4 s clip).
- A globe turns slowly for the whole clip inside a halo; edge colors shift slowly (6 s clip).

**Rules we keep:**
1. One object per screen, centred. Headline above, body below, nothing else in the middle (D-064.5).
2. The glow is never part of the object: it breathes and pulls back to the edges (our Aura layer does this in CSS, so the
   clip background must be flat near-black and the glow stays in the Aura plate).
3. A transform is: anticipation (0.3 s), the change (0.8 to 1.2 s), a settle (1 to 1.5 s). The old object leaves downward.
4. Hue shifts slowly during a hold; it never flashes. Light moves across the finish; the shape does not wobble.
5. Nothing cuts. The last frame is a calm resting state that can hold forever.

**Our clock (`lib/motion/phases.ts`: setup 0, beat 900, reveal 1,800, settled 3,400 ms from T0).** The reference is slower
than a tapped deck. Target a 6 s clip with this timing, played from T0:
- 0.0 to 0.9 s: A enters and grows (the headline settles).
- 0.9 to 1.4 s: idle yaw.
- 1.4 to 3.0 s: the transform. Its peak (lid fully open, B clear) lands at about 2.0 s, which is when the number lands
  (reveal 1,800). The number is the payoff of the transform.
- 3.0 to 3.4 s: A falls away; B settles. Settled at 3,400 ms, same as the beat clock.
- 3.4 to 6.0 s: hold with a slow float. After 6.0 s the player freezes on the last frame.
Veo does not obey timings exactly. MO measures each result and retimes in post (speed ramp, trim). If first-and-last-frame
mode forces 8 s, generate at 8 s and trim to 6 s. MO decides which of Veo's durations apply.

## 2. Shared prompt blocks (every prompt below = STYLE + CLIP)

**STYLE (prepend to every still and clip prompt):** "A single glossy three-dimensional object, centred, filling about 55
percent of the frame width, in a liquid-chrome heat-map iridescent finish: hot coral, pink, magenta, violet and electric
blue bands with amber highlights on the edges. Soft studio reflections. Flat near-black background, color #0D0A0E, with no
floor, no horizon and no gradient. Vertical 9:16 frame. Camera at eye level, three-quarter view, 35 mm lens, very slow
push-in. Fine film grain."

**AVOID (negative or tail on every prompt):** "No green, no teal, no lime. No text, no letters, no numbers, no logos, no
brands, no watermarks, no people, no hands, no faces."

**COIN (every coin, in every prompt):** "a plain round coin with a raised rim and a simple embossed ring in the centre, no
symbol, no letters, no real currency or token mark." No coin ever carries a real token's logo (D-064, hard rule).

**STILL pairs:** a still is generated with Gemini's image model, B is generated from A as a reference so the finish and
lighting match, then A and B are the first and last frame of the Veo clip. The B still is also the poster (reduced motion
and slow connections). Text, numbers and tickers are live HTML over the clip, never in it.

## 3. Continuity rule

Wallets get between 10 and 16 screens, and screens drop out (`planDeck`), so a chain of identical last-to-first frames would
break. Rule: **A is always either the canonical coin C0 or the screen's own opener; the previous object leaves downward
while the next rises from the glow (the reference's grammar).** C0 is one still: the COIN prompt, resting on the glow at
30% width. Where two screens are always adjacent, the hand-off is exact (marked `=`):
- intro B: the coin above the open box is C0 itself, so quiz A continues from it (the box falls away). Quiz is skipped only under 2 trades, and then the next screen starts from C0 anyway.
- persona B (the persona object) = card A (the object shrinks into the foil card).
- day1 B (a row of falling dominoes) = rhythm A: the last domino row is generated to read as a dark strand, so rhythm A is the same still.
Everywhere else the pair is a clean handover: B leaves down, C0 rises. B stills of the persona set double as the share
poster art, so the poster and the deck show the same object.

## 4. Screens, in deck order

Format: **Object** (A to B), **Why it carries the fact**, **Timing**, **Variants**, **Prompt**. Screen keys follow
`SLIDE_KEYS`. "Timing" is relative to the beat clock in section 1.

### 1. intro (hook; D-058: teases, no number)
- **Object.** A sealed gift box. The lid lifts and a coin rises out of it and hovers.
- **Why.** A year-in-review is a gift; the coin is the money in it. The hook promises something inside without saying what.
- **Timing.** Lid lifts at 1.4 s, coin clear of the box at 2.0 s, as the sentence ("Hold that thought") lands.
- **Variants.** One for everyone. The hero word (token or year) is live text.
- **Prompt.** STYLE + "A closed gift box with a wide ribbon band and a bow. Its lid lifts and tilts away; COIN rises out of
  it, turns slowly and hovers above the open box, which sinks out of frame." + AVOID.

### 2. quiz (guess first)
- **Object.** The coin tossed: C0 spins edge-on in the air and lands face up on a small round plinth, with one soft glint.
- **Why.** A coin toss is a guess; the landing is the answer arriving.
- **Timing.** Spin 0.9 to 2.0 s; lands at 2.0 s when the answer appears. Object stays small (35% width) above the chips.
- **Variants.** One. A tap that skips the question jumps to the poster.
- **Prompt.** STYLE + "COIN spins fast on its edge in the air, slows, then drops and settles face up on a short round
  pedestal; a single bright glint crosses its rim." + AVOID.

### 3. totals (the receipt)
- **Object.** A small printer slot. C0 drops in; a long blank ribbon of foil prints out and curls down.
- **Why.** A receipt is proof. The length of the ribbon is "this was counted".
- **Timing.** Coin drops 0.9 s, printing 1.4 to 3.0 s; the volume number counts up as the ribbon grows.
- **Variants.** One.
- **Prompt.** STYLE + "A slim glossy slot in a rounded block. COIN drops into the slot. A long blank curling ribbon of
  foil, with evenly spaced round perforations and nothing printed on it, feeds out downward and settles in a gentle S." + AVOID.

### 4. day1 (degen, graveyard, holder, thin) and 5. busiest (heavy)
- **day1 object.** One upright domino. It tips and starts a long row of dominoes toppling away into the distance.
  **Why.** Where it started. The row is the year that follows. **Timing.** Tip at 1.4 s, row falling to 3.0 s, date lands at 2.0 s.
- **busiest object.** C0 splits into a flat spread of coins; one column of coins shoots up out of the spread, tall.
  **Why.** The tallest pile is the biggest day. **Timing.** Column rises 1.4 to 2.6 s.
- **Variants.** None. Two screens, one per shape.
- **Prompts.** day1: STYLE + "One upright glossy domino. It tips forward and strikes the next; a long row of identical
  dominoes falls one after another toward the distance, the last one tilted mid-fall." + AVOID.
  busiest: STYLE + "COIN breaks into a flat scatter of many coins; from the scatter one tall straight stack of coins
  grows upward, quickly, and wobbles once at the top." + AVOID.

### 6. rhythm (active days)
- **Object.** A strand of beads on a thin cord, all dark; some light up one by one with gaps between them.
- **Why.** Beads are days; the lit ones are active days. The exact dot strip stays live HTML, the clip is the feeling.
- **Timing.** Lighting runs 1.4 to 3.0 s, left to right.
- **Variants.** One for everyone. A = day1 B when adjacent.
- **Prompt.** STYLE + "A gently curved strand of round glass beads on a thin cord, all dull and dark. Beads light up one
  after another from left to right in the heat-map colors, with a few dark gaps left between the lit ones." + AVOID.

### 7. top5 (heavy, degen, graveyard) and 8. held (holder, thin)
- **top5 object.** Five flat plinths in a row; they rise to five different heights, the tallest crowned by C0.
  **Why.** A ranking, with a winner. **Timing.** Rise 1.4 to 2.6 s; the crown lands at 2.2 s.
  **Prompt.** STYLE + "Five round plinths side by side, flush with the floor, rise to five clearly different heights;
  COIN drops onto the tallest one and settles." + AVOID.
- **held object.** C0 slides into a clear glossy jar and the lid seals with a soft glow.
  **Why.** Still in the wallet: a thing kept. **Timing.** Coin in 1.4 s, lid seals 2.2 s.
  **Prompt.** STYLE + "A tall glass-like jar of iridescent chrome with a loose lid. COIN slides in and settles on a small
  pile of coins; the lid lowers and seals with a soft glow." + AVOID.
- **Variants.** None.

### 9. ticker (the small print)
- **Object.** A reel unspools a ribbon of ticker tape across the frame in a loose loop.
- **Why.** A ticker is a stream of small facts; the screen is a montage with no single hero, so the object is the form.
- **Timing.** Unspools from 0.9 s; at 2.0 s the loop settles and the facts read.
- **Variants.** None.
- **Prompt.** STYLE + "A small spool of blank ribbon tape on a stand. The tape unrolls and flows in a lazy loop in front of it
  and settles, glossy and perforated, with nothing printed on it." + AVOID.

### 10. fees (failed attempts and fees)
- **Object.** A round coin pouch, full; a few small coins slip out of a tiny hole and fall.
- **Why.** Fees are the small loss that adds up. The few dropped coins are the point.
- **Timing.** The hole opens 1.4 s; coins drop 1.8 to 3.0 s.
- **Variants.** None. When fees are 0 but attempts failed, the same clip is fine.
- **Prompt.** STYLE + "A plump drawstring pouch full of coins. A tiny hole opens in its side; three small COINS slip out
  one after another and fall out of frame." + AVOID.

### 11. solyear (SOL's year)
- **Object.** A glossy ribbon track with a ball at its start. The ball rides the track to its end, which is higher, lower or level.
- **Why.** A year of price as a ride; where the ball ends is how the year ended.
- **Timing.** Ball moves 1.4 to 3.0 s; the percent lands when the ball stops (2.4 s).
- **Variants.** Three clips by the sign of SOL's move (`SolYearBeat.hero`: up, down, flat), one shared A. They differ in the end height.
- **Prompt.** STYLE + "A wide glossy ribbon of track winds from the left to the right of the frame with a few gentle
  hills. A single round ball starts at the left end and rolls along it, ending at the right end: [UP: high on a crest] [DOWN:
  low in a dip] [FLAT: level with where it began]." + AVOID.

### 12. solmoments (SOL's high, low, worst day)
- **Object.** A cut gem on the glow splits into three shards that settle apart, one raised, one low, one cracked.
- **Why.** Three moments, three pieces of one thing.
- **Timing.** Splits 1.4 s; the three settle by 3.0 s.
- **Variants.** None.
- **Prompt.** STYLE + "A faceted gem. It splits cleanly into three shards that drift apart and settle: one floating high,
  one resting low, one with a hairline crack." + AVOID.

### 13. trades (best and toughest)
- **Object.** A medal, front face bright. It flips; the back is dim and hairline-cracked.
- **Why.** Both sides of a trade: the win, then the loss. The screen shows the best first and the toughest second.
- **Timing.** Flip at 1.4 to 2.2 s, in step with the swap from the best to the toughest. A thin wallet with no loss keeps only the front.
- **Variants.** One.
- **Prompt.** STYLE + "A heavy round medal on a short ribbon, front face bright and polished. It flips over in the air;
  the back is darker, with a thin crack running across its rim." + AVOID.

### 14. longhold (longest hold)
- **Object.** C0 sinks into a slab of liquid amber, which sets with the coin suspended inside.
- **Why.** A thing kept so long it is preserved. Amber is in the palette.
- **Timing.** Coin enters 1.0 s, the amber sets 2.0 s.
- **Variants.** None.
- **Prompt.** STYLE + "COIN falls into a rounded block of glowing amber resin and sinks slowly; the surface stills and the
  coin hangs suspended in the middle, with tiny bubbles around it." + AVOID.

### 15. graveyard and 16. doa and 17. survivors
- **graveyard object.** C0 dims and tilts into a tombstone-shaped slab with a hairline crack, dust settling.
  **Why.** A token that stopped trading. **Timing.** Dims 1.4 s, crack at 2.0 s, as "N of M" lands. **Variants.** One.
  **Prompt.** STYLE + "COIN slowly loses its shine, turns dull violet, and stiffens into a rounded tombstone slab with a thin
  crack across it; a little fine dust drifts down." + AVOID.
- **doa object (shown after graveyard, graveyard shape only).** A glossy bubble with a coin inside; it pops at once.
  **Why.** Lived less than a day. **Timing.** Pop at 1.6 s, short and sharp. **Variants.** One.
  **Prompt.** STYLE + "A large glossy bubble with COIN floating inside it. The bubble pops into fine droplets and the coin
  falls out of frame." + AVOID.
- **survivors object (holder shape, nothing died).** A flat scatter of coins; they stand up and spin upright, none falling.
  **Why.** Still standing. **Timing.** Standing from 1.4 s, spinning by 2.2 s. **Variants.** One.
  **Prompt.** STYLE + "A scatter of coins lying flat. One after another they stand on their edges and spin upright, steady,
  none of them falling." + AVOID.

### 18. what-if (the missed multiple or the dodged drop)
- **Object.** A small coin on a plinth; a ghost of it grows far larger beside it and the small one stays small.
- **Why.** A size ratio is a multiple. The giant coin is "what it became".
- **Timing.** Growth 1.4 to 2.6 s; the multiple lands at 2.0 s.
- **Variants.** Two by `counterfactual.kind`: missed (grows) and dodged (shrinks). Dodged is the same clip played in
  reverse, with C0 ending on the plinth; MO checks that the reverse reads well. Counted as one clip plus a reverse.
- **Prompt.** STYLE + "Two plinths side by side. On one stands a small COIN. A second COIN, matching it at first, grows
  steadily to many times its size and towers over the first, which does not move." + AVOID.

### 19. percentile (you vs everyone; hidden today, D-036)
- **Object.** A flat crowd of identical small spheres; one lifts out of the crowd and rises to a height.
- **Why.** Rank within a group. The real position and the sample size stay in the text.
- **Timing.** Rise 1.4 to 2.6 s.
- **Variants.** One for everyone (the exact percentile is the text).
- **Prompt.** STYLE + "A dense flat field of identical small glossy spheres. One sphere separates, lifts, and rises above
  the rest to a clear height, then settles with a soft pulse." + AVOID.

### 20. persona (seven; the identity reveal)
- **Object.** A sealed glossy capsule (shared A) cracks open and the persona's own object rises out. One clip per persona.
- **Why.** "Who you were" is a reveal. The object is the persona's meaning in one thing, not a mascot.
- **Timing.** Crack at 1.4 s, object clear at 2.0 s, as the title lands. B stays for the share poster.
- **Variants.** Seven, from `ArchetypeId`. Shared A: STYLE + "A sealed round capsule split along a seam, in the heat-map finish."

| Persona (`ArchetypeId`) | Object B | Why |
|---|---|---|
| got-away | A coin on a balloon string drifting up and away | the one that floated off |
| sniper | A dart in the exact centre of a round target | quick and exact |
| escape-artist | An open padlock with its chain falling away | got out in time |
| gravedigger | A spade standing in a small mound, a coin-shaped stone beside it | buried a lot of tokens |
| grinder | Two meshing gears with a coin as the hub | volume, day after day |
| token-tourist | A small suitcase covered in plain round stickers | many places, little stay |
| quiet-one | A smooth pebble with one calm ripple ring around it | no loud pattern |

- **Prompt (per persona).** STYLE + "The seam of the capsule opens and its halves fall away. Out of it rises [Object B from
  the table], turning slowly, and settles in the centre." + AVOID. Persona B stills have no coin that could read as a token logo.

### 21. card (share card)
- **Object.** A blank foil card, flat and dark; it tilts up and a band of light sweeps over it.
- **Why.** The card is the thing you post. The glint says "this is a collectible".
- **Timing.** Tilt 1.0 to 2.0 s, one glint sweep 2.0 to 3.0 s, then the card holds (the poster and buttons are live).
- **Variants.** One. A = persona B when adjacent; the persona object shrinks and the card rises behind it.
- **Prompt.** STYLE + "A blank rectangular foil card with rounded corners lying flat and dark. It tilts upright toward the
  camera; one bright band of light sweeps across its holographic surface from left to right." + AVOID.

### Reserved (Phase 5, not budgeted)
`narr`: a prism splits a beam into colored bands (no green or teal). `when`: a dial with one marker advancing. No clip until
those beats ship (`PHASE_5` in `deck-shape.ts`).

## 5. Weakest screens
1. **quiz.** Four tap chips fill the middle, so the object has no room and no fact to carry.
2. **percentile.** The sample is abstract and the screen is hidden today; a crowd of spheres says nothing the number does not.
3. **ticker.** A montage of unrelated facts has no single thing to be the object, so the tape is only a form.
Close: solmoments and fees (a gem and a pouch are decoration more than meaning).

## 6. Tiers (if budget forces cuts)
- **P1 (peak and identity, 17 clips):** intro, totals, top5, solyear x3, trades, graveyard, what-if, persona x7, card.
- **P2:** quiz, rhythm, held, longhold, doa, survivors, busiest.
- **P3:** ticker, fees, solmoments, percentile.

## 7. Totals
Stills: C0 counts once. A "(shared)" cell costs no new still. Prices come from MO.

| Screen | Objects (A to B) | Clips | Stills | Variants | Tier | Price |
|---|---|---|---|---|---|---|
| intro | gift box to coin over open box | 1 | 2 | none | P1 | MO |
| quiz | C0 (shared) to coin on plinth | 1 | 1 | none | P2 | MO |
| totals | C0 to blank foil ribbon | 1 | 1 | none | P1 | MO |
| day1 | one domino to falling row | 1 | 2 | none | P2 | MO |
| busiest | C0 to tall coin stack | 1 | 1 | none | P2 | MO |
| rhythm | dark beads to lit beads | 1 | 2 | none | P2 | MO |
| top5 | C0 to crowned podium | 1 | 1 | none | P1 | MO |
| held | C0 to sealed jar | 1 | 1 | none | P2 | MO |
| ticker | spool to ribbon loop | 1 | 2 | none | P3 | MO |
| fees | full pouch to leaking pouch | 1 | 2 | none | P3 | MO |
| solyear | ribbon track and ball to end up, down or level | 3 | 4 | 3 (sign of SOL's move) | P1 | MO |
| solmoments | gem to three shards | 1 | 2 | none | P3 | MO |
| trades | medal front to cracked back | 1 | 2 | none | P1 | MO |
| longhold | C0 to coin in amber | 1 | 1 | none | P2 | MO |
| graveyard | C0 to tombstone slab | 1 | 1 | none | P1 | MO |
| doa | bubble with coin to burst | 1 | 2 | none | P2 | MO |
| survivors | flat coins to spinning upright | 1 | 2 | none | P2 | MO |
| what-if | small coin to giant coin (dodged = reverse) | 1 | 2 | 2 (missed, dodged), reverse in post | P1 | MO |
| percentile | crowd to one risen sphere | 1 | 2 | none | P3 | MO |
| persona | capsule (shared A) to seven objects | 7 | 8 | 7 (archetype) | P1 | MO |
| card | blank foil card flat to tilted with glint | 1 | 2 | none | P1 | MO |
| C0 (canonical coin) | shared opener | 0 | 1 | none | P1 | MO |
| **Total** | | **29** | **44** | | | MO |

Stills include one shared A for solyear (1 + 3 ends) and one for persona (1 + 7 ends). Clip count 29 plus one reverse render
(post only). Add the option rounds MO plans (candidates per still, retakes per clip) on top of these counts.
