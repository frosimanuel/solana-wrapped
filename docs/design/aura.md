# Aura base (D-059, lane U2)

Dark warm base, cream ink, pastel accents, and a soft iridescent glow along the screen edges. The glow is a baked
WebP plate, not live CSS. This replaces the old grainy forms (textures doc removed).

## Palette (`lib/design/fields.ts`, mirrored in `app/globals.css`)
- Ink `#F3EAD7` (cream). Base `#0D0A0E`. On-accent `#0D0A0E`. Coral headline `#FF7A66`. Receipt ink `#14110A` on `PAPER`.
- No green anywhere (hue 65-170 with saturation above 25% is banned, lime included; the old lime `#D8FF3D` is banned by name).

| Set | field | accent | aura stops |
|---|---|---|---|
| night | `#0D0A0E` | `#C9B8FF` | `#7B4DFF` `#3C6BFF` `#FF6B8A` `#FFB86B` |
| ultraviolet | `#0C0A12` | `#B7B4FF` | `#8A5CFF` `#27D3D0` `#3C6BFF` `#FF6FB5` |
| sun | `#0E0A0C` | `#FFC8A0` | `#FFB224` `#FF5A4A` `#FF6FB5` `#7B4DFF` |
| coral | `#0F0A0B` | `#FF8F7A` | `#FF6B57` `#FF5FA8` `#FFB224` `#7B4DFF` |
| pink | `#0E0A0E` | `#FFB3DA` | `#FF6FB5` `#9B6BFF` `#FF6B57` `#2FD0D8` |
| sky | `#0B0B10` | `#A9DDFF` | `#2FD0D8` `#3D8BFF` `#9B6BFF` `#FF7A66` |

`mint` is an alias of sky, `lime` of sun.

## Plates (`public/aura/` (outside `public/art/`, whose manifest and 120 KB budget are for slide art))
`<set>-portrait.webp` 1080x2340 and `<set>-landscape.webp` 1920x1080 for the six sets, each about 18 KB, plus
`grain.webp` (256 px tile, RGBA, 67 KB). Current files are procedural placeholders from
`pnpm tsx scripts/art/make-aura-plates.ts`; art replaces them at the same paths. Size cap per plate: 220 KB.

### Calm zone
The center box must keep cream ink at 4.5:1 or better. Portrait box: middle 76% width by 62% height. Landscape box:
middle 60% width by 76% height. Worst measured ratio is about 16.4 on every plate (`aura-plates.test.ts` decodes the
real plates).

### Prompt briefs for the art pass
Same brief per set, swap the colors from the table. No brand, artist or service names.
1. Portrait 1080x2340, near-black warm background. Soft glowing bands of light bending along the four edges and around
   the corners, like concentric arcs seen through frosted glass. Colors: the set's four stops, blending into each other.
   Large empty dark center, nothing in the middle 76% by 62%. No text, no shapes, no grain.
2. Landscape 1920x1080, same idea. Empty center 60% by 76%.

## Motion (`components/stage/Aura.tsx`, `stage.css`)
- Breathe: scale 1.00 to 1.05, 9 s. Drift: 14 s. Only transform and opacity animate. No live blur, no hue-rotate.
- Grain: stepped at about 11 fps (`sw-boil`, 1000 ms, 11 steps), clipped by the Backdrop, under a screen blend.
- Pointer follow: up to 2.5% translate, rAF-throttled, eased back on leave. Off under reduced motion.
- Field change: 700 ms crossfade, old layer leaves while the new one enters. `preloadAura(field)` warms the next set;
  `Backdrop` takes `nextField` and StoryShell passes the next slide's field, so the next set's plates are preloaded.
- Flood between slides is now an aura bloom (plates scaled 1.35 to 1 with opacity).
- Reduced motion (OS or in-app toggle): a still plate, no grain motion, no follow. Hold to pause stops every loop
  because all motion is CSS animation.

## Type specimen
`/dev/aura` loads Unbounded from `public/fonts/Unbounded-Variable.ttf` (OFL text in `public/fonts/OFL-Unbounded.txt`)
for comparison with Bricolage. It is not wired into the app font or the card font. `public/fonts/README.md` is not
updated by this lane.

## Removed orphans
`public/textures/form-*.webp`, `grain-soft.webp`, `docs/design/textures.md` and `candlesFor` in `components/stage/flood.ts`
were deleted (K0b, zero references). `grain-fine.webp` stays: `.field::after` still uses it.

## Portrait ratio and edge strength (K0b)
The portrait plate is 9:19.5 (1080x2340) so `object-fit: cover` at 375x812 (ratio 0.46) keeps the side glow instead of
cropping it away. Calm zone portrait is the middle 76% by 62%. Four glow rings, blur 12, glow multiplier 0.85; the
contrast test still requires cream ink at 4.5 or more (worst 6.7 today). Contact sheet shot at 375x812 for all six sets.

## No teal, no rim (PL2)
- Measured before: share of pixels with hue 170 to 190 and saturation over 25% was 5.2% pink landscape, 5.5% pink portrait,
  6.0% sky landscape, 5.8% sky portrait, 3.2% ultraviolet (both); 0.00% on night, sun and coral. The cyan stops
  (`#2FD0D8`, `#27D3D0`) were the source. `make-aura-plates.ts` now turns any stop with hue 160 to 195 into a sky blue
  (hue 208) before drawing (`avoidTeal`); GLOWS in `lib/design/fields.ts` is not edited. After: 0.00% on all twelve.
  `aura-plates.test.ts` bans the band at 1% per plate.
- The glow now fades out well past the calm box edge (reach ends at e = 1.52) with a wider haze, so the middle no longer
  reads as a dark rounded box with a rim. Calm-zone worst ratio is 5.42 (night landscape), above the 4.5 gate.
- Stage rule: no straight or box edge that is not a component's own border. The card hero layer fades at its own edges
  (`.card-art-fade`), the footer band and the More cue fade in from transparent, and from 768 px the footer band has no fill.
