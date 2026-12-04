# Style

> **Superseded for the look on 2026-12-04 (D-047).** `docs/design/wrapped-direction.md` is the look now: color
> fields, Anton heroes, the kit shapes and grain. What survives from this file: the 2 px focus ring, contrast ≥ 4.5 body
> and ≥ 3 large, mobile-first at 375, Bricolage, tabular numerals, D-043 money, the screenshot-loop exit gate and the
> parts rule. The palette, the three references, the single accent, the type tokens, radius 0 as an absolute and the
> gradient, shadow and texture bans no longer apply to the report, landing or share card.

The look of Solana Wrapped. Written by the orchestrator from three references the build agents never
see. The parts (button, input, card, nav, dialog) come from ui.shadcn.com, beui.dev and rareui.com; the
look comes from here. Every default token in a fetched part is replaced with the values below before the
part is placed. Applies to every screen, the share image and the README screenshots.

## Three references

### Reference A, the newsweekly

A business magazine redesign from the early 2010s, set in one grotesque.

Space
- The outer margin is wide and the same on every page; inside it, one idea per page.
- Elements cluster top-left and the bottom of the page is often empty on purpose.
- Whitespace is what remains after putting one thing on the page, not padding around many things.
- Sections start flush left; nothing is centered except a single giant number.
- Charts sit on the same grid as text, with no box around them.

Type
- One grotesque at two extremes: a tiny label and a giant number or word, little in between.
- Display sizes so large that a word may crop at the edge of the page, on purpose.
- Display line-height around 0.9 and tracking around -0.03em; body set small and dense.
- A number is a headline: the figure is the largest thing on the page, the sentence explains it below.
- No italics, no condensed cuts, no second face anywhere.

Contrast
- Black ink on paper white. That is the whole palette, plus one accent.
- One acid color per spread, used as a solid block or as a highlighter behind black text, never as text.
- Hierarchy comes from size and position, never from color.
- Charts are flat fills in ink and accent; no gradients, no shadows, no 3D.
- The accent appears once per screen, or not at all.

### Reference B, the research network

A quiet web interface for collecting and connecting things, used by designers and researchers.

Space
- Everything left-aligned in one column; the page reads like a document, not a dashboard.
- Vertical rhythm from consistent gaps between lines of text, not from boxes.
- No borders around content; blocks are separated by whitespace alone.
- The UI chrome is one thin line of words at the top, nothing else.
- Density is low and the reading pace is slow; a screen holds a few things.

Type
- One sans, two sizes, weight for hierarchy.
- Text is the interface: links are underlined words, buttons are words, not pills.
- Metadata is the same face in a lighter grey, never smaller than 12px.
- Nothing centered, nothing uppercase except short labels.
- Numbers in running text use the same size as the words around them.

Contrast
- Near-monochrome greys on white; the only strong black is the content itself.
- Interactive state is an underline or an opacity change, never a shadow or a glow.
- Disabled is lighter grey, not a different color.
- No accent color at all; calm is the point.
- Focus rings are a plain 2px ink outline.

### Reference C, the hardware spec sheet

The site of a small electronics maker whose pages read like the manual for the product.

Space
- Generous air around a single object, then a dense specification table beneath it.
- The grid is strict and visible through alignment, never through lines.
- Tables use hairline horizontal rules only, no vertical rules, no zebra fills.
- Sections stack full-width; each starts with a small label and a rule.
- Padding inside a row is tight (8 to 12px); padding between sections is huge (64 to 128px).

Type
- Labels in small uppercase with wide tracking (about 0.08em); values in regular case.
- Numbers always carry their unit, in the same size, set with tabular figures.
- One face, two weights; headings are small, the object is big.
- Columns are left-aligned; numeric columns are right-aligned.
- Nothing is bold for emphasis; bold is for the one thing on the page that is bold.

Contrast
- Black on off-white paper; function colors only as tiny indicators (a dot, a tick).
- The photograph of the object is the only image; everything else is type and rules.
- Buttons are words with a hairline rule under them, or a solid ink block with paper text.
- Rounded corners nowhere; a corner is a corner.
- Hover darkens nothing; it underlines.

