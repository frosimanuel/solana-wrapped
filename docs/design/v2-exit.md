# v2 exit check (lane V7b)

Visual sign-off input for D-041. Plain English, short sentences.

## What was tested

- Build: clean `git archive` of `d6846db`, Next 16 with Turbopack, served on a local port.
  Later commits `16af247` and `7d1886f` (lane F1, Intro fit) landed while this ran and were not re-shot.
- Wallets: the three baked demo wallets only (mihao, fkey, k28). No live job was started.
- Viewports: 375x812 at DPR 2, 375x667 at DPR 2, 1280x800 at DPR 1.
- Each story slide: settled shot, wipe shot at 200 ms, and a reduced-motion run (OS flag emulated).
  That is 216 story PNGs, 54 landing, 404 and share PNGs, and about 54 loading, drawer, card end and replay PNGs.
- Automated probes ran on every frame: gradient, shadow, blur, filter, radius, horizontal scroll,
  "Powered by CoinGecko API" and logo count, banned brand word, More cue vs real overflow, footer position.
- Numbers were checked against the report JSON of each wallet. All matched (see "Numbers").

## How many PNGs I read one by one

24 full-size PNGs, one at a time. 5 contact sheets (settled shots of 812 and 667 per wallet) for a first sweep.
The other roughly 300 PNGs were judged by probe and pixel diff only, not by eye.
A cell marked "probe" below was not looked at by eye.

## Pass/fail grid

P = pass. F = fail. m = minor issue only. "probe" = judged by probe, not by eye.

| Screen | 375x812 | 375x667 | 1280x800 |
|---|---|---|---|
| Landing | P | P (probe) | P, m (headline 40 px) |
| Loading (held open) | P, m | P (probe) | P (probe) |
| Intro | F for mihao at `d6846db` (overflow 706 vs 691); fkey, k28 P | F (headline cut under the cue) | P, m (mihao overflows, cue shown) |
| Totals | P | m (fkey, k28 scroll, cue shown) | m (k28 scrolls) |
| Trades | P | P | P |
| Graveyard | m (k28: fifth row cut under cue) | F (last sentence cut) | m (k28 scrolls) |
| What if | P | m (last line under cue) | m (all wallets scroll, cue shown) |
| Percentile | hidden (D-036) | hidden | hidden |
| Card plus end row | P | F (Share half cut by cue) | m (18 px overflow, cue shown) |
| Method drawer (Trades, What if) | P | P | P (probe) |
| Share page `/s/<id>` | P | P (probe) | P (probe) |
| OG image (all three) | P (1200x630) | n/a | n/a |
| App 404 and share 404 | P | P (probe) | P (probe) |
| Replay from end row | m | m | m (probe) |

Global checks that passed on every probed frame:

- No gradient, blur, filter, or non-zero radius anywhere.
- No banned brand word anywhere in the page text.
- "Powered by" with the CoinGecko logo is on every story slide, loading, share and share 404.
  The app 404 has none, and it shows no data, so that is fine.
- No horizontal scroll on any screen.
- Every story has six segments. Percentile never appears.
- The More cue appears exactly when the content overflows. It never lies about overflow.
- The probe flags `box-shadow` on the landing input, button and links. I read the computed value.
  It is five fully transparent zero shadows (Tailwind ring defaults). Nothing is drawn. Not a finding.

## Reduced motion (11.4)

- The first paint equals the settled paint, pixel for pixel, in 54 of 54 slide and wallet and viewport combinations.
- Against normal settled: slides 1, 2, 3 and 5 are identical.
  Slide 4 differs by 8 px at the two 375 viewports and 0 px at 1280.
  Slide 6 differs by about 570 to 4,900 px. I read one pair (mihao, 667) and could not see any difference.
  I did not read the other pairs. Treat the slide 6 diff as unexplained but small.
- The Method drawer reads "Motion: On" in normal runs. It is a text label only, with no control.

## Findings, ranked

No blockers. The flow works end to end on all three wallets.

### Major

