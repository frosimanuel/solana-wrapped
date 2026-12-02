# Slides, share card and visual system

Status: design spec, reconciled with the code on 2026-12-01. Slide components live in `components/slides/`, the share
image in `app/s/[shareId]/opengraph-image.tsx` and `lib/card/`. Authority: `docs/VISION.md` > `docs/DECISIONS.md` >
`docs/content/slides-copy.md` (order, copy, labels; its label table follows `lib/slides/copy.ts`) > this file, which owns
only the per-slide layout and the visual system. Attribution follows D-015 ("Powered by CoinGecko API" plus the logo,
one constant in `lib/content/attribution.ts`); the zero-activity deck is 3 slides (D-014); numbers follow D-018 (no tip
stat unless a positive value exists, SOL slide carries "SOL/USD daily prices from CoinGecko").
Stack: Next.js 16, Tailwind v4, shadcn new-york. Contrast numbers below were computed with the WCAG 2.x
relative-luminance formula (not eyeballed).

## 1. Experience

- **Format.** One full-screen vertical story. Design at 375x812, must hold at 360x640 (short phones)
  and 430x932. Use `100dvh`, never `100vh`. Safe areas: `env(safe-area-inset-*)` on top bar and footer.
- **Order (12).** 1 intro, 2 totals, 3 busiest-day, 4 biggest-win, 5 biggest-loss, 6 counterfactual,
  7 graveyard, 8 percentile, 9 airdrops-and-fees, 10 sol-story, 11 closing-card, 12 share-card.
  Slides whose data is missing render their empty state (never skipped silently, except 9 which may be
  dropped when both airdrops and fees are absent; dot count then drops to 11).
- **Zero-activity deck (D-014).** A wallet with no trades in the period gets 3 slides, not 12: intro, a "nothing
  happened this year" slide (the totals empty state), and the closing card. The dot count is 3. The best moment is
  picked by `punchlines.md` priority, then magnitude; the UI shows only missed or dodged counterfactuals.
- **Advance.** Tap right 65% of the card = next, left 35% = previous. Horizontal swipe (threshold 48 px or
  velocity 0.3 px/ms). Keyboard: ArrowRight / Space / Enter = next, ArrowLeft = previous, Home / End,
  `Esc` closes the drawer, `i` opens the drawer of the current slide. No auto-advance (judges read at
  their own pace; auto-advance is also a WCAG 2.2.1 risk). Tap zones are ignored when the event target is
  a button, link or the drawer.
- **Progress dots.** Top of the card, 12 segments in one row (Instagram-story style, 3 px high, 4 px gap),
  filled = seen, current = brighter. Each is a `button` with `aria-label="Slide 4 of 12: Biggest win"`;
  hit area 44 px tall via padding, visual bar stays 3 px. Container has `role="tablist"`-free semantics:
  plain buttons plus `aria-current="step"` on the current one.
- **Top bar (below dots).** Left: wordmark (small). Right: close/restart icon button (44 px). Slide
  number text `4 / 12` is visually hidden, announced via a polite live region on change.
- **Desktop (>= 768 px).** The same card, 9:16, centered: `h-[min(100dvh-48px,860px)] aspect-[9/16]`.
  Backdrop is the current slide's accent glow, `blur-3xl`, 40% opacity, over `bg`. Left/right chevron
  buttons sit outside the card (44 px). Mouse hover does not pause anything. Never stretch the card.
- **Reduced motion.** Under `prefers-reduced-motion: reduce`: no enter animation, no number count-up,
  slide change is an instant swap (opacity only, 0 ms), backdrop glow static. Information is identical.
- **Attribution.** Every slide, same position: fixed footer line inside the card, bottom, above the safe
  area: the prefix "Powered by" (D-015) 12 px / 16 line-height, weight 500, color `text-2` (7.93:1 on bg) plus the official
  CoinGecko API logo lockup (`public/brand/coingecko-api-lockup.svg`, 16 px high), centered, both inside one 44 px-tall link
  to the URL in `lib/content/attribution.ts` in a new tab (`rel="noopener"`). Where only text fits, the full text
  "Powered by CoinGecko API". Both come from the one constant in `lib/content/attribution.ts`, never a literal.
  Footer never overlaps content: slide body has `pb-14`. On the share card it is part of the image
  (section 4). Footer is part of `StoryShell`, so no slide can forget it.
