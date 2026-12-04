import "./kit.css";
import { KIT_ART, artUrl, artVisible } from "@/lib/art/manifest";
import { clampInt, mulberry32 } from "./prng";

export interface BurstProps {
  /** Star points, 12 to 16. The raster has a fixed look, so this is recorded as `data-points`. Default 14. */
  readonly points?: number;
  /** Rendered width in px (or any CSS length). Square. Default 280. */
  readonly size?: number | string;
  /** Seeds the start rotation. */
  readonly seed?: number;
  /** Kept for API stability; the raster carries its color. */
  readonly color?: string;
  readonly settled?: boolean;
  readonly className?: string;
  readonly style?: React.CSSProperties;
}

/** A star burst, now a raster rotating 0.5 deg per second (D-054). Decorative: aria-hidden. Does not clip itself. */
export function Burst({ points = 14, size = 280, seed = 1, settled = false, className, style }: BurstProps): React.JSX.Element | null {
  if (!artVisible(KIT_ART.burst)) return null; // D-066
  const n = clampInt(points, 12, 16);
  const start = Math.floor(mulberry32(seed)() * 360);
  return (
    // eslint-disable-next-line @next/next/no-img-element -- fixed local WebP
    <img
      src={artUrl(KIT_ART.burst)}
      alt=""
      aria-hidden="true"
      draggable={false}
      decoding="async"
      data-points={n}
      className={["kit-raster", settled ? "" : "kit-anim kit-burst", className].filter(Boolean).join(" ")}
      style={{ width: size, height: size, transform: `rotate(${start}deg)`, ["--kit-start" as string]: `${start}deg`, ...style }}
    />
  );
}
