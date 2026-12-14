# Slides, share card and visual system

Status: design spec, rewritten for the seven-slide deck on 2026-12-02 (D-023). Slide components live in
`components/slides/`, the share image in `app/s/[shareId]/opengraph-image.tsx` and `lib/card/`. Authority:
`docs/VISION.md` > `docs/DECISIONS.md` > `docs/design/screens.md` section 1 (order, what each slide says) >
`docs/content/slides-copy.md` (copy and labels; its label table follows `lib/slides/copy.ts`) > this file, which
owns only the per-slide layout. The look is `docs/design/style.md` (D-020) and the card is `docs/design/card.md`
(D-027). Attribution follows D-015 ("Powered by CoinGecko API" plus the logo, one constant in
`lib/content/attribution.ts`); numbers follow D-018 (no tip stat, ever rendered; the SOL comparison carries
"SOL/USD daily prices from CoinGecko"). The zero-activity deck is 3 slides (D-014).

## 1. Experience

> **Superseded in part by `docs/design/motion.md` v2 (lane 32, D-038 to D-041).** Marked below: transitions (wipe up, not cuts), reduced-motion wording (counts are allowed when they land on the true value), desktop layout (centered stage plus ambient band), the intro title moment, the one-fact rule across slides 1, 5 and 6, and the 4:5 card face. The advance rules, keys, order and section 7b stay as written. Motion v2 adds: a tap on an unsettled screen settles it, the next tap advances.

- **Format.** One full-screen vertical story. Design at 375x812, must hold at 360x640 and 430x932. Use `100dvh`,
  never `100vh`. Safe areas: `env(safe-area-inset-*)` on top bar and footer.
- **Order (7).** 1 intro, 2 totals, 3 trades (best and toughest), 4 graveyard, 5 what-if, 6 percentile,
  7 card. Slide ids are the `SlideKey` values in `lib/content/types.ts`. A slide without data is skipped, never
  filled with a placeholder (D-023): trades, graveyard, what-if and percentile drop out of the deck when they have
  nothing to say, so a thin wallet gets 5 or 6 dots and a full wallet 7. Intro, totals and card always render.
  The 12-slide order (busiest-day, biggest-win, biggest-loss, airdrops-and-fees, sol-story, closing-card,
  share-card) was cut in `docs/design/screens.md` section 2; each survives as a line on a surviving slide.
- **Zero-activity deck (D-014).** A wallet with no trades in the period gets 3 slides: intro, the totals empty state
  ("nothing happened this year"), and the card's quiet ending. The dot count is 3.
- **Advance.** Tap right 65% of the card = next, left 35% = previous. Horizontal swipe (threshold 48 px or
  velocity 0.3 px/ms). Keyboard: ArrowRight / Space / Enter = next, ArrowLeft = previous, Home / End,
  `Esc` closes the drawer, `i` opens the drawer of the current slide. No auto-advance (WCAG 2.2.1 risk). Tap zones
  are ignored when the event target is a button, link or the drawer.
- **Progress dots.** Top of the card, one segment per slide in the deck (7 at most), Instagram-story style. Each is a
  `button` with `aria-label="Slide 4 of 7: Graveyard"`; hit area 44 px tall via padding. Plain buttons plus
  `aria-current="step"` on the current one.
- **Top bar (below dots).** Left: wordmark (small). Right: close/restart icon button (44 px). The slide number is
  announced through a polite live region on change.
- **Desktop (>= 768 px).** (v2: motion.md section 3.1, stage height `min(100dvh - 64px, 900px)`, ambient band behind.) The same card, 9:16, centered, never stretched, with chevron buttons outside it.
- **Reduced motion.** (Superseded: motion.md section 9.) Under `prefers-reduced-motion: reduce`: no enter animation, no count-up, instant slide swap. v2: same path, and counts are otherwise allowed when they land on the true value.
  Information is identical. Motion detail lives in `docs/design/motion.md`.
- **Attribution.** Every slide, same position: footer line inside the card, above the safe area, "Powered by" plus
  the CoinGecko API logo in one link (`lib/content/attribution.ts`, never a literal). Footer is part of
  `StoryShell`, so no slide can forget it. On the share card it is part of the image.
- **Provenance.** Each slide shows one plain provenance line (the `source` field of `SLIDE_COPY`) above the footer,
  and an info button labelled `How we computed this` opens `ProvenanceDrawer`. Same trigger position on every slide.

## 2. Per slide

Legend: `H` hero number, `s` secondary, `P` punchline, `(i)` drawer trigger, `F` footer. Punchlines come from the
pools in `docs/content/punchlines.md`, mapped by `lib/content/select.ts`. All text is left aligned. What each slide
says and its edge cases (3 trades, 2,000 trades, no dead tokens, only lost money) are in
`docs/design/screens.md` section 4; this section adds only layout.

Common empty state: the slide keeps its title and replaces the hero with the plain sentence from `SLIDE_COPY[key].empty`
(slides that can be skipped are skipped instead). Never show 0, N/A or an empty chart.

### 1 intro
Hero: the words "Your 2026 on Solana", with the short address chip, the period line ("2026 so far") and the teaser
("14 trades, 6 tokens, and 3 of them didn't make it."). No punchline, one Start action. Empty: no-activity state
with "Try an example wallet".