- **Provenance trigger.** Info icon (lucide `Info`, 20 px glyph in a 44 px button) top-right of the hero
  block, labelled `How we computed this`. Opens `ProvenanceDrawer` (shadcn Drawer on mobile, Sheet side
  right on desktop). Same trigger position on every slide so thumbs learn it.
- **Enter animation (shared).** `.enter` = opacity 0 to 1 plus `translateY(12px)` to 0, 320 ms,
  `cubic-bezier(.2,.8,.2,1)`, children staggered by 60 ms via `--i`, max 4 steps. CSS only, wrapped in
  `@media (prefers-reduced-motion: no-preference)`. Per-slide notes below name only what differs.

## 2. Per slide

Legend for wireframes: `H` hero number, `s` secondary, `P` punchline, `(i)` drawer trigger, `F` footer.
Hero numbers use `display` face; type steps are named in section 3 (`t-hero` 72/76, `t-xl` 44/48,
`t-lg` 28/34, `t-md` 18/26, `t-sm` 14/20, `t-xs` 12/16). Punchlines are `t-lg` display, max 3 lines,
max 90 characters, placed directly under the hero (never below the fold). All text is left aligned
(better for wrapping, easier for translation); hero numbers may be centered only on slide 1 and 11.

Common empty state: the slide keeps its title, replaces the hero with a plain sentence in `t-lg`
(for example "No big losses. Rare and impressive."), keeps `(i)` active (the drawer explains what was
looked for and the window), and uses `text-2` for the sentence. Never show 0, N/A or an empty chart.

### 1 intro
```
|[=][-][-][-][-][-][-][-][-][-][-][-]|
| wordmark                        x  |
|                                    |
|  Hq48…cR3e                         |  address chip, t-md, mono-ish
|                                    |
|  Your 2026                         |  t-xl
|  on Solana                         |  t-xl
|                                    |
|  Jan 1 to Dec 1. Year still open.  |  t-sm, text-2
|  [ Start  > ]                      |  Button, 48 px high
| Powered by [CG API logo]           |
```
Hero: the words "Your 2026" at `t-hero` (this is the one slide whose hero is text). Punchline: none.
Empty: "No 2026 activity" state (section 6), no Start button, offers "Try an example wallet".
Animation: headline lines rise with the shared stagger. Drawer: window and what counts as activity.

### 2 totals
```
| dots / bar                         |
| Swaps in 2026              (i)     |
|  1,284                             |  H t-hero
|  swaps across 37 tokens            |  s t-md
|  ------------------------------    |
|  $182k  volume     SOL  top token  |  2 stat tiles, t-xl value, t-sm label
|  P: "You swapped more than a day"  |
| Powered by [CG API logo]           |
```
Hero: swap count, `t-hero`, tabular numerals. Secondary: distinct tokens, USD volume (3 significant
digits, "$182k"), most-traded token as `TokenChip`. Punchline under the tiles. Empty: "0 swaps".
Animation: hero fades in; count-up under 400 ms is allowed only with motion enabled.

### 3 busiest-day
```
| Your busiest day           (i)     |
|  Tue 14 Apr                        |  H t-xl (date is the hero)
|  63 swaps in 24 hours              |  s t-lg
|  [ 31-day mini bars, today hi ]    |  60 px high, 12 px bars, labelled
|  P: "That day had a plot."         |
```
Hero: the date at `t-xl`, count at `t-lg`. Secondary: mini bar strip of the month (decorative, with a
text summary in `aria-label`). Empty: "No single day stood out" when max day < 3 swaps.

### 4 biggest-win
```
| Biggest win                (i)     |
|  [TokenChip BONK]                  |
|  +$4.2k                            |  H t-hero, gain color + ▲
|  realized, average-cost method     |  s t-sm
|  Bought 3 Mar, sold 19 Mar         |  s t-md
|  P: "Well timed."                  |
```
Hero: realized USD gain, `t-hero`, gain accent, always with `▲` and a `+`. Secondary: dates and
holding days. Unrealized wins carry an `Unrealized` Badge (outline) and the sentence is rewritten as
"still holding". Empty: "No realized win yet".

