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
   `lib/content/attribution.ts`. The logo is the brand kit's light-background file, bare on paper (no plate; it
   was a white file on an ink plate before lane 30). The line "Public on-chain data. Not financial advice." sits beside it at 1280, below it at 375.

At 1280 the space right of the form and between the form and the folio stays empty on purpose.

## Changes needed in `LandingForm.tsx` and `ConnectButton.tsx` (not made, other lanes own them)

No workaround exists. `Landing.tsx` does not restyle the form from outside: `FORM_FIT` was removed, and `grep -rn FORM_FIT components app` finds nothing (2026-12-01). The form carries its own styles through the shared `Input`, `InputLabel` and `Button` primitives, as built:

- Label: `InputLabel` (`components/ui/input.tsx:24-26`) uses the label style (`labelClass`) in ink-2.
- Input: `Input` (`components/ui/input.tsx:7-22`) is a hairline rule under the text: no box, no mono, body size, `h-12`, 2px ink rule on focus and when invalid. Placeholder "Paste any address".
- Submit: `Button` with `mt-2 self-start` (`LandingForm.tsx:56-58`), so it is not full width.
- Error line: `InputMessage` (`components/ui/input.tsx:28-31`), meta size in ink-2, `role="alert"`, no icon, no red border.
- Example link: "See an example wallet" under the connect control (`LandingForm.tsx:61-66`).
- `tests/app/pages/pages.test.tsx:65` checks the link name "See an example wallet" and its `href` (`EXAMPLE_WALLET_HREF`).

## Loop rounds (shots at 375x812 and 1280x800, headless Chrome)

Round 0, the old page (read from source, `app/page.tsx` before this lane): centered column in `max-w-md`, `text-3xl`
heading, two stacked full-width buttons look, boxed input, centered footer. Replaced wholesale.

Round 1, first build. Five things a default shadcn page also has:
1. Boxed input with a border all round (form markup). Fixed in the form: the shared `Input` is a hairline rule only.
2. Full-width submit button. Fixed: `self-start` on the `Button` (`LandingForm.tsx:56`).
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
Plus the folio: the brand kit's light-background lockup, bare on paper, not recoloured (earlier rounds used the white file on an ink plate).
List empty.

Final shots: `docs/media/screens/landing-375.png`, `docs/media/screens/landing-1280.png`.
