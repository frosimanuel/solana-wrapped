import "./kit.css";
import { clampInt, mulberry32, r2 } from "./prng";

export interface BurstProps {
  /** Star points, 12 to 16 (the polygon has twice as many vertices). Default 14. */
  readonly points?: number;
  /** Rendered width in px (or any CSS length). Square. Default 280. */
  readonly size?: number | string;
  /** Seeds the start rotation and a small tip jitter. */
  readonly seed?: number;
  /** Fill color. Default `var(--accent)`. */
  readonly color?: string;
  readonly settled?: boolean;
  readonly className?: string;
  readonly style?: React.CSSProperties;
}

const R_OUT = 98;
const INNER = 0.62;

/**
 * A 12 to 16 point star polygon in one flat color, rotating 0.5 deg per second.
 * Section 8 uses: behind a hero on settle (Totals, Percentile, Card).
 * Decorative: aria-hidden. Does not clip itself.
 */
export function Burst({
  points = 14,
  size = 280,
  seed = 1,
  color = "var(--accent)",
  settled = false,
  className,
  style,
}: BurstProps): React.JSX.Element {
  const n = clampInt(points, 12, 16);
  const rnd = mulberry32(seed);
  const start = Math.floor(rnd() * 360);
  const verts: string[] = [];
  for (let i = 0; i < n * 2; i += 1) {
    const isTip = i % 2 === 0;
    const radius = isTip ? R_OUT * (0.94 + rnd() * 0.06) : R_OUT * INNER;
    const a = (Math.PI * i) / n;
    verts.push(`${r2(100 + radius * Math.sin(a))},${r2(100 - radius * Math.cos(a))}`);
  }
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      className={["kit-shape", className].filter(Boolean).join(" ")}
      viewBox="0 0 200 200"
      width={size}
      height={size}
      style={{ transform: `rotate(${start}deg)`, ...style }}
    >
      <polygon className={settled ? undefined : "kit-anim kit-burst"} points={verts.join(" ")} fill={color} />
    </svg>
  );
}