**M1. Card at 667: the Share button is cut in half and the More cue sits on it.**
- Shot: `normal-v667-mihao-s6-settled.png` (same in `reduced-v667-mihao-s6-settled.png`). k28 and fkey overflow too (probe: 536 vs 501 px).
- Owner: the card face height in the card slide (`components/slides/CardSlide.tsx` and `components/slides/CardFace.tsx`), not StoryShell.
- Change: the face plus the 48 px Share button must fit the body at 667. The body is 501 css px. The face is about 357 px tall and starts about 123 px down, so the face has to lose at least 36 css px.
  Options: at heights under 700 drop the face gap, or use the smaller "12x" size.
  Do not move Share into the footer. Share must stay above the fold (acceptance rule).

**M2. At 667 the hero text is cut mid-line under the More cue on Intro, Graveyard and What if.**
- Shots: `normal-v667-mihao-s1-settled.png` (headline cut: "on November 10 ..."), and the 667 Graveyard and What if shots of mihao (seen on the contact sheet only, not full-size).
- Owner: `components/slides/IntroSlide.tsx` for the Intro. Graveyard and What if sit in `components/slides/GraveyardSlide.tsx` and `WhatIfSlide.tsx`.
- Change: lane F1 made the Intro fit at 812 only. Repeat the same step for height 667: use the headline size, not the display size, for the punchline under 700 px height.
  Scrolling is allowed, but a punchline cut in the middle of a line is not.

### Minor

**m1. mihao Intro at 812 overflowed at `d6846db`** (706 vs 691 px, teaser at 6 lines, cue on "cost.").
- Shot: `normal-v812-mihao-s1-settled.png`. Lane F1 commits `16af247` and `7d1886f` target this. Not re-shot. Re-run V7b on the new HEAD before sign-off.

**m2. fkey What if shows cents ("$77.53", "-$237.38", "$237.66"), while D-043 says whole dollars from $10.**
- Shot: `normal-v812-fkey-s5-settled.png`. Trades on the same wallet shows "$59".
- Cause: this is deliberate. `lib/content/sol-figures.ts` `roundSolFigures` switches the whole SOL block to cents when any of the three figures is under $10 (held SOL is +$0.28).
  The rows then subtract on screen. It is coherent.
- Change: none in code. Add the exception to D-043 in `docs/DECISIONS.md`. The doc and the product disagree today.

**m3. k28 What if: "Either you held, or your timing was clean." sits under "Loss avoided $339" and a TARD sale.**
- Shot: `normal-v812-k28-s5-settled.png`.
- The logic is fine: no regret moment exists. "Either you held" is wrong on this screen, because the wallet sold TARD.
- Owner: `lib/content/templates.generated.ts:249` (generated from the copy source, edit the source in `lib/slides/copy.ts`).
- Change: "No 'if only I had waited' moments for you. Your timing was clean." for the case where a sale was shown.

**m4. Card header wraps on k28 and fkey.** "SOLANA WRAPPED / 28K7... RV8K" runs onto two lines, and "2026 SO FAR" breaks as "2026 SO / FAR".
- Shot: `y-v812-k28-card-end.png`. Owner: the card face header (`components/slides/CardFace.tsx`). Change: let the period sit on its own line, or shorten to "2026". mihao's window ("January 1 to November 13") also wraps at 375.

**m5. Method drawer on Trades lists only Helius,** while the text says prices come from CoinGecko daily history.
- Shot: `y-v812-mihao-drawer-a.png`. The What if drawer lists both (`y-v667-k28-drawer-b.png`).
- Owner: the provenance entries for the Trades slide in `lib/slides/view-model.ts`. Change: add the CoinGecko entry (token OHLCV, daily) next to Helius. This also serves the why-both deliverable.

**m6. Loading state is static and its gutter is 20 px, not 24.**
- Shot: `y-v812-loading-t2200.png` is identical to `t700` (no motion at all).
- Owner: the loading state in `components/slides/states.tsx`. Change: gutter to 24 px. A slow pulse on the rule is a cube call (see below).

**m7. Replay: one frame at about 200 ms shows a stray black Share button at the top of the Intro,** with the Intro pushed 227 px down. At 800 ms it is gone.
- Shot: `y-v667-k28-replay-t200.png`; `t800` and `t3300` are clean. Seen at 667 only.
- Owner: `components/slides/StoryShell.tsx` replay path (`replay` at line 184). Change: confirm the outgoing end row and Share belong to the wipe layer, per `motion.md` 5 (replay wipes up with a fresh seen set).

