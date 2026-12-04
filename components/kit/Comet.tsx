import "./kit.css";
import { KIT_ART, artUrl, artVisible } from "@/lib/art/manifest";
import { mulberry32 } from "./prng";

export interface CometProps {
  /** Rendered width in px (or any CSS length). Height follows the raster's 4:1 aspect. Default 680. */
  readonly width?: number | string;
  /** Mirrors the tail vertically for some seeds and bends it a few degrees. Same seed, same markup. */
  readonly seed?: number;
  /** Kept for API stability. The raster carries its own color; this only sets `color` on the wrapper. */
  readonly color?: string;
  /** Rotation in degrees, applied to a wrapper so the drift keeps its own transform. */
  readonly angle?: number;
  /** Render the final frame with no animation. */
  readonly settled?: boolean;
  readonly className?: string;
  readonly style?: React.CSSProperties;
}

/**
 * The signature "long tail", now a raster (D-054): a generated comet image, head at the left. Lands with an opacity
 * and scale settle, then drifts 12 px over 8 s. Decorative: aria-hidden. Does not clip itself, so it can bleed.
 */
export function Comet({
  width = 680,
  seed = 1,
  color = "var(--accent)",
  angle = 0,
  settled = false,
  className,
  style,
}: CometProps): React.JSX.Element | null {
  if (!artVisible(KIT_ART.comet)) return null; // D-066
  const rnd = mulberry32(seed);
  const flip = rnd() < 0.5;
  const bend = Math.round((rnd() - 0.5) * 8 * 10) / 10; // -4 to 4 deg, so every seed reads a little different
  const wrapStyle: React.CSSProperties = { width, color, transform: angle === 0 ? undefined : `rotate(${angle}deg)`, ...style };
  const imgClass = settled ? "kit-raster" : "kit-raster kit-anim kit-comet-in kit-drift";
  return (
    <span aria-hidden="true" className={className} style={{ display: "block", ...wrapStyle }}>
      {/* eslint-disable-next-line @next/next/no-img-element -- fixed local WebP */}
      <img
        src={artUrl(KIT_ART.comet)}
        alt=""
        aria-hidden="true"
        draggable={false}
        decoding="async"
        className={imgClass}
        style={{ width: "100%", height: "auto", transform: `rotate(${bend}deg)${flip ? " scaleY(-1)" : ""}` }}
      />
    </span>
  );
}
