#!/usr/bin/env bash
# Import a picked art option onto the manifest ids (Wave C, A1 post-pick; wave-c.md 5.1 steps 2 and 3).
# STUB: dry run by default. Nothing is written without --apply, and it has not been run against any option yet.
#
# Usage: scripts/art/import-option.sh <option-dir> <mapping-file> [--apply]
#   <option-dir>    e.g. $S/options/o2 (read only)
#   <mapping-file>  one line per asset: `<art id> <path relative to option-dir>`; `#` starts a comment, e.g.
#                     intro.hero        assets/hook.webp
#                     intro.carried     assets/ov-comet.webp
#                     kit.comet         assets/ph-comet.webp
# Rules: re-encode to WebP (heroes quality 80, long side at most 1080, at most 120 KB; everything else at most 40 KB),
# write public/art/<dir>/<name>.webp (no `ph-`), never copy SVG or PNG. Then add the printed ids to GENERATED_IDS
# in lib/art/manifest.ts (between the art:generated markers) and add a row per asset to docs/design/art.md.
set -euo pipefail
cd "$(dirname "$0")/../.."
OPT="${1:?option dir}"; MAP="${2:?mapping file}"; APPLY="${3:-}"
command -v magick >/dev/null || { echo "ImageMagick (magick) is required" >&2; exit 1; }

shape_dir() { # id -> dir
  local id="$1"
  case "$id" in kit.*) echo kit ;; *) echo "${id%%.*}" ;; esac
}
shape_name() { # id -> file stem
  local id="$1" rest="${1#*.}"
  case "$id" in
    kit.scribbleUnderline) echo scribble-underline ;;
    kit.scribbleLoop) echo scribble-loop ;;
    *) echo "$rest" ;;
  esac
}

ids=()
while read -r id src _; do
  case "$id" in ''|\#*) continue ;; esac
  case "$src" in *.svg|*.SVG) echo "refusing SVG: $src" >&2; exit 1 ;; esac
  [ -f "$OPT/$src" ] || { echo "missing source: $OPT/$src" >&2; exit 1; }
  dir="$(shape_dir "$id")"; name="$(shape_name "$id")"; out="public/art/$dir/$name.webp"
  case "$id" in *.hero) q=80; max=122880; long=1080 ;; *) q=75; max=40960; long=1080 ;; esac
  echo "$id <- $OPT/$src -> $out (q$q, long side <= $long, <= $max B)"
  if [ "$APPLY" = "--apply" ]; then
    mkdir -p "public/art/$dir"
    magick "$OPT/$src" -resize "${long}x${long}>" -quality "$q" -define webp:method=6 "$out"
    size=$(stat -f%z "$out" 2>/dev/null || stat -c%s "$out")
    while [ "$size" -gt "$max" ] && [ "$q" -gt 30 ]; do
      q=$((q - 8)); magick "$OPT/$src" -resize "${long}x${long}>" -quality "$q" -define webp:method=6 "$out"
      size=$(stat -f%z "$out" 2>/dev/null || stat -c%s "$out")
    done
    [ "$size" -le "$max" ] || { echo "$id still $size B at q$q: regenerate smaller" >&2; exit 1; }
  fi
  ids+=("$id")
done < "$MAP"

echo "--- add to GENERATED_IDS in lib/art/manifest.ts, then update width/height if they differ, then docs/design/art.md:"
printf '  "%s",\n' "${ids[@]}"
[ "$APPLY" = "--apply" ] || echo "(dry run: pass --apply to write files)"
