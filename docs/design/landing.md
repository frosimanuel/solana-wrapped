# Landing (`/`)

Layout spec first, build second, screenshots third (build prompt). Style source: `docs/design/style.md`.
Code: `components/landing/Landing.tsx`, `components/landing/Attribution.tsx`, rendered by `app/page.tsx`.
The form is `components/slides/LandingForm.tsx`, composed as is.

## Layout spec, in words

One idea: paste any wallet and see its year. Everything is left-aligned on one column inside the gutter
(24px at 375, 48px from 768). Nothing is centered. There is one primary action and no second button.

Top to bottom, same order at both widths:

1. Nav line: label-style words "Solana Wrapped" (a link home) and "The 2026 edition", one hairline rule under them.
2. The giant element: the headline "Your Solana year." at display size, weight 800, line height 0.9. 96px at 375,
   128px from 768. At 375 it breaks into three lines (Your / Solana / year.), at 1280 it is one line.
   The one accent block of the screen is a highlighter behind the word "year." with black text on it.
3. One plain sentence in body size: "Paste any wallet and see its 2026, including the tokens that died on it."
   Max 28 characters wide at 375, 36 at 1280, so it never spans the page.
4. The one input: label in label style, a hairline rule under the text (no box), then the ink "Show my year" block
   (48 high, 24 padding, not full width). Max column 480px.
5. Secondary words under the button, from the form: connect (a bare underlined word) and "See an example wallet".
6. The folio at the bottom: "Powered by" in meta grey plus the CoinGecko API logo, linked from
   `lib/content/attribution.ts`. The logo file is a white wordmark that may not be recoloured, so it sits on a
   small ink plate. The line "Public on-chain data. Not financial advice." sits beside it at 1280, below it at 375.

At 1280 the space right of the form and between the form and the folio stays empty on purpose.

## Changes needed in `LandingForm.tsx` and `ConnectButton.tsx` (not made, other lanes own them)

The landing fits the form's markup from outside with `FORM_FIT` in `Landing.tsx` (arbitrary child selectors).
Delete `FORM_FIT` once the form carries these itself:

- `LandingForm.tsx` label: `text-sm font-semibold` becomes the label style (`labelClass` from `components/ui/label-style.ts`).
- `LandingForm.tsx` input: drop `rounded-tile border border-line bg-surface px-3 font-mono text-sm`; use
  `border-0 border-b border-rule bg-transparent px-0 text-body` (no box, no mono, body size).
- `LandingForm.tsx` submit: drop `rounded-button`, `px-5`; use `self-start px-6` (not full width, padding 24).
  Better, use `Button` from `components/ui/button.tsx` and `Input` from `components/ui/input.tsx`.
- `LandingForm.tsx` error line: `text-loss` maps to ink already; keep as is.
- Any `rounded-*` class left in the form or in `ConnectButton.tsx` fails nothing in the landing test (it skips
  the form), but should go for consistency; the test scans only landing-placed markup.
- `pages.test.tsx` (other lane) still looks for "try the demo" with `DEMO_HREF`; the form links to the example wallet.

## Loop rounds (shots at 375x812 and 1280x800, headless Chrome)

Round 0, the old page (read from source, `app/page.tsx` before this lane): centered column in `max-w-md`, `text-3xl`
heading, two stacked full-width buttons look, boxed input, centered footer. Replaced wholesale.

Round 1, first build. Five things a default shadcn page also has:
1. Boxed input with a border all round (form markup). Fixed with `FORM_FIT`: hairline rule only.
2. Full-width submit button. Fixed: `self-start`, 24px padding.
3. Mixed-case bold "Solana wallet" label in a small default size. Fixed: label style.
4. Mono placeholder text in the input (default `font-mono` on inputs). Fixed: body size, one face.
5. Footer row clipped below the fold at 375 (stacked sections with default `py-12` gaps). Fixed: gaps from the
   spacing steps (16, 24), shorter disclaimer so it takes one line.

Round 2, after fixes. Five candidates checked:
1. Rounded corners or shadows: none, computed radius 0, no shadow class outside the form.
2. Grey card or tinted surface: none; paper background only.
3. Centered heading or footer: none; all flush left.
4. Two-button hero: one ink block; connect and example are underlined words.
5. Geist or a second face: none; Bricolage Grotesque only.
Plus the folio: a white logo on paper would vanish, so it is on an ink plate, not recoloured.
List empty.

Final shots: `docs/media/screens/landing-375.png`, `docs/media/screens/landing-1280.png`.