### 5 biggest-loss
Mirror of slide 4: hero `-$1.1k` in loss accent with `▼`, `Realized` Badge, token chip, dates. The
punchline is kind, never mocking the user's money (copy lane owns the tone). Empty: "No big losses."

### 6 counterfactual
```
| What if you had waited?    (i)     |
|  [TokenChip WIF]                   |
|  4 days                            |  H t-hero ("days before")
|  before WIF rose 10x               |  t-lg
|  Sold 6 Jun at $0.41  > $4.10      |  two price pills, t-md
|  P: "Hindsight is undefeated."     |
|  (1 of 3)  < >  swipe inside       |
```
Hero: gap in days, `t-hero`. Secondary: sold price and later peak, labelled with the date. At most 3
counterfactuals; they cycle with in-card chips (not the slide swipe), each reachable by tap. Missing
price history: that token shows `No price history` Badge and is excluded from the count. Empty: "Nothing
to second-guess: no sale was followed by a big run." Animation: price pills slide in from left, 60 ms apart.

### 7 graveyard
```
| Token graveyard            (i)     |
|  3 tokens                          |  H t-hero, graveyard tone
|  you held are now dead             |  t-lg
|  ┌──────────────────────────┐      |
|  | [x] PEPE2   died 12 Feb  |      |  rows: chip, name, death date
|  | [x] MOON    died 3 Apr   |      |  max 4 rows, "+2 more" row
|  └──────────────────────────┘      |
|  Dead = no volume since that date  |  t-xs, rule in plain words
|  P: "Rest in peace."               |
```
Hero: dead token count. Rows use `grave` tone with a tombstone glyph (lucide `Skull` or custom cross, 16 px)
so the meaning is not color-only; dates `DD Mon` (year shown only if not 2026). Empty: "Nothing in
your history died. Clean record." Animation: rows fade in top-down, 60 ms each, desaturated.

### 8 percentile
```
| Compared with other wallets (i)    |
|  Top 12%                           |  H t-hero
|  by realized profit                |  t-lg
|  [ strip 0-100, marker at 88 ]     |  rule + tick labels, 8 px high
|  Out of 1,000 sampled wallets,     |  t-sm, caveat always visible
|  collected 28 Nov. Not all wallets.|
|  P: "Not bad at all."              |
```
Hero: `Top N%` (never "N-th percentile" jargon). The sample caveat line is part of the slide, not only the
drawer (VISION: real percentile with method shown). Marker has a text label. Empty (wallet too small to
rank, under 5 swaps): "Not enough activity to compare yet."

### 9 airdrops-and-fees
```
| Free tokens and fees       (i)     |
|  $340                              |  H t-xl "received free"
|  in airdrops                       |
|  ------------------------------    |
|  $86  paid in fees                 |  H2 t-xl
|  14   failed transactions          |  s t-lg
|  P: "Tokens are not always free."  |
```
Two stacked heroes at `t-xl`; airdrop value labelled "valued at price on receipt". Optional slide:
when only one half exists, show that half only. Empty of both: slide omitted (see section 1).

### 10 sol-story
```
| You vs just holding SOL    (i)     |
|  -$2.3k                            |  H t-hero, gain/loss color + glyph
|  compared with holding SOL         |  t-lg
|  [ two lines: you / hold SOL ]     |  120 px high, direct labels at line ends
|  P: "SOL did the heavy lifting."   |
```
Hero: difference between the user's PnL path and a hold-SOL baseline. Chart: two lines with end labels
(no legend), line styles differ (solid vs dashed), not color alone. Empty: "No SOL history to compare."

### 11 closing-card
```
| Your 2026 in one line      (i)     |
|  [ Wordmark ]                      |
|  P (big): the best moment sentence |  t-xl, 4 lines max
|  3 chips: swaps | top token | Top % |
|  [ See your card > ]               |
```
No new hero; it repeats the single best moment. Empty: uses the intro empty state text. Animation: chips pop in with the shared stagger.

### 12 share-card
```
| Share your card                    |
|  [ card preview 1200x630 scaled ]  |  aspect 1.9:1, full width
|  [ Save story 1080x1920 ] [ Copy link ]   (Button, 48 px)
|  [ Share on X ]  [ Mint (connected only) ]
|  Anyone with the link sees this card. |
```
Preview is an `<img>` of the real `opengraph-image` URL (what X will render), with `alt` text
spelled out. Buttons stack on 375, 2 columns from 430. Empty: not reachable (no activity has no card).

