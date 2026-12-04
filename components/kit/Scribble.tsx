import "./kit.css";
import { mulberry32, r2 } from "./prng";

export interface ScribbleProps {
  /** Rendered width in px (or any CSS length). Default "100%". */
  readonly width?: number | string;
  readonly height?: number | string;
  /** Seeds the three jittered variants. Same seed, same markup. */
  readonly seed?: number;
  /** "underline" (a loose line) or "loop" (an outline around a box). Default "underline". */
  readonly kind?: "underline" | "loop";
  /** Stroke color. Default `currentColor`. */
  readonly color?: string;
  readonly strokeWidth?: number;
  /** One path, no draw-on, no boil. Reduced motion does the same through CSS. */
  readonly settled?: boolean;
  readonly className?: string;
  readonly style?: React.CSSProperties;
}

const VB_W = 300;
const VB_H = 40;

const BASE_UNDERLINE: readonly (readonly [number, number])[] = [
  [6, 24], [60, 16], [120, 25], [180, 15], [240, 24], [294, 14],
];
const BASE_LOOP: readonly (readonly [number, number])[] = [
  [20, 8], [150, 5], [286, 9], [292, 30], [150, 35], [12, 31], [14, 12], [90, 7],
];

function jitterPath(base: readonly (readonly [number, number])[], rnd: () => number, amount: number): string {
  return base
    .map(([x, y], i) => {
      const jx = x + (rnd() - 0.5) * amount;
      const jy = y + (rnd() - 0.5) * amount;
      return `${i === 0 ? "M" : "L"}${r2(jx)} ${r2(jy)}`;
    })
    .join("");
}

/**
 * Hand-drawn underline or outline: three seeded jittered paths, one visible per 150 ms (`steps`, a 6.5 fps boil,
 * wv2 R5), drawn on once with `pathLength=1`. Settled and reduced motion show the first path only.
 * Section 8 uses: the underline on a key figure (Totals, Percentile) and the Card outline.
 * Decorative: aria-hidden.
 */
export function Scribble({
  width = "100%",
  height = VB_H,
  seed = 1,
  kind = "underline",
  color = "currentColor",
  strokeWidth = 5,
  settled = false,
  className,
  style,
}: ScribbleProps): React.JSX.Element {
  const rnd = mulberry32(seed);
  const base = kind === "loop" ? BASE_LOOP : BASE_UNDERLINE;
  const count = settled ? 1 : 3;
  const paths = Array.from({ length: count }, () => jitterPath(base, rnd, 8));
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      className={["kit-shape kit-scribble", className].filter(Boolean).join(" ")}
      viewBox={`0 0 ${VB_W} ${VB_H}`}
      width={width}
      height={height}
      preserveAspectRatio="none"
      style={{ color, ...style }}
    >
      {paths.map((d, i) => (
        <path
          key={i}
          d={d}
          pathLength={1}
          strokeWidth={strokeWidth}
          vectorEffect="non-scaling-stroke"
          className={settled ? undefined : "kit-anim kit-scribble-draw"}
        />
      ))}
    </svg>
  );
}
