#!/usr/bin/env bash
# Contact strip of a clip for review: scripts/motion/frame-strip.sh <clip> <out.png> [frames=8]
set -euo pipefail
clip="$1"; out="$2"; n="${3:-8}"
dur=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$clip")
ffmpeg -y -v error -i "$clip" -vf "fps=${n}/${dur},scale=240:-1,tile=${n}x1" -frames:v 1 "$out"