## 3. Visual system

**Why dark first.** The deliverable is a screenshot on X and Telegram: a dark card survives
re-compression, feels native in dark-mode timelines and keeps accents readable. There is no light mode
at launch (a light share variant is a Should item; leave tokens ready, do not build it now).

```css
@theme {
  --color-bg:        #0B0B14;  /* page and card ground */
  --color-surface:   #161624;  /* tiles, rows, drawer */
  --color-surface-2: #1F1F32;  /* hover, pressed, chips */
  --color-line:      #2C2C44;  /* 1 px borders (decorative only) */
  --color-gain:      #38BDF8;  /* sky blue */
  --color-loss:      #FB923C;  /* orange */
  --color-grave:     #B4A99A;  /* warm ash */
  --color-text:      #F4F4FA;
  --color-text-2:    #A3A3BA;
  --color-focus:     #F4F4FA;
}
```
Contrast (against `bg` #0B0B14 / `surface` #161624): text 17.88 / 16.32; text-2 7.93 / 7.24;
gain 9.14 / 8.35; loss 8.65 / 7.90; grave 8.47 / 7.73. `bg` as text on a gain or loss fill: 9.14 and
8.65. Muted `#8A8AA3` (5.82 / 5.32) is allowed only for placeholder and disabled text of 14 px or more.
All pass 4.5:1 for body, so 12 px footer text is safe. `line` is decorative and never carries meaning.

**Colorblind rule.** Gain is blue and loss is orange: separated on the blue-yellow axis, which stays
distinct under deuteranopia and protanopia (red-green pairs are banned). Their luminance is almost
equal (ratio 1.06:1), so hue alone must never be the signal: gains always carry `+` and `▲`, losses `-`
and `▼`, and the word "realized" or "unrealized" is present. Never use red or green. The graveyard
tone is a desaturated warm gray, so it reads as "neutral and gone", not as a third signal color.

**Typography.** Two faces, both SIL OFL 1.1, both shipped as static ttf (Satori in `next/og` does not
reliably support variable fonts, so instantiate static weights), subset to Basic Latin plus `$ % + - , . … ▲ ▼ ·`
digits, tabular figures kept (`tnum`). Target under 150 KB each; realistically 25-60 KB.
- Option A (chosen): display **Bricolage Grotesque** (OFL 1.1) weight 700, text **Geist** (OFL 1.1) weights 400 and 600.
- Option B: display **Space Grotesk** (OFL 1.1) 700, text **Inter** (OFL 1.1) 400 and 600. Safer and more
  common; use it if Bricolage's numerals look uneven in the OG render (check "1,284" and "$4.2k").
- Subsetting: `pyftsubset` with `--unicodes` list above, `--layout-features=tnum,kern`, output ttf into
  `assets/fonts/`. Page uses the same ttf through `next/font/local`, so the card and the app match.
- Number rendering: `font-variant-numeric: tabular-nums` for all numerals; hero numbers never wrap.

| Step | Name | px / line-height | Use |
|---|---|---|---|
| 1 | `t-hero` | 72 / 76, display 700, -0.02em | the one hero number |
| 2 | `t-xl` | 44 / 48, display 700 | dates, secondary heroes, closing sentence |
| 3 | `t-lg` | 28 / 34, display 600 | punchlines, sub-heroes |
| 4 | `t-md` | 18 / 26, text 400 | body, chips |
| 5 | `t-sm` | 14 / 20, text 400-600 | labels, captions, caveats |
| 6 | `t-xs` | 12 / 16, text 500 | footer attribution, tick labels (floor) |

Hero fit: at 375 px the card text area is 343 px, so `t-hero` holds 6 characters ("$182k", "1,284").
Longer values step down one size via a `fit` rule in `HeroNumber` (72, then 56, then 44), never smaller.
Respect user font scaling: sizes in `rem`, layout tested at 200% text.

**Shape and space.** Radii: card 28 px (desktop frame), tile 16, chip 999, button 14. Spacing on a 4 px
base, card gutter 20 px, block gap 16/24. Elevation: tiles use no shadow, only `surface` plus 1 px
`line`; the desktop card casts `0 24px 80px -12px rgb(0 0 0 / .6)`. One accent glow per slide (radial
gradient, 20% opacity, top-left) tinted gain/loss/grave according to the slide's mood; no gradients on text.

**Wordmark.** "Solana Wrapped" set in the display face, 700, two lines on large uses ("Solana" / "Wrapped"),
lowercase-free title case, with a small gain-blue square dot `■` after "Wrapped" as the only mark. No
icon needed, so there is nothing to license or imitate. Avoid: the Solana Foundation parallelogram/slash
bars and the purple-to-green gradient (`#9945FF` to `#14F195`), Spotify's green (`#1DB954`), rounded
rotated-sound-wave motifs, and their gothic-style typography. Do not use the word "Spotify" or its
mood-board tropes (duotone blobs). The product states "Not affiliated with Solana Foundation" in the README
and the landing footer, not in the cards.

## 4. Share card

Two renders of one data object (`ShareCardData`) through two layouts in `opengraph-image.tsx`:
1200x630 (default OG and Twitter `summary_large_image`) and 1080x1920 story (`?v=story`, same route
helper, served as an image the user can save). Node runtime. Everything inline-styled for Satori:
flexbox only, no `grid`, no CSS variables (inline hex from the same token file), no external fetches.

### 1200x630
```
|  Solana Wrapped ■                           2026 so far |
|                                                         |
|  Hq48…cR3e                                              |
|  [BEST MOMENT, display 700, 72 px, max 2 lines]         |
|  "Sold WIF 4 days before a 10x."                        |
|  [ 184 swaps ] [ 37 tokens ] [ Top 12% ]                |
|  Top 12% of 1,000 sampled wallets, by realized profit   |
|  Powered by [CG API logo]         solanawrapped.app/xxxx|
```
### 1080x1920 story
```
|  Solana Wrapped ■ · 2026                |  top 160 px kept clear (UI overlay)
|  Hq48…cR3e                              |
|  [BEST MOMENT, 120 px, up to 5 lines]   |
|  [chip][chip][chip]  stacked, 1 per row |
|  Top 12% of 1,000 sampled wallets       |
|  Powered by [CG API logo]             |  bottom 260 px kept clear for the story UI
|  solanawrapped.app/xxxx                 |
```
- **Fields (all required except where noted).** Address shortened to first 4 and last 4 with an ellipsis
  character (`Hq48…cR3e`); year with "so far" until Dec 31; the one best moment (the single punchline with
  the highest priority, chosen by the report, one sentence); 3 stat chips (swaps, tokens, one of
  top-token / best percentile); percentile line with sample size and "sampled" wording (hidden if the
  wallet has under 5 swaps, replaced by nothing, no placeholder); attribution "Powered by" + the logo lockup (24 px high on the 1200 px OG card) at
  `t-xs` equivalent (24 px on 1200 wide so it stays 12 px when a feed scales it down to ~600 px); site URL.
- **Never on it.** Full PnL table, any list longer than 3 items, raw numbers with more than 3 significant
  digits ("$4.2k", "184", not "$4,213.87"), the full address, token logos fetched from remote URLs,
  anything the user did not see on a slide, any amount of unrealized value stated as realized.
- **Colors.** `bg` ground, `surface` chips, gain or loss accent only on the best-moment keyword and the
  glyph. Same contrast table as section 3. Text never under 24 px at 1200 wide.
- **Fallback.** No data for the id: card still renders with the wordmark, "A Solana year in review",
  attribution and URL, HTTP 200 (so previews never break); missing best moment uses the top-token line.
- **Assets and budget (500 KB bundle limit).** Fonts: 2 ttf subsets, Geist 400+600 plus Bricolage 700,
  three files at about 40 KB each = ~120 KB, hard cap 300 KB total. No raster images, no remote images.
  Wordmark dot is a CSS square. JSX and inline styles < 20 KB. Expected total ~150 KB; fail the build
  step in `scripts/` (check script) if `assets/fonts` exceeds 300 KB. Alt text: "Solana Wrapped card
  for Hq48…cR3e: <best moment>. Powered by CoinGecko API."

## 5. Components

shadcn new-york from `components/ui/`: **Button** (primary Start/Share, ghost icon buttons, all `h-12`
min on mobile, `size-11` for icon only), **Card** (stat tiles, graveyard list), **Badge** (Realized,
Unrealized, No price history, Dead), **Drawer** (vaul, mobile provenance) and **Sheet** (desktop side,
`side="right"`), **Progress** (loading stages), **Tooltip** (desktop-only hints; never the only place
a fact appears, since touch has no hover), **Skeleton** (loading shapes). No new UI libraries.

Custom components in `components/slides/`:
```ts
type StoryShellProps = {
  readonly slides: readonly SlideDef[]      // { id, title, mood: 'gain'|'loss'|'grave'|'neutral', render }
  readonly index: number
  readonly onIndexChange: (i: number) => void
  readonly onClose: () => void
  readonly provenance: Readonly<Record<string, ProvenanceItem>> // keyed by slide id
}
// Owns: dots, tap zones, swipe, keys, footer attribution, live region, desktop frame, glow.

type HeroNumberProps = {
  readonly value: string          // already formatted, <= 3 significant digits
  readonly a11yLabel: string      // full sentence for screen readers
  readonly tone?: 'neutral' | 'gain' | 'loss' | 'grave'
  readonly size?: 'hero' | 'xl'   // auto steps down to fit, see section 3
  readonly signed?: boolean       // adds + / - and ▲ / ▼ glyph
}

type TokenChipProps = {
  readonly symbol: string
  readonly name?: string
  readonly logoUrl?: string | null   // may be missing or fail to load
  readonly mint: string              // used to seed the fallback color
  readonly dead?: boolean
}
// Fallback: if logoUrl is null or onError fires, show a circle with the first 1-2 letters of the
// symbol on surface-2, hue derived from a hash of mint (muted, within the contrast table), never a
// broken-image icon. Image has explicit width/height to avoid layout shift. In OG: letters only.

type ProvenanceItem = {
  readonly title: string                           // "Realized profit"
  readonly source: readonly string[]               // endpoints / data sources, plain names
  readonly method: string                          // "Average cost. Unrealized labelled separately."
  readonly window: string                          // "1 Jan 2026 to 1 Dec 2026 (UTC)"
  readonly coverage?: string                       // fallback-mode caveat when no Helius key
  readonly sample?: { readonly size: number; readonly collectedOn: string } // percentile only
}
type ProvenanceDrawerProps = {
  readonly item: ProvenanceItem
  readonly open: boolean
  readonly onOpenChange: (open: boolean) => void
}
// Renders as Drawer below 768 px, Sheet at or above. Focus returns to the trigger on close.
```

## 6. States

- **Loading** (route `/wrapped/[address]`): a single screen with `Progress` (determinate when a stage
  count is known, otherwise indeterminate with the stage text changing) and a stage list with
  state icons: `Reading your transactions (page 3 of 7)`, `Looking up prices (12 of 41 tokens)`,
  `Comparing with other wallets`, `Writing your punchlines`. Each stage shows a check, spinner or
  waiting dot plus text (not color alone). Real counts come from the `/step` responses; if no count,
  say "this wallet is large, still going" after 20 s and show elapsed seconds. Skeletons mimic slide 2.
  `aria-live="polite"`, `role="status"`, announced at stage changes only. Never fake percentages.
- **Errors** (plain language, one retry action each): `INVALID_ADDRESS` "That does not look like a Solana
  address. Check for missing characters." Token account / program rejections use the plan wording.
  Rate limit or upstream failure: "CoinGecko is busy. Your wallet is fine. Try again in a minute",
  with a Retry button and the partial results kept when any stage finished. Partial data: slides that
  lack data use their empty state plus a `Some data unavailable` Badge linking to the drawer.
  Fallback-mode coverage caveat (no Helius key): a persistent line on slide 2 and in every drawer.
- **No 2026 activity:** after validation the intro shows "No swaps found in 2026 for Hq48…cR3e", a
  one-line reason list (new wallet, only transfers, wrong address), `Try an example wallet` buttons (3)
  and a paste field. No story, no share card.
- **Judge mode (pasted address) vs connected wallet.** Same story and cards. Differences: connected
  shows the wallet name and a `Disconnect` ghost button in the top bar and slide 12 gets `Mint` (primary)
  with the devnet label; pasted shows a `Connect wallet to mint` secondary note instead of a disabled
  button (no dead controls). Pasted mode shows a small `Read-only view` Badge on slide 1. Connect only
  reads the address, and says so in its confirmation sentence. The mint button never renders in
  judge mode, the connect prompt never blocks the story.

## 7. Accessibility checklist

- Contrast: all text 4.5:1 or better (table in section 3), non-text UI (focus ring, dot bars) 3:1 or better
  (focus ring `#F4F4FA` on bg 17.88:1; current dot vs seen dot differ by length-independent brightness plus 2 px height).
- Focus order: skip-to-content link, close button, dots (left to right), slide content in reading order,
  `(i)` trigger, Next/Previous buttons (visually present on desktop, hidden-but-focusable on mobile),
  footer link. Focus ring 2 px solid `focus`, 2 px offset, never removed. Drawer traps focus and returns it.
- Hit targets: every interactive element at least 44x44 px (dots, info icon, close, chips that act).
- Text alternatives: `HeroNumber` renders the visual number `aria-hidden` and a visually-hidden sentence
  ("1,284 swaps in 2026"), or one element with `aria-label` of the full sentence; charts have a
  text summary adjacent or in `aria-label`; logos are decorative (`alt=""`) next to the symbol text.
- Not color alone: glyphs `▲▼+-`, words "Realized/Unrealized", tombstone icon on graveyard, direct line
  labels and dash styles on the SOL chart, text on percentile marker.
- Announce slide changes in a polite live region ("Slide 4 of 12, Biggest win"); do not move focus on advance.
- Reduced motion honored (section 1). No flashing, no auto-advance, no video.
- Touch gestures have keyboard and button equivalents; tap zones do not hijack text selection in the drawer.
- Zoom: no horizontal scroll at 320 px width or 400% zoom for the drawer and states; text at 200% stays inside the card (the card scrolls vertically inside as a last resort).
- Language: `<html lang="en">`. Numbers use `Intl.NumberFormat('en')` with compact notation, 3 significant digits.

## 8. Open questions for the orchestrator

1. Resolved: slide order and copy follow `docs/content/slides-copy.md` (same 12 slides, same order). Slides 9 and 10 are
   optional in the demo cut; 9 is dropped when both airdrops and fees are absent (D-014, `lib/slides/view-model.ts`).
2. Font pair: ship Option A (Bricolage Grotesque + Geist) or the safer Option B (Space Grotesk + Inter)? It only
   changes two ttf files; I propose A unless the OG render check fails.
3. Domain and short URL on the card (`solanawrapped.app/xxxx` is a placeholder): which real host, and is the
   id a short opaque slug or the address?
4. Story variant 1080x1920: ship in the first release, or only 1200x630 (the story is a Should-level extra)?
5. Light share-card variant (plan Should #5): confirm it stays out of scope for the build window so no light tokens are built.

### OG rendering notes (share-card lane, 2026-12-02)
- Implementation: `lib/card/model.ts` (pure payload to `CardModel`), `lib/card/render.tsx` (Satori tree),
  `lib/card/respond.tsx` (`ImageResponse`, cache headers, fallback), `app/s/[shareId]/opengraph-image.tsx`.
  `pnpm tsx scripts/render-card.ts [demo.png] [fallback.png]` renders both offline (ImageResponse runs outside Next).
- Fonts actually loaded: Bricolage Grotesque 700 and Geist 600 only (244,132 bytes, unsubsetted; no fonttools on the
  machine). Geist 400 is not loaded, so body text on the card renders at 600. Cap in tests: 300 KB.
- Numerals check (D-012): "1,284", "$4.2K", "3.4x" and 0 to 9 in Bricolage 700 render evenly at 128 to 168 px,
  so Option A stays. Triangles for gain/loss are inline SVG, not font glyphs.
- Headline priority: percentile (hidden under 5 swaps), then counterfactual multiple, then swaps, then graveyard count.
  The payload has no punchline text, so "best moment sentence" from the layout sketch is not on the card yet.
- No site URL on the card (domain not decided). Story variant (1080x1920) not built.
