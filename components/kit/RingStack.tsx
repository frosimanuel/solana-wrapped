import "./kit.css";
import { KIT_ART, artUrl, artVisible } from "@/lib/art/manifest";
import { clampInt, mulberry32 } from "./prng";

export interface RingStackProps {
  /** 3 to 5 rings; clamped. The raster has a fixed look, so this is recorded as `data-count` for the art import. */
  readonly count?: number;
  /** Rendered width in px (or any CSS length). The shape is square. Default 320. */
  readonly size?: number | string;
  /** Seeds the start rotation. */
  readonly seed?: number;
  /** Kept for API stability; the raster carries its color. */
  readonly color?: string;
  /** Kept for API stability; the raster carries its color. */
  readonly highlightColor?: string;
  readonly settled?: boolean;
  readonly className?: string;
  readonly style?: React.CSSProperties;
}

/** Concentric rings, now a raster that turns slowly (D-054). Decorative: aria-hidden. Center it off-screen to bleed. */
export function RingStack({
  count = 4,
  size = 320,
  seed = 1,
  settled = false,
  className,
  style,
}: RingStackProps): React.JSX.Element | null {
  if (!artVisible(KIT_ART.ring)) return null; // D-066
  const n = clampInt(count, 3, 5);
  const start = Math.floor(mulberry32(seed)() * 360);
  return (
    // eslint-disable-next-line @next/next/no-img-element -- fixed local WebP
    <img
      src={artUrl(KIT_ART.ring)}
      alt=""
      aria-hidden="true"
      draggable={false}
      decoding="async"
      data-count={n}
      // Settled keeps the spin, paused where it is: removing it jumped the rings back 10 to 15 degrees at the auto settle.
      className={["kit-raster kit-ring-spin", settled ? "kit-ring-hold" : "kit-anim", className].filter(Boolean).join(" ")}
      style={{ width: size, height: size, transform: settled ? `rotate(${start}deg)` : undefined, ["--kit-start" as string]: `${start}deg`, ...style }}
    />
  );
}