**m8. More cue on the card at 1280 is nearly false.** The card overflows by 18 px (588 vs 570), so the cue shows between Share and the end row.
- Shot: `normal-d1280-mihao-s6-settled.png`. Owner: `StoryShell.tsx` overflow check (lines 356-360). Change: ignore overflow under 24 px, or trim 18 px of card padding at 800 px height.

**m9. Graveyard at 812 for k28:** the fifth row (SATOSHI) is cut under the cue.
- Shot: `normal-v812-k28-s4-settled.png`. The cue is honest here. Acceptable. Listed for completeness.

## Items for cube's eye (taste calls, not defects)

1. Desktop landing headline is 40 px at 1280, against 96 px at 375 (`md:text-headline` on the h1). `style.md` says "clamp up for desktop".
   The desktop page looks quieter than the phone page. See `xN-d1280-landing-settled.png`. Decide: 40 px, or bigger at 1280.
2. The grey side bands at 1280 are three stripes of paper tone and ink tone, 22 vh tall, as `motion.md` 4.9 specifies. Flat, no gradient.
   On the card they turn dark and the stage stays ink. They match the spec. Whether they look good is your call (`normal-d1280-mihao-s3-settled.png`, `normal-d1280-mihao-s6-settled.png`).
3. Graveyard line "Short, bright, memorable." is a tone call. I only saw it in text, not in a full-size shot.
4. k28 and fkey show "2026 so far" as the period, mihao shows "January 1 to November 13". Do you want one style?
5. The Method drawer's "Motion: On" is a label with no control. Fine if it is only a status line.
6. Share page at 375: the embedded card image is small. Its text is about 11 px. See `xN-v812-share-mihao-settled.png`. OG image is clean (`og-mihao.png`).
7. Loading is a still frame with no motion. Is that the intent?

## Numbers (all equal to the report JSON)

- mihao: 640 trades, 62 days, 133 tokens, $65,036 volume, best +$5,666 (13.87x shown as 14x, held 9 days),
  toughest $1,752, 2 of 25 dead, left behind $9,672 (Nov 10 sale, 12x), you +$5,245, held SOL -$3,714, difference +$8,959.
- k28: 35 trades, 12 tokens, 5 dead, $2,085 volume, best $313 (3.6x), worst $102, loss avoided $339 (TARD, fell 78%),
  you +$157, held SOL -$111, difference +$268.
- fkey: 14 trades, 6 tokens, 3 dead, $915 volume, toughest $59, loss avoided $77.53, you -$237.38, held SOL +$0.28, difference -$237.66.

## Not verified

- Two figures counting at once: not proven by stills. The one wipe shot I read shows nothing counting. A video pass would settle it.
- Layout shift: not measured. The only shift seen is in m7.
- The OG `og:image` meta points at `http://localhost:3000/...` on this local build, because no site URL is set. Check it on production with `pnpm smoke:prod`.
- Not re-shot on the Intro fix commits (`16af247`, `7d1886f`).
- Not read by eye: 667 and 1280 landing, 667 and 1280 loading, Totals and Trades at 667, share page at 667 and 1280, 404 pages at 667 and 1280, and most reduced shots.

## Re-shoot on 140cde9 (lane V7c)

Base: a clean `git archive` of `140cde9`, Next 16 build, served locally on its own port. HEAD has since moved to `93d82a9`.
The only visible product change after `140cde9` is F6 (`2a7f9a3`): the k28 What if "timing was clean" line now counts only priced sales.
That line was not re-shot. It needs a check on production.
F7 (motion timing) moves when entrances start, not settled layouts. Wipe-timing judgments are left to V7a's doc.

Wallets: the three baked demo wallets only. No live job was started. Viewports: 375x812 DPR 2, 375x667 DPR 2, 1280x800 DPR 1.
Reduced motion (emulated OS flag) ran at 375x812 only, as briefed.
Scale: 108 normal story PNGs, 36 reduced story PNGs, 69 card, drawer, loading and replay PNGs. Probe JSON and PNGs are in the V7c scratchpad folder `v7c-shots/`.

### Verdict

