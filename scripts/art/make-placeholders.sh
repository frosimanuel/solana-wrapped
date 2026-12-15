#!/usr/bin/env bash
# Procedural, labeled placeholders for the art pipeline (Wave C, lane A1). ImageMagick only, no SVG, no network.
# Output: public/art/<screen>/ph-hero.webp, ph-overlay-N.webp, ph-carried.webp and public/art/kit/ph-*.webp.
# Every image says PLACEHOLDER so nobody mistakes it for generated art. Deterministic (fixed seeds).
# Usage: scripts/art/make-placeholders.sh
set -euo pipefail
cd "$(dirname "$0")/../.."
OUT=public/art
FONT=Helvetica-Bold

# slide key | field base | glow a | glow b | overlays | carried(0/1)
# Field and glow hexes mirror lib/design/fields.ts (FIELDS, GLOWS). Overlays and carried must match lib/art/manifest.ts.
SLIDES="
intro|#2B1BD6|#6A4DFF|#1B0FA0|0|1
quiz|#FF8FC7|#FFC0E0|#F26BB0|0|0
totals|#FFD400|#FFEC8A|#F5A300|1|0
day1|#0E0B14|#3A2672|#241552|0|0
busiest|#0E0B14|#3A2672|#241552|0|0
rhythm|#FF8FC7|#FFC0E0|#F26BB0|0|1
top5|#FF5A3C|#FF8E64|#E8452B|0|0
held|#FF5A3C|#FF8E64|#E8452B|0|0
ticker|#2B1BD6|#6A4DFF|#1B0FA0|0|1
fees|#FF5A3C|#FF8E64|#E8452B|0|0
narr|#FF8FC7|#FFC0E0|#F26BB0|0|0
solyear|#FFD400|#FFEC8A|#F5A300|0|0
when|#0E0B14|#3A2672|#241552|0|0
solmoments|#0E0B14|#3A2672|#241552|0|0
trades|#FF5A3C|#FF8E64|#E8452B|1|0
longhold|#FFD400|#FFEC8A|#F5A300|0|0
graveyard|#0E0B14|#3A2672|#241552|1|0
doa|#0E0B14|#3A2672|#241552|0|0
survivors|#0E0B14|#3A2672|#241552|0|0
what-if|#FFD400|#FFEC8A|#F5A300|1|0
percentile|#FF8FC7|#FFC0E0|#F26BB0|0|0
persona|#2B1BD6|#6A4DFF|#1B0FA0|0|0
card|#FFD400|#FFEC8A|#F5A300|1|1
utility|#0E0B14|#3A2672|#241552|0|0
"

hero() { # key base a b
  local dir="$OUT/$1"; mkdir -p "$dir"
  magick -size 249x540 radial-gradient:"$3-$4" -resize 498x1080! -blur 0x6 \
    -fill "#00000066" -font "$FONT" -pointsize 44 -gravity center -annotate +0+0 "PLACEHOLDER\nhero\n$1" \
    -quality 55 -define webp:method=6 "$dir/ph-hero.webp"
}
overlay() { # key n
  local dir="$OUT/$1"; mkdir -p "$dir"
  magick -size 320x320 xc:none -fill "#FFFFFFCC" -draw "roundrectangle 8,8 312,312 40,40" \
    -fill "#000000AA" -font "$FONT" -pointsize 28 -gravity center -annotate +0+0 "PLACEHOLDER\noverlay $2\n$1" \
    -quality 70 -define webp:method=6 -define webp:alpha-quality=60 "$dir/ph-overlay-$2.webp"
}
carried() { # key
  local dir="$OUT/$1"; mkdir -p "$dir"
  magick -size 240x240 xc:none -fill "#FFFFFFDD" -draw "circle 120,120 120,20" \
    -fill "#000000AA" -font "$FONT" -pointsize 24 -gravity center -annotate +0+0 "PLACEHOLDER\ncarried\n$1" \
    -quality 70 -define webp:method=6 -define webp:alpha-quality=60 "$dir/ph-carried.webp"
}

while IFS='|' read -r key base a b ov car; do
  [ -z "$key" ] && continue
  hero "$key" "$base" "$a" "$b"
  n=1; while [ "$n" -le "$ov" ]; do overlay "$key" "$n"; n=$((n + 1)); done
  [ "$car" = "1" ] && carried "$key"
done <<< "$SLIDES"

# Kit rasters: neutral light shapes on alpha so they read on any field. Real art replaces them in the import.
K="$OUT/kit"; mkdir -p "$K"
WEBP="-quality 70 -define webp:method=6 -define webp:alpha-quality=60"
# comet: head at the left, tail tapering to the right (680x170 aspect, rendered at 340x85)
magick -size 340x85 xc:none -fill "#FFFFFFE6" -draw "circle 28,42 28,18" \
  -draw "polygon 28,16 328,40 28,68" -fill "#000000AA" -font "$FONT" -pointsize 11 -gravity center -annotate +20+0 "PLACEHOLDER comet" \
  $WEBP "$K/ph-comet.webp"
magick -size 320x320 xc:none -fill none -stroke "#FFFFFFE6" -strokewidth 14 \
  -draw "circle 160,160 160,40" -draw "circle 160,160 160,80" -draw "circle 160,160 160,120" \
  -stroke none -fill "#000000AA" -font "$FONT" -pointsize 18 -gravity center -annotate +0+0 "PLACEHOLDER ring" $WEBP "$K/ph-ring.webp"
magick -size 280x280 xc:none -fill "#FFFFFFE6" \
  -draw "polygon 140,6 164,70 228,36 202,100 270,112 206,152 246,214 176,196 160,270 130,204 66,246 82,176 8,160 70,130 30,64 98,86" \
  -fill "#000000AA" -font "$FONT" -pointsize 18 -gravity center -annotate +0+0 "PLACEHOLDER burst" $WEBP "$K/ph-burst.webp"
magick -size 32x32 xc:none -fill "#FFFFFFE6" -draw "circle 8,8 8,5" -draw "circle 24,24 24,21" $WEBP "$K/ph-dots.webp"
magick -size 300x40 xc:none -fill none -stroke "#FFFFFFE6" -strokewidth 5 \
  -draw "path 'M6,24 C60,12 120,28 180,15 C230,6 270,22 294,14'" $WEBP "$K/ph-scribble-underline.webp"
magick -size 300x40 xc:none -fill none -stroke "#FFFFFFE6" -strokewidth 5 \
  -draw "path 'M20,8 C150,2 286,6 292,30 C292,38 150,36 12,31 C6,20 10,12 90,7'" $WEBP "$K/ph-scribble-loop.webp"
magick -size 300x380 xc:none -fill "#FFFFFFE6" -draw "roundrectangle 0,0 300,380 150,150" \
  -fill "#000000AA" -font "$FONT" -pointsize 20 -gravity north -annotate +0+30 "PLACEHOLDER tomb" $WEBP "$K/ph-tomb.webp"
echo "placeholders written under $OUT"
