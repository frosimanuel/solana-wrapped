import { useId } from "react";
import "./kit.css";
import { mulberry32, r2 } from "./prng";

export interface CometProps {
  /** Rendered width in px (or any CSS length). Height follows the 680:170 aspect. Default 680. */
  readonly width?: number | string;
  /** Varies the side and depth of the tail arc. Same seed, same markup. */
  readonly seed?: number;
  /** Fill color. Default `var(--accent)`. */
  readonly color?: string;
  /** Rotation in degrees, applied to a wrapper so the drift keeps its own transform. */
  readonly angle?: number;
  /** Render the final frame with no animation. */
  readonly settled?: boolean;
  readonly className?: string;
  readonly style?: React.CSSProperties;
}

const VB_W = 680;
const VB_H = 170;
const HEAD_R = 48;
const HEAD_X = 56;
const HEAD_Y = 85;
const STEPS = 28;

type Pt = readonly [number, number];

function bezier(p: readonly [Pt, Pt, Pt, Pt], t: number): Pt {
  const u = 1 - t;
  const a = u * u * u;
  const b = 3 * u * u * t;
  const c = 3 * u * t * t;
  const d = t * t * t;
  return [
    a * p[0][0] + b * p[1][0] + c * p[2][0] + d * p[3][0],
    a * p[0][1] + b * p[1][1] + c * p[2][1] + d * p[3][1],
  ];
}

const TAIL_HALF = 26;

/** A thin tapered ribbon along the centre line, offset sideways by `off`, from step i0 to i1, ending in a point. */
function ribbon(pts: readonly Pt[], i0: number, i1: number, off: number, w0: number): string {
  const upper: string[] = [];
  const lower: string[] = [];
  for (let i = i0; i <= i1; i += 1) {
    const p = pts[i] as Pt;
    const prev = pts[Math.max(0, i - 1)] as Pt;
    const next = pts[Math.min(STEPS, i + 1)] as Pt;
    const len = Math.hypot(next[0] - prev[0], next[1] - prev[1]) || 1;
    const nx = -(next[1] - prev[1]) / len;
    const ny = (next[0] - prev[0]) / len;
    const half = w0 * (1 - (i - i0) / (i1 - i0));
    const cx = p[0] + nx * off;
    const cy = p[1] + ny * off;
    upper.push(`${r2(cx + nx * half)} ${r2(cy + ny * half)}`);
    lower.push(`${r2(cx - nx * half)} ${r2(cy - ny * half)}`);
  }
  return `M${upper.join("L")}L${lower.reverse().join("L")}Z`;
}

interface Built {
  readonly center: string;
  readonly shape: string;
  readonly streaks: readonly string[];
  readonly debris: readonly (readonly [number, number, number])[];
}

/**
 * The long tail: a round head r=48 and a tail that leaves it at half-width 26 (a bit over half the head) and thins to a
 * single point about 600 px away, along one gentle arc. Two thin streaks and a few debris dots trail beside it.
 */
function buildTail(seed: number): Built {
  const rnd = mulberry32(seed);
  const sag = (rnd() < 0.5 ? -1 : 1) * (14 + rnd() * 14);
  const ctrl: readonly [Pt, Pt, Pt, Pt] = [
    [HEAD_X, HEAD_Y],
    [HEAD_X + 200, HEAD_Y + sag * 0.2],
    [HEAD_X + 420, HEAD_Y + sag * 0.8],
    [VB_W - 20, HEAD_Y + sag],
  ];
  const pts: Pt[] = [];
  for (let i = 0; i <= STEPS; i += 1) pts.push(bezier(ctrl, i / STEPS));
  const upper: string[] = [];
  const lower: string[] = [];
  pts.forEach((p, i) => {
    const prev = pts[Math.max(0, i - 1)] ?? p;
    const next = pts[Math.min(STEPS, i + 1)] ?? p;
    const dx = next[0] - prev[0];
    const dy = next[1] - prev[1];
    const len = Math.hypot(dx, dy) || 1;
    const half = TAIL_HALF * (1 - i / STEPS);
    const nx = -dy / len;
    const ny = dx / len;
    upper.push(`${r2(p[0] + nx * half)} ${r2(p[1] + ny * half)}`);
    lower.push(`${r2(p[0] - nx * half)} ${r2(p[1] - ny * half)}`);
  });
  const shape = `M${upper.join("L")}L${lower.reverse().join("L")}Z`;
  const [a, b, c, d] = ctrl;
  const center = `M${a[0]} ${a[1]}C${b[0]} ${b[1]} ${c[0]} ${c[1]} ${d[0]} ${d[1]}`;
  const streaks = [ribbon(pts, 3, 19, 40, 3.2), ribbon(pts, 5, 15, -42, 2.6)];
  const debris: [number, number, number][] = [];
  for (let k = 0; k < 4; k += 1) {
    const i = 6 + k * 5 + Math.floor(rnd() * 3);
    const p = pts[Math.min(i, STEPS - 3)] as Pt;
    const side = k % 2 === 0 ? 1 : -1;
    debris.push([r2(p[0]), r2(p[1] + side * (46 + rnd() * 14)), r2(3.5 - k * 0.6 + rnd())]);
  }
  return { center, shape, streaks, debris };
}

/**
 * The signature "long tail": a head with a tapering tail, drawn on with `pathLength=1` and
 * `stroke-dashoffset` (through a mask), then drifting 12 px over 8 s.
 * Section 8 uses: Intro (hero backdrop), Card (corner crossing, via TradingCardShell), Landing.
 * Decorative: aria-hidden. Does not clip itself, so it can bleed off the frame.
 */
export function Comet({
  width = VB_W,
  seed = 1,
  color = "var(--accent)",
  angle = 0,
  settled = false,
  className,
  style,
}: CometProps): React.JSX.Element {
  const maskId = `kit-comet-${useId().replace(/:/g, "")}`;
  const { center, shape, streaks, debris } = buildTail(seed);
  const live = !settled;
  const headClass = live ? "kit-comet-head kit-anim" : undefined;
  const svgClass = live ? "kit-shape kit-anim kit-drift" : "kit-shape";
  const maskClass = live ? "kit-comet-mask kit-anim kit-draw" : "kit-comet-mask";
  const wrapStyle: React.CSSProperties = { width, color, transform: angle === 0 ? undefined : `rotate(${angle}deg)`, ...style };
  return (
    <span aria-hidden="true" className={className} style={{ display: "block", ...wrapStyle }}>
      <svg className={svgClass} viewBox={`0 0 ${VB_W} ${VB_H}`} width="100%" focusable="false">
        <mask id={maskId} maskUnits="userSpaceOnUse" x="-100" y="-100" width={VB_W + 200} height={VB_H + 200}>
          <path
            className={maskClass}
            d={center}
            pathLength={1}
            fill="none"
            stroke="white"
            strokeWidth={160}
            strokeLinecap="butt"
          />
        </mask>
        <g mask={`url(#${maskId})`}>
          <path d={shape} fill="currentColor" data-comet="tail" />
          {streaks.map((d) => (
            <path key={d} d={d} fill="currentColor" data-comet="streak" />
          ))}
          {debris.map(([x, y, r]) => (
            <circle key={`${x}-${y}`} cx={x} cy={y} r={r} fill="currentColor" data-comet="debris" />
          ))}
        </g>
        <circle className={headClass} cx={HEAD_X} cy={HEAD_Y} r={HEAD_R} fill="currentColor" data-comet="head" />
      </svg>
    </span>
  );
}