Not clean. The card and the Intro at 812 and 1280 are fixed. Under the 667 rule, the Intro, Graveyard and What if still cut a punchline mid-line under the More cue. M2 is still open.

### Grid

P = pass. F = fail. m = minor only. "probe" = judged by probe, not by eye.

| Screen | 375x812 | 375x667 | 1280x800 |
|---|---|---|---|
| Intro | P (mihao, k28 by eye; fkey probe: fits, no cue) | F for mihao (headline cut under cue); fkey, k28 P (probe: fit) | P (mihao by eye) |
| Totals | P (probe) | m (fkey scrolls, cue honest, no line cut by cue probe) | P (k28 scrolls 7 px, cue honest; no line cut) |
| Trades | P (probe) | P (probe) | P (probe) |
| Graveyard | m (k28 fifth row cut under cue, accepted, m9) | F for mihao (last sentence cut); m for fkey ("AI" row clipped by cue), k28 scrolls | P for mihao, fkey; m for k28 (scrolls) |
| What if | P for k28 (by eye), mihao, fkey (probe) | F for mihao and fkey (a line is cut by the cue); k28 P (by eye, clean line above cue) | m (all three overflow by 7 to 52 px; footnote line cut at the cue, not a punchline) |
| Percentile | hidden | hidden | hidden |
| Card plus end row | P (mihao, k28 by eye; fkey probe) | P (all three by eye, Share whole, no cue) | P (mihao by eye, others probe: no overflow) |
| Method drawer | P (Trades by eye for mihao) | P (What if k28, text) | probe only |
| Replay from end row | P (probe) | P (k28 by eye at 100, 200, 800 ms) | probe only |

Global probes, run on all 54 normal settled frames and 18 reduced settled frames at 812:
- No gradient, blur, filter, shadow drawn, or non-zero radius. Zero flags.
- No horizontal scroll. No "Spotify" in page text.
- Every story has six segments. Every settled frame reports settled.
- The More cue shows exactly when the body overflows. Zero mismatches in 72 frames.
- "Powered by" with the CoinGecko logo is on every slide. The card slide counts 2 (footer plus the card face line). The card face line is part of the shared card image, so I read this as correct. The V7b run also counted 2 there.
- Footer position is stable: 751 at 812, 606 at 667 (cue frames), and fixed at 1280.

### Findings M1, M2, m1 to m9

| Id | Status | Evidence |
|---|---|---|
| M1 Card Share cut at 667 | Closed | `y-v667-mihao-card-end.png`, `y-v667-fkey-card-end.png`, `y-v667-k28-card-end.png`. Body 501 px, content 501 px, no cue, Share whole, end row whole. |
| M2 Punchline cut at 667 | Open | Intro: `normal-v667-mihao-s1-settled.png` ("before a 12x." cut, the call to action is scrolled out). Graveyard: `normal-v667-mihao-s4-settled.png` ("memorable." cut). What if: `normal-v667-mihao-s5-settled.png` (second line of "mihao climbed after you sold..." cut). Also by cut probe: fkey Graveyard ("AI" row cut) and fkey What if (a sentence cut). k28 What if at 667 is clean (`normal-v667-k28-s5-settled.png`). |
| m1 mihao Intro at 812 | Closed | `normal-v812-mihao-s1-settled.png`. 691 of 691, no cue. The call to action is its own line. |
| m2 fkey cents | Accepted under D-043 (cents exception) | Unchanged, by decision. |
| m3 k28 What if line | Closed on 140cde9 | `normal-v812-k28-s5-settled.png` reads "No "if only I had waited" moments for you. Your timing was clean." F6 changed the condition later. Not re-shot. |
| m4 Card header wraps | Closed | Header is two lines: kicker, then period, whole, in `y-v812-k28-card-end.png` and `y-v812-mihao-card-end.png`. |
| m5 Trades drawer sources | Closed | `y-v812-mihao-drawer-a.png` lists Helius, CoinGecko token OHLCV, and CoinGecko SOL/USD. Text of fkey (`y-v812-fkey-drawer-a`) agrees. |
| m6 Loading gutter | Probe only | Gutter was not re-measured; I did not read the loading PNGs (`y-v812-loading-t700.png`, `y-v812-loading-t2200.png`). Listed under Not verified. |
| m7 Stray Share on replay | Closed | `y-v667-k28-replay-t100.png`, `y-v667-k28-replay-t200.png`, `y-v667-k28-replay-t800.png`. The leaving dark layer carries its own Share and slides up. No black Share on the Intro. |
| m8 Card cue at 1280 | Closed | `y-d1280-mihao-card-end.png`. Body 570 of 570, no cue. |
| m9 k28 Graveyard fifth row at 812 | Accepted (D-042: only Intro and card must fit at 812) | `normal-v812-k28-s4-settled.png` by probe. The cue is honest. |

