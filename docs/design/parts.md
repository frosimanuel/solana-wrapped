# Parts

Tokens and parts for Solana Wrapped, built against `docs/design/style.md`. `/dev/parts` is the one page that
places every part once. It 404s in production.

## Layout spec of /dev/parts (written before building)

One column, left aligned, nothing centered. Outer gutter 24px at 375px, 48px from 768px; content capped at
640px so the table never stretches across a desktop. Paper background, ink text, one accent block on the
whole page.

From the top, with 64px between sections and a label plus 1px rule opening each one:

1. Nav. One line of label-style words ("Solana Wrapped", "Method", "Sources") with a hairline under it. No
   logo mark. Links underline on hover, nothing else changes.
2. Headline. "Your year, one wallet." at headline size (40px, 800). One short body line under it, meta grey.
3. Input and button. Label "Wallet address", an input that is a rule under the text (placeholder: a real
   looking address), then the single primary button "See my year": ink block, paper label text, 48px high,
   no radius, no icon. Under it a secondary bare word "Try the demo wallet" with a 1px ink underline.
4. Section (the Card). A label "Biggest sells", a rule, then a table of three rows (token, date, amount with
   unit) with hairline horizontal rules only, tabular numbers, numeric column right-aligned, 12px row padding.
   One accent highlighter behind the top number, the only accent on the page.
5. Badge, progress, skeleton. Badge is a plain uppercase label ("Estimated"), no fill. Progress is a 2px ink
   line growing over a rule. Skeleton is a rule that draws in once, no shimmer.
6. Dialog. A single trigger word "How we count" (underlined word, not a button). Opens a full-bleed paper
   sheet with an ink rule at the top, a label, a short paragraph, and the word "close".

Bottom of the page is empty on purpose. No icons, no shadows, no radius, no card boxes.

## Rounds

### Round 1 (first screenshot, 375 and 1280)

Five things a default shadcn page still had:
1. Two-button hero: the primary block and a secondary word stacked together. Fix: the secondary word moved into the hint sentence under the input; one block button on the page.
2. The Label / Input / Description stack. Fix: at 768px and up the label is a left column and the input a right column, spec-sheet style; the description is one sentence with the secondary word inside it.
3. Card header with title above a grey description. Fix: description became a footnote under the table (provenance), header is label plus rule only.
4. A lone badge floating in a showcase row. Fix: it sits in the card header, right aligned, as a plain label ("Estimated") where a badge belongs.
5. The accent highlighter padded the number and pushed the right-aligned column out of line. Fix: `-mr-1` so the figure stays on the column edge.
Also noted: Chrome headless clamps `--window-size` to 500px wide, so 375 is taken through CDP device emulation
(`scratchpad/cdp.mjs`), not the CLI flag; the Next dev indicator badge shows in dev screenshots (not part of the app).

### Round 2

1. Gap between the label and the input on mobile (default equal `gap-6` form spacing). Fix: label and input touch, the button carries its own 24px top.
2. The badge sat lower than the card title (default top-aligned grid header). Fix: baseline alignment in `CardHeader` and `CardAction`.
3. The hint wrapped and left the secondary word orphaned on its own line (default helper text). Fix: shorter sentence, "Read-only, no signature. Or try the demo wallet."
4. Progress and skeleton were below the fold, unchecked. Fix: added full-page (`full-375.png`) and open-dialog captures to the loop; both rendered as designed.
5. The dialog was never seen open. Fix: captured it via CDP click; paper sheet, ink 2px rule on top, label title, the word "close", no overlay blur.

### Round 3

1. The highlighter box overhung the right edge by 4px. Fix: `pl-1` only, so box and figure end on the column edge.
2. The skeleton rule floated at the top of its box like a stray underline. Fix: rule sits at the bottom of the box, in ink-2, draws in once.
3. Every size on the page was close to body size (the default shadcn flat type ramp). Fix: a 96px display figure ("6,396", tracking -0.03em, line-height 0.9, tabular) with its unit beneath.
4. The Next dev indicator covered a table row in the 375 shot. Fix: removed from the capture script (dev tool, not the app).
5. The card header kept an empty second grid row, a loose gap between label and rule. Fix: removed `grid-rows-[auto_auto]`; the description carries its own `pt-2`.

### Round 4

Computed-style audit on `main *` at /dev/parts (CDP): border-radius not 0px on 0 elements; box-shadow resolves to
zero-size transparent layers only (the `shadow-none` utility), so effective shadows are none; background-image on 0
elements; font-family `bricolage` on every element, loaded weights 400, 600, 800; body background rgb(244, 241, 234).
Visual list of five default-shadcn traits left: empty. Known and accepted: the 44-character placeholder address is
clipped by the input edge at 375 (an input cannot wrap).

## Decisions

- Libraries: shadcn (input, dialog, navigation-menu sources, new-york-v4 registry JSON) was used. beui.dev parts
  depend on `motion` and rounded, icon-led styling (read via its search endpoint, not adopted). rareui.com answered
  with a Vercel security checkpoint (HTTP 429), nothing fetched.
- Legacy token names used by other lanes (`bg-bg`, `text-text`, `text-text-2`, `border-line`, `bg-surface`,
  `rounded-card` and friends, `font-display`, `text-hero`) stay as aliases onto the five colors and radius 0, so
  `components/slides/**` compiles and renders in the new look until those lanes migrate.
- `lib/utils.ts` teaches tailwind-merge the theme font sizes; without it `text-label` is dropped next to a text color.
- Input focus is a 2px ink rule (the rule thickens) instead of an outline box, so the input stays a line.
- Chrome headless clamps `--window-size` width to 500px, so 375 is captured through CDP device emulation.