### 2 totals
Hero: trade count with "on {activeDays} days" under it; when `activeDays <= 10` the sentence "Your year happened in
{activeDays} days" is the hero. Tiles: tokens, dollars traded, top token (`TokenChip`). One line for the busiest day,
plus up to two lines for free tokens (worth $10 or more) and failed transactions (10 or more). Never a tips line.
Punchline from the `totals` pool.

### 3 trades
Two halves. Top: token chip, profit hero (`t-hero`, gain colour with a plus sign and an up triangle), multiple and the two
dates. Bottom, smaller: the toughest trade with a down triangle. The loss never renders larger than the win. A missing
half does not render; a dead token carries a tombstone mark and "now in the graveyard". Hold time 0 reads "same day".

### 4 graveyard
Hero: "N of M" tokens dead. Up to 5 tombstone rows (chip, first traded, last active), "and N more". Rows carry the
tombstone glyph so meaning is not colour-only. Same-day deaths read "gone the same day you bought in". The rule in
plain words sits under the rows. This slide and the card may invert ink and paper (D-020).

### 5 what-if
Two cards. Sell-then-climb: hero in days ("4 days before WIF rose 3.4x"), the sale price and the peak, both dated, up to
3 cards cycled with in-card chips. The SOL card: "$303 ahead of SOL" or "behind", with the line "SOL/USD daily prices from
CoinGecko" under it (D-018). Tokens without price history show "No price history for this one" and stay out of the numbers.

### 6 percentile
Hero: `Top N%` when the best metric is top 25% or better, otherwise "More than N of every 100". Four bars (trades,
volume, profit, tokens tried) and the sample line, always visible on the slide: size, collection date, how wallets were
picked. Skipped when the sample is a placeholder (D-014, D-025) or under 5 swaps.

### 7 card
The card preview (the real `opengraph-image` URL) with the best-moment sentence, at most 3 chips and the short address.
Actions: Share on X, copy link, download image, "Pick a different moment" (the moment picker lists the punchlines of
slides 3 to 6), "See another wallet". No mint control (D-026). Layout of the image itself: `docs/design/card.md`.

### nfts (D-086, added Dec 14 to the Wave C deck)
Key `nfts`, after `held` (holder, thin) or `top5` (heavy, degen, graveyard); also a no-swap screen. Hero: the count of
NFTs the wallet holds now. One punchline: the top verified collection by name when it holds 2 or more, else "no two from
the same collection" (only when no collection holds 2), else a plain count. A small row under it names the top
collection and its count. Source line "NFTs held today, from Helius." plus the as-of date; the drawer names
`getAssetsByOwner` and says airdrops count and that arrival or departure dates are not known. Skipped (no placeholder)
when `extras.nfts` is absent or the count is under 3. No card moment, no "mint" copy, no values.

## 3. Visual system

Owned by `docs/design/style.md` and `lib/design/tokens.ts` (D-020): paper `#F4F1EA`, ink `#111111`, one accent
(`#FF4F00`) per screen, one typeface (Bricolage Grotesque), radius 0, no shadows, hairline rules. The earlier dark
palette, the Geist pairing and the 12-segment dot row are retired. Gain and loss still never rely on colour alone:
gains carry `+` and an up triangle, losses `-` and a down triangle, and the words "realized" or "unrealized" appear.

## 4. Share card

Owned by `docs/design/card.md` (D-027: the card leads with the strongest real moment). Fields: short address, period,
the best-moment sentence, at most 3 chips, the percentile line with sample size only at Top 25% or better,
"Powered by" plus the logo. Never on it: a full address, a list longer than 3 items, amounts with more than 3
significant digits, any loss figure as the headline.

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
  shows the wallet name and a `Disconnect` ghost button in the top bar and there is no mint control (cNFT is not built, D-026). Pasted mode shows a small `Read-only view` Badge on slide 1. Connect only
  reads the address, and says so in its confirmation sentence. The connect prompt never blocks the story.

## 7. Accessibility checklist

- Contrast: all text 4.5:1 or better (tokens in `lib/design/tokens.ts`), non-text UI (focus ring, dot bars) 3:1 or better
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
- Announce slide changes in a polite live region ("Slide 4 of 7, Graveyard"); do not move focus on advance.
- Reduced motion honored (section 1). No flashing, no auto-advance, no video.
- Touch gestures have keyboard and button equivalents; tap zones do not hijack text selection in the drawer.
- Zoom: no horizontal scroll at 320 px width or 400% zoom for the drawer and states; text at 200% stays inside the card (the card scrolls vertically inside as a last resort).
- Language: `<html lang="en">`. Numbers use `Intl.NumberFormat('en')` with compact notation, 3 significant digits.

## 7b. End of the deck (lane 30, D-038)

The last slide is not a dead end. A row above the footer hairline carries two plain text actions, left "Watch again"
(back to slide 1, its arrival plays again) and right "Try another wallet" (link to `/`). Share stays the one primary
action inside the card. On desktop the top-right NEXT becomes "Watch again" on the last slide, so it never sits greyed
out. ArrowRight, Space and Enter on the last slide move focus to the bottom "Watch again" button instead of doing
nothing; a bare tap or swipe does not loop, so a stray tap cannot throw the viewer back to the start.

## 8. Open questions

See `docs/WAITING-ON-CUBE.md` and `docs/design/screens.md` section 8. Resolved here: the slide order and copy follow
`docs/content/slides-copy.md` (7 slides, D-023).