### New findings, ranked

1. **Duplicate sentence on What if (mihao, fkey).** The headline already says "The part you sold on November 10 was 5 days before a 12x." Then a bold block under the table says it again ("mihao climbed after you sold on November 10: about $9,672 left behind."). It is also the line that gets cut at 667. Shot: `normal-v667-mihao-s5-settled.png`. Owner: What if copy or `WhatIfSlide.tsx`. Cutting or hiding the repeat at 667 would also close M2 for What if.
2. **Card face is narrower than the column at 667 and 1280** (about 253 css px of a 327 px column at 375; 310 of 366 at 1280). The right side is empty. It fits, so it passes, but it looks lopsided. Shots: `y-v667-mihao-card-end.png`, `y-d1280-mihao-card-end.png`. Cube's taste call.
3. **The card dead-token line lists two names for "5 DEAD TOKENS"** (k28: "TARD, PLAGUENUT"). Shot: `y-v812-k28-card-end.png`. Likely a deliberate cap. Check the wording.
4. **1280 What if footnote line is clipped by the cue** by 1 to 16 px on all three wallets (not a punchline, so allowed). Shot: `normal-d1280-mihao-s5-settled.png`, probe only.

### Numbers

Checked against the figures in the V7b "Numbers" list (taken from the report JSON), on the 812 settled slides 2, 3 and 5:
- mihao: 640 trades, 62 days, 133 tokens, $65,036 volume, best +$5,666 (14x, 9 days), toughest $1,752, left behind $9,672 (12x, Nov 10), you +$5,245, held SOL -$3,714, difference +$8,959. All equal.
- k28: 35 trades, 12 tokens, $2,085, best $313 (3.6x), worst $102, loss avoided $339 (TARD, fell 78%), you +$157, held SOL -$111, difference +$268. All equal. (5 dead tokens is on the Intro line, "5 of them didn't make it".)
- fkey: 14 trades, 6 tokens, $915, toughest $59, loss avoided $77.53, you -$237.38. Equal. I did not re-read the held SOL and difference rows for fkey.
I did not re-open the report JSON files in this run. I compared against the V7b list of those values.

### Read by eye (full-size PNGs)

`normal-v812-mihao-s1-settled`, `normal-v667-mihao-s1-settled`, `normal-d1280-mihao-s1-settled`, `normal-v812-k28-s1-settled`,
`y-v667-mihao-card-end`, `y-v667-fkey-card-end`, `y-v667-k28-card-end`, `y-d1280-mihao-card-end`, `y-v812-mihao-card-end`, `y-v812-k28-card-end`,
`y-v667-k28-replay-t100`, `y-v667-k28-replay-t200`, `y-v667-k28-replay-t800`,
`normal-v812-k28-s5-settled`, `normal-v667-k28-s5-settled`, `y-v812-mihao-drawer-a`, `normal-v667-mihao-s4-settled`, `normal-v667-mihao-s5-settled`.
That is 18 PNGs. Everything else was judged by probe, plus a text-cut probe (`v7c/cut.mjs`) that tests whether any text line crosses the top of the More cue.

### Not verified

- The F6 change (k28 "timing was clean" only with a priced sale, `2a7f9a3`). Not re-shot. Check on production.
- The loading screen gutter (m6) and the loading frames at all viewports.
- Reduced motion beyond 375x812, and no pixel diff of reduced against normal this time. The 812 reduced run passed all global probes only.
- Share page, OG image, landing, 404 pages. None changed in this wave. Not re-shot.
- Drawer at 1280, replay at 1280 and for mihao and fkey: probe only.
- Two numbers counting at once, and layout shift: not measurable from stills.
