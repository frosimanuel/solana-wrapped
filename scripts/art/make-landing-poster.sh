#!/usr/bin/env bash
# Bakes the landing's persona poster (R4-11) from one Codex image: the open capsule with the coin, on a ground that
# is keyed to transparency so the poster floats on the landing's aura instead of sitting on a black square.
#
#   scripts/art/make-landing-poster.sh <codex-png>
#
# <codex-png> came from one `codex exec` image call (2026-12-10, ninth lead), with public/card-art/persona/got-away.webp
# attached as the reference and this prompt: STYLE from scripts/art/frames/plans.ts for the capsule-and-coin object,
# "filling about 80 percent of the frame width", portrait 2:3, and a transparent background. Codex returned a
# 1024x1536 frame on near-black with a soft glow (no real alpha), so the key is done here:
#   alpha = the brightest channel, colour = rgb / alpha (un-premultiplied). Composited over any background this equals
#   a screen blend of the original frame, so the glow stays and the black disappears.
# The near-black is crushed to true black first (same curve family as make-card-art.sh) so no faint box survives.
# Output: public/card-art/persona/landing-poster.webp, 240x360 (3x the 80x120 the landing shows), with alpha.
set -euo pipefail

SRC="${1:?usage: make-landing-poster.sh <codex-png>}"
OUT="public/card-art/persona/landing-poster.webp"
M='max(max(r(X,Y),g(X,Y)),b(X,Y))'

ffmpeg -v error -y -i "$SRC" -vf \
  "format=rgb24,lutrgb=r='clipval*1.06-14':g='clipval*1.06-14':b='clipval*1.06-14',format=gbrap,\
geq=r='if(gt($M,0),255*r(X,Y)/$M,0)':g='if(gt($M,0),255*g(X,Y)/$M,0)':b='if(gt($M,0),255*b(X,Y)/$M,0)':a='$M',\
scale=240:360:flags=lanczos,format=yuva420p" \
  -c:v libwebp -quality 82 -compression_level 6 "$OUT"

echo "$OUT: $(stat -c %s "$OUT") bytes"
