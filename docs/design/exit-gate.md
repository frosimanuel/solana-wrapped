# Exit gate (lane 19, style-exit-gate)

cube's last step: screenshot, list five things a default shadcn page also has, fix each, repeat until the list is empty.
Shots at 375x812 (DPR 2) and 1280x800, headless Chrome over CDP, local dev server with only the three baked wallets
(mihao 5FZf...ftiJ leads, FKey and 28K7 at 375 for overflow). Share page seeded from the mihao fixture through
`buildSharePayload`. Final shots are the existing `docs/media/screens/` names, overwritten.

## Round 1 (all screens)

Looked at: landing, slides 1 to 7, share, share-gone, loading, unknown, rate-limit-long, invalid-address, stalled.
Nothing in the default-shadcn list is left (no radius, shadow, grey card, pill, Geist, centered heading, icon button, two-button
hero). The honest list is short, so it is not padded to five:

1. Lockup on an ink plate on paper screens (landing, share, 5 paper slides) and bare-looking on the ink slides. A boxed black
   badge on paper is the default "logo chip". Fixed, see the plate decision below. (Superseded by lane 30, `f771e0b`: no plate
   anywhere; the two official files, bare, swapped by the dark scope.)
2. Slide body unreachable past the fold. `slide-body` scrolls (overflow-y-auto) but had `pointer-events-none`, so touch and
   wheel never reached it: the totals source line, the graveyard footnote and the card tail were cut mid-line with no way to
   read them. Measured overflow at 375: mihao totals 193px, graveyard 77, card 121; 28K7 graveyard 459. Fixed: the body takes
   pointer events and a tap on bare body space still turns the slide (left 35% back, rest forward); links and buttons keep
   their own click. Wheel check by CDP: scrollTop 0 before, 193 after. Test added in `story-shell.test.tsx`.

## Round 2

Re-shot every screen above. Paper slides show the dark wordmark bare; graveyard and card showed it on a small paper plate
(round 2 state; since lane 30 they show the kit's dark-background file bare).
Landing, share, states unchanged otherwise. List empty.

## Left on purpose

- Desktop deck is a 520px column anchored left with two thirds of the viewport empty, headline type the same size as at 375:
  style.md Reference A ("elements cluster top-left, the bottom of the page is often empty on purpose").
- Long slides scroll and show a half line at the fold as the only cue: style.md bans gradients and shimmer, so no fade.
- Landing shows "No wallet found / Get Phantom": headless Chrome has no wallet extension (landing-loop.md).
- Hero figures on slides 3 to 7 stay in the sizes lane 16 set (style.md display 96px).

## Plate decision (history; superseded by lane 30, `f771e0b`)

Current state: no plate. `components/CoinGeckoMark.tsx` renders the two official files bare, the light-background file on paper
and the dark-background file (white wordmark) under the dark scope, swapped by CSS. The text below is how the plate got there.

style.md, Banned: "recoloring the CoinGecko logo (on an inverted slide, put the lockup on a small paper plate instead)".
Brand kit (`docs/research/coingecko-brand-kit.md`): "Change the color of the combination mark" is a don't; the logotype "can be
used in one of two colors: moonnight or white"; the kit ships a light-background file (`CG API/CGAPI-Lockup.svg`, `#0D1217`).
They do not disagree. Done: `public/brand/coingecko-api-lockup-light.svg`, copied unmodified (sha256 `73dc208d...3a531a2`,
same as the kit zip entry in the research doc), rendered by `components/CoinGeckoMark.tsx` with no filter or recolor. Bare on
paper; under `.dark` the wrapper is a `bg-paper` plate. Both footers (`landing/Attribution`, `slides/AttributionLink`) use it.
The white files stay for the ink share card (`lib/card`, read-only).

## Seen outside scope

- Share card for mihao says "rose 38x after you sold it on November 9, about $6.8K more"; the what-if slide for the same wallet
  says 12x, November 10, $9,672. Two different what-if picks (lib/card vs slide view model). Numbers are read-only here.
- `lib/content/attribution.ts` names only the white logo; the light file's path lives in `CoinGeckoMark.tsx`.
