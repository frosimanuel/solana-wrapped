#!/usr/bin/env bash
# Bakes the share card's persona art (R1-01) from the persona motion stills: one settled frame per archetype.
#
#   scripts/art/make-card-art.sh <stills-dir>
#
# <stills-dir> holds persona-<id>/frame-08.png (the settled frame of the persona clip, ~941x1672, the chrome object on
# near-black). Outputs, in public/card-art/persona/:
#   <id>.webp        the object alone (410x656) for the card face on screen; the face blends and masks it.
#   <id>-poster.jpg  1080x1350, the night aura plate with the object screen-blended on top: the share poster's background.
#   <id>-og.jpg      1200x630, the landscape plate with the object on the right: the link preview's background.
# The aura plate is the deck's own (public/aura/night-*.webp), dimmed so cream text stays readable, plus a light grain.
# Satori embeds the JPEGs as data URIs (lib/card/persona-art.ts caps each file); nothing is drawn by code (D-055, D-068).
set -euo pipefail

SRC="${1:?usage: make-card-art.sh <stills-dir>}"
OUT="public/card-art/persona"
IDS=(got-away sniper escape-artist gravedigger grinder token-tourist quiet-one)
# The object's box inside a frame normalized to 941x1672 (measured: every object sits in x 100..824, y 201..1403).
# The frame's near-black ground is crushed to true black first, so the screen blend leaves no box on the plate.
CROP="crop=820:1312:60:150,format=rgb24,lutrgb=r='clipval*1.04-9':g='clipval*1.04-9':b='clipval*1.04-9'"

mkdir -p "$OUT"
for id in "${IDS[@]}"; do
  frame="$SRC/persona-$id/frame-08.png"
  [ -f "$frame" ] || { echo "missing $frame" >&2; exit 1; }

  ffmpeg -v error -y -i "$frame" \
    -vf "scale=941:1672,$CROP,scale=410:656" \
    -c:v libwebp -quality 78 -compression_level 6 "$OUT/$id.webp"

  ffmpeg -v error -y -i public/aura/night-portrait.webp -i "$frame" -filter_complex \
    "[0]scale=1210:1512,crop=1080:1350,colorchannelmixer=rr=0.72:gg=0.72:bb=0.72,format=gbrp[bg];\
[1]scale=941:1672,$CROP,scale=-2:600,pad=1080:1350:(1080-iw)/2:28:black,format=gbrp[obj];\
[bg][obj]blend=all_mode=screen,noise=alls=4:allf=u,format=yuv420p" \
    -q:v 5 "$OUT/$id-poster.jpg"

  ffmpeg -v error -y -i public/aura/night-landscape.webp -i "$frame" -filter_complex \
    "[0]scale=1320:743,crop=1200:630,colorchannelmixer=rr=0.72:gg=0.72:bb=0.72,format=gbrp[bg];\
[1]scale=941:1672,$CROP,scale=-2:560,pad=1200:630:1200-iw-70:35:black,format=gbrp[obj];\
[bg][obj]blend=all_mode=screen,noise=alls=4:allf=u,format=yuv420p" \
    -q:v 5 "$OUT/$id-og.jpg"

  echo "$id: $(stat -c %s "$OUT/$id.webp") $(stat -c %s "$OUT/$id-poster.jpg") $(stat -c %s "$OUT/$id-og.jpg")"
done
