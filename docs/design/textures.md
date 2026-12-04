# Backdrop textures (D-051, lane B9)

Provenance record for `public/textures/*`. All files are grayscale, WebP, and together 76 KB (caps: 80 KB each, 300 KB
total). The forms are alpha masks (white RGB, alpha = the shape); the Backdrop colors them with `--glow-a` and
`--glow-b`, so one asset serves every field and the palette stays exact.

## How they were made, and what differs from the plan

D-051 asked for gpt-image through the Codex CLI. **That did not happen.** On 2026-12-04, `codex exec` (0.165.0,
`image_generation` on) failed twice with different prompts (2 of the 16 allowed generations attempted, 0 images):
`Failed to refresh token: Your access token could not be refreshed. Please log out and sign in again.`, then
`HTTP 401 ... Could not parse your authentication token` and `workspace routing discovery unauthorized (401)`.
`codex login status` still says "Logged in using ChatGPT", so the stored session is stale and needs a fresh
`codex login` by cube. Per the lane rules generation stopped after two tries.

The shipped files are therefore **procedural**: ImageMagick only, same grayscale-mask pipeline, no model involved. When
cube re-logs in, the gpt-image prompts below can replace the four forms with no code change (same file names, same
alpha-mask contract). Prompts to use (no brand, artist or text): 
- blob: "a square grayscale image: one big soft rounded organic blob in white on a pure black background, the solid
  center falling off into heavy stippled dithered grain at the edges, risograph or airbrush stipple, generous black
  margin, no text, no logos"
- comet: same, "an elongated sweeping comet-like form with a round head and a long tapering tail"
- ring: same, "a soft ring or halo"
- lobes: same, "two overlapping soft lobes"

## Files

| File | Size | Use |
|---|---|---|
| `form-blob.webp` | 6,774 B | 768 px alpha mask, one big rounded blob |
| `form-comet.webp` | 5,062 B | 768 px alpha mask, sweeping comet (the long-tail motif) |
| `form-ring.webp` | 11,000 B | 768 px alpha mask, ring / halo |
| `form-lobes.webp` | 5,822 B | 768 px alpha mask, two overlapping lobes |
| `grain-fine.webp` | 21,594 B | 256 px tileable film grain, mean gray 0.499. Static `.field::after` (landing, loading, share page) |
| `grain-soft.webp` | 26,092 B | 384 px tileable soft grain, mean gray 0.468. The Backdrop's boiling `.sw-grain` |

## Commands

Forms (768 px; draw white shapes, blur for the airbrush falloff, levels so the center is solid, then stipple by
thresholding against 2 px random noise so the edge breaks into grain):

```sh
N=768
# per form: BLUR and LV differ (blob 70/60, comet 38/62, ring 56/60, lobes 62/60); $DRAW is the shape
magick -size ${N}x${N} xc:black -fill white $DRAW -blur 0x$BLUR -level 4%,$LV% base.png
magick -size 384x384 xc: +noise Random -colorspace gray -filter point -resize 200% noise.png
magick base.png noise.png -fx "u>v?1:0" -colorspace gray -depth 8 stip.png
magick stip.png -alpha copy -channel RGB -evaluate set 100% +channel -define webp:alpha-quality=100 out.png
cwebp -quiet -q 60 -alpha_q 100 -m 6 out.png -o form-<name>.webp
```

Shapes: blob `-draw "ellipse 384,384 230,200 0,360" -draw "circle 300,300 300,180"`; comet
`-draw "circle 250,520 250,400" -draw "polygon 250,400 720,230 720,300 250,640" -draw "polygon 250,420 500,330 520,380 250,610"`;
ring `-fill none -stroke white -strokewidth 80 -draw "circle 384,384 384,160"`; lobes
`-draw "circle 280,430 280,290" -draw "circle 480,320 480,210" -draw "circle 400,400 400,320"`.

Grain (white noise wraps by construction; the blur uses `-virtual-pixel tile` so the edges wrap too):

```sh
magick -size 256x256 xc:gray50 -attenuate 1.1 +noise Gaussian -colorspace gray -virtual-pixel tile -blur 0x0.6 \
  -auto-level -level 8%,92% -depth 8 grain-fine.png && cwebp -quiet -q 70 -m 6 grain-fine.png -o grain-fine.webp
magick -size 192x192 xc:gray50 -attenuate 1.3 +noise Gaussian -colorspace gray -filter triangle -resize 200% \
  -virtual-pixel tile -blur 0x0.9 -auto-level -level 6%,94% -depth 8 grain-soft.png \
  && cwebp -quiet -q 70 -m 6 grain-soft.png -o grain-soft.webp
```

Seams were checked by tiling 3x3 and cropping across the join with a contrast stretch: no visible line.