## How the three combine here

Space from A: one idea per screen, anchored top-left, bottom often empty, the attribution lockup sits
at the very bottom like a folio. Type from A and C: one typeface at two extremes, tiny tracked labels
and giant tabular numbers with their unit. Contrast from B and C with A's single accent: paper and ink,
hairline rules, one accent block per screen at most. The graveyard slide and the final card may invert
(ink background, paper type) using the same two tokens swapped; no other slide inverts.

## Banned

From cube, verbatim: one typeface, one accent, no card grids, no hero with two buttons.

Also banned here: gradients, glass or blur backgrounds, drop shadows, rounded corners above 0, icons
inside buttons, emoji in the UI, centered body text, more than one primary action per screen, zebra
tables, vertical rules, pills and chips, badges with colored backgrounds, skeleton shimmer (use a
hairline rule that draws in), loaders that do not reflect a real step, recoloring the CoinGecko logo
(paper uses the kit's light-background file, ink uses the kit's dark-background file, both bare: no plate, no filter).

## Tokens

Replace the default shadcn tokens in `app/globals.css` and in every fetched part with these. One source:
`lib/design/tokens.ts` exports them for the share image (Satori) so the card and the screens match.

Typeface
- One family: Bricolage Grotesque (OFL, already partly in `public/fonts/`). Static weights 400, 600, 800.
  Fetch the missing static TTFs from the typeface's official repository, keep the OFL file next to them,
  remove Geist from the font stack. `font-feature-settings: "tnum" 1` on every number.
- Scale at 375px, clamp up for desktop:
  - display: 96px, line-height 0.9, tracking -0.03em, weight 800 (giant numbers, one word headlines);
    may go to 128px when the figure is short.
  - headline: 40px, line-height 1.0, tracking -0.02em, weight 800.
  - body: 17px, line-height 1.5, weight 400.
  - label: 12px, line-height 1.2, tracking 0.08em, uppercase, weight 600.
  - meta: 13px, line-height 1.4, weight 400, ink-2.

Color
- paper `#F4F1EA` (background), ink `#111111` (text, rules, solid buttons), ink-2 `#6B6862` (meta,
  disabled), rule `#D8D3C8` (hairlines), accent `#FF4F00` (one block or highlighter per screen, never
  text under 40px, never on more than one element).
- Inverted (graveyard, final card only): background ink, text paper, rules `#3A3834`, accent unchanged.
- No other colors. Charts use ink and accent fills; a second series uses ink-2.

Radius, shadow, border
- radius 0 everywhere (`--radius: 0`).
- shadows none; `box-shadow` is not used.
- borders are 1px `rule` and horizontal only; a solid button has no border.

Spacing
- Base 8. Allowed steps: 4, 8, 12, 16, 24, 32, 48, 64, 96, 128.
- Screen gutter 24px at 375px, 48px from 768px. Slide content anchored top-left with 32px top padding
  under the progress line; the attribution lockup 24px from the bottom safe area.
- Between sections 64 or 96; inside a table row 12.

Parts, after re-skinning
- Button: ink block with paper text, label style, height 48, padding 0 24, radius 0, no icon; the
  secondary variant is a bare word with a 1px ink underline.
- Input: a hairline rule under the text, no box, body size, paper background, ink caret; error is a
  meta line under the rule, not a red border.
- Card: no card. Where a part library needs a container, it is a section with a label and a rule.
- Nav: one line of words at the top, label style, no logo mark bigger than the text.
- Dialog: full-bleed paper sheet with an ink rule at the top, no rounded corners, no overlay blur,
  closes with a word ("close"), not an icon.

Motion
- Defined in `docs/design/motion.md`. Here only: nothing loops, transform and opacity only, and the
  accent block never animates its color.

## Exit gate for every screen

Screenshot at 375x812 and at 1280x800 with headless Chrome. List five things in the screenshot a default
shadcn page also has (its radius, its shadow, its grey card, its two-button hero, its Geist, its badge
pills, its centered heading, its icon buttons). Fix each. Repeat until the list is empty. Save the final
screenshots under `docs/media/screens/<screen>-<width>.png`.
