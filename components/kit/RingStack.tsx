import "./kit.css";
import { clampInt, mulberry32, r2 } from "./prng";

export interface RingStackProps {
  /** 3 to 5 rings; clamped. Default 4. */
  readonly count?: number;
  /** Rendered width in px (or any CSS length). The shape is square. Default 320. */
  readonly size?: number | string;
  /** Seeds ring phases, gaps and which ring is the highlight. */
  readonly seed?: number;
  /** Ring color. Default `var(--accent)`. */
  readonly color?: string;
  /** Highlight color. Default `var(--ink)`. */
  readonly highlightColor?: string;
  readonly settled?: boolean;
  readonly className?: string;
  readonly style?: React.CSSProperties;
}

const CENTER = 100;
const STROKE = 10;
const STEP = 20;

/**
 * 3 to 5 concentric flat arcs with square caps; slow counter-rotating rings and one highlight that steps
 * around with `steps(12)` (wv2 R4). Section 8 uses: Totals, What if, Landing, Loading.
 * Decorative: aria-hidden. Center it off-screen to bleed.
 */
export function RingStack({
  count = 4,
  size = 320,
  seed = 1,
  color = "var(--accent)",
  highlightColor = "var(--ink)",
  settled = false,
  className,
  style,
}: RingStackProps): React.JSX.Element {
  const n = clampInt(count, 3, 5);
  const rnd = mulberry32(seed);
  const highlight = Math.floor(rnd() * n);
  const rings = Array.from({ length: n }, (_, i) => {
    const radius = 30 + i * STEP;
    const gap = 8 + Math.floor(rnd() * 18);
    const phase = Math.floor(rnd() * 360);
    const dur = 40 + Math.floor(rnd() * 50);
    const dir = i % 2 === 0 ? 1 : -1;
    return { i, radius, gap, phase, dur, dir };
  });
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      className={["kit-shape", className].filter(Boolean).join(" ")}
      viewBox="0 0 200 200"
      width={size}
      height={size}
      style={style}
    >
      {rings.map((r) => {
        const isHi = r.i === highlight;
        const cls = settled ? undefined : isHi ? "kit-anim kit-ring-step" : "kit-anim kit-ring";
        const ringStyle: React.CSSProperties = settled
          ? { transform: `rotate(${r.phase}deg)`, transformOrigin: `${CENTER}px ${CENTER}px` }
          : ({ "--kit-dur": `${r.dur}s`, animationDirection: r.dir === 1 ? "normal" : "reverse" } as React.CSSProperties);
        return (
          <circle
            key={r.i}
            className={cls}
            cx={CENTER}
            cy={CENTER}
            r={r.radius}
            pathLength={100}
            fill="none"
            stroke={isHi ? highlightColor : color}
            strokeWidth={STROKE}
            strokeLinecap="square"
            strokeDasharray={`${r2(100 - r.gap)} ${r.gap}`}
            style={ringStyle}
          />
        );
      })}
    </svg>
  );
}
