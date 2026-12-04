import { SLIDE_KEYS, SLIDE_ART, artAsset, artUrl, artVisible, type ArtId, type SlideKey } from "@/lib/art/manifest";
import "./art.css";

export interface ArtLayerProps {
  readonly id: ArtId;
  /** Eager load (slide 1's hero, the screen on show). Default lazy. */
  readonly priority?: boolean;
  readonly className?: string;
  /** Overlays and carried elements are placed by the caller (position, size, transform). */
  readonly style?: React.CSSProperties;
  /** Only `/dev/art` sets this (D-068): show the labeled placeholder for an id that is not generated yet. */
  readonly allowPlaceholder?: boolean;
}

/** 0..1 to a percent with at most one decimal (0.3 * 100 is 30.000000000000004). */
function pct(v: number): number {
  return Math.round(v * 1000) / 10;
}

function slideOf(id: ArtId): SlideKey | null {
  const stem = id.split(".")[0];
  return SLIDE_KEYS.find((k) => k === stem) ?? null;
}

/**
 * One manifest image on a screen. Decorative: `alt=""`, `aria-hidden`, not draggable. The hero fills the frame
 * (`object-fit: cover`, positioned by the slide's focal point); an overlay or carried element is sized and placed by
 * the caller through `style` or `className`. The art is never in the first-load JS: it is a plain image URL.
 */
export function ArtLayer({ id, priority = false, className, style, allowPlaceholder = false }: ArtLayerProps): React.JSX.Element | null {
  if (!artVisible(id, allowPlaceholder)) return null;
  const asset = artAsset(id);
  const isHero = asset.role === "hero";
  const slide = slideOf(id);
  const focal = isHero && slide ? SLIDE_ART[slide].focal : null;
  const merged: React.CSSProperties = {
    ...(focal ? { objectPosition: `${pct(focal.x)}% ${pct(focal.y)}%` } : {}),
    ...style,
  };
  const classes = ["art-layer", isHero ? "art-layer-hero" : "art-layer-piece", className].filter(Boolean).join(" ");
  return (
    // eslint-disable-next-line @next/next/no-img-element -- fixed local WebP, sized by the frame; next/image adds nothing
    <img
      src={artUrl(id)}
      alt=""
      aria-hidden="true"
      draggable={false}
      decoding="async"
      loading={priority ? "eager" : "lazy"}
      width={asset.width}
      height={asset.height}
      data-art={id}
      data-art-role={asset.role}
      className={classes}
      style={merged}
    />
  );
}
