# Art pipeline (Wave C, lane A1)

All art is raster WebP (D-054). No SVG for decoration; the CoinGecko logo files in `public/brand/` are the only SVG.
Text is live HTML over the art. Generated images contain no text, letters, numbers or logos.

## How it fits together

- `lib/art/manifest.ts` keys every image by **slide key and role**, not by an option's file names:
  `<slide>.hero` (one per screen, at most 120 KB), `<slide>.overlay-N` (at most two, 40 KB each),
  `<slide>.carried` (the element a transition hands to the next screen, 40 KB), `kit.<shape>` (what the kit draws).
  It also holds each slide's provisional field, focal point and the `next` map used for preload.
- `components/art/ArtLayer` renders one id as a decorative `<img>` (`alt=""`, `aria-hidden`). The hero fills the frame;
  overlays and carried elements are placed by the screen through `style` or `className`.
- `components/art/ArtPreloader` (mounted once by `StoryShell`) decodes the next screen's ids from the reveal beat on;
  none for the last screen. A deck with skips passes its real next keys.
- `components/kit/*` keep their props and render raster images: Comet, RingStack, Burst, Scribble, Tombstone (an
  `<img>`), DotGrid (a tiled background). `color`, `count`, `points` and `strokeWidth` are accepted for stability; the
  raster carries its own look (`count` and `points` are recorded as `data-count` and `data-points`).
- Budget (`tests/lib/art/art-budget.test.ts`): hero at most 120 KB, other images at most 40 KB, long side at most
  1080 px, whole set at most 1.2 MB, WebP only, every manifest file exists and every file is referenced.
- Procedural textures from B9 (`public/textures/*.webp`, `GLOWS` in `lib/design/fields.ts`) are separate: they are the
  backdrop, not manifest art.

## Import of a picked option (post-pick, wave-c.md 5.1)

1. Write a mapping file, one line per asset: `<art id> <path inside the option dir>`.
2. `scripts/art/import-option.sh <option-dir> <mapping-file>` (dry run), then add `--apply`. It re-encodes to
   `public/art/<screen>/<name>.webp`, refuses SVG, and prints the ids to add to `GENERATED_IDS`.
3. Update width and height in the manifest if the real files differ, add a row below per asset (prompt verbatim, tool,
   date, source file, bytes, critique verdict), and set its status to `generated`.
4. Regenerations are logged as extra rows, never overwritten. If Codex login is still failing, assets stay
   placeholders and the gap is reported.

Not run yet: no option has been picked (cube's art pick, WAITING-ON-CUBE), so the script has never run with `--apply`.

## Assets

Placeholders come from `scripts/art/make-placeholders.sh` (ImageMagick, deterministic, each image says PLACEHOLDER).
Prompt: none. Tool: ImageMagick procedural. Date: 2026-12-04. Verdict: not art; replaced at import.

| File | Status | Bytes |
|---|---|---|
| `art/busiest/ph-hero.webp` | placeholder | 2422 |
| `art/card/ph-carried.webp` | placeholder | 3448 |
| `art/card/ph-hero.webp` | placeholder | 4374 |
| `art/card/ph-overlay-1.webp` | placeholder | 3664 |
| `art/day1/ph-hero.webp` | placeholder | 2364 |
| `art/doa/ph-hero.webp` | placeholder | 2336 |
| `art/fees/ph-hero.webp` | placeholder | 3826 |
| `art/graveyard/ph-hero.webp` | placeholder | 2544 |
| `art/graveyard/ph-overlay-1.webp` | placeholder | 4564 |
| `art/held/ph-hero.webp` | placeholder | 3788 |
| `art/nfts/ph-hero.webp` | placeholder | 3788 |
| `art/intro/ph-carried.webp` | placeholder | 3526 |
| `art/intro/ph-hero.webp` | placeholder | 3294 |
| `art/kit/ph-burst.webp` | placeholder | 3468 |
| `art/kit/ph-comet.webp` | placeholder | 1420 |
| `art/kit/ph-dots.webp` | placeholder | 156 |
| `art/kit/ph-ring.webp` | placeholder | 5074 |
| `art/kit/ph-scribble-loop.webp` | placeholder | 760 |
| `art/kit/ph-scribble-underline.webp` | placeholder | 472 |
| `art/kit/ph-tomb.webp` | placeholder | 3246 |
| `art/longhold/ph-hero.webp` | placeholder | 4702 |
| `art/narr/ph-hero.webp` | placeholder | 3660 |
| `art/percentile/ph-hero.webp` | placeholder | 4104 |
| `art/persona/ph-hero.webp` | placeholder | 3508 |
| `art/quiz/ph-hero.webp` | placeholder | 3646 |
| `art/rhythm/ph-carried.webp` | placeholder | 3726 |
| `art/rhythm/ph-hero.webp` | placeholder | 3818 |
| `art/solmoments/ph-hero.webp` | placeholder | 2570 |
| `art/solyear/ph-hero.webp` | placeholder | 4652 |
| `art/survivors/ph-hero.webp` | placeholder | 2498 |
| `art/ticker/ph-carried.webp` | placeholder | 3670 |
| `art/ticker/ph-hero.webp` | placeholder | 3370 |
| `art/top5/ph-hero.webp` | placeholder | 3846 |
| `art/totals/ph-hero.webp` | placeholder | 4516 |
| `art/totals/ph-overlay-1.webp` | placeholder | 3928 |
| `art/trades/ph-hero.webp` | placeholder | 3968 |
| `art/trades/ph-overlay-1.webp` | placeholder | 3994 |
| `art/utility/ph-hero.webp` | placeholder | 2692 |
| `art/what-if/ph-hero.webp` | placeholder | 4596 |
| `art/what-if/ph-overlay-1.webp` | placeholder | 3904 |
| `art/when/ph-hero.webp` | placeholder | 2384 |
