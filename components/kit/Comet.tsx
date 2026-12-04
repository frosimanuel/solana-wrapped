import { useId } from "react";
import "./kit.css";
import { mulberry32, r2 } from "./prng";

export interface CometProps {
  /** Rendered width in px (or any CSS length). Height follows the 680:170 aspect. Default 680. */
  readonly width?: number | string;
  /** Varies the S curve of the tail. Same seed, same markup. */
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

/** The long tail: head r=48, a tail that tapers to a point over about 600 px with a gentle S curve. */
function buildTail(seed: number): { readonly center: string; readonly shape: string } {
  const rnd = mulberry32(seed);
  const amp = 26 + rnd() * 22;
  const ctrl: readonly [Pt, Pt, Pt, Pt] = [
    [HEAD_X, HEAD_Y],
    [HEAD_X + 190, HEAD_Y - amp],
    [HEAD_X + 400, HEAD_Y + amp],
    [VB_W - 20, HEAD_Y + 4],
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
    const half = HEAD_R * Math.pow(1 - i / STEPS, 1.15);
    const nx = -dy / len;
    const ny = dx / len;
    upper.push(`${r2(p[0] + nx * half)} ${r2(p[1] + ny * half)}`);
    lower.push(`${r2(p[0] - nx * half)} ${r2(p[1] - ny * half)}`);
  });
  const shape = `M${upper.join("L")}L${lower.reverse().join("L")}Z`;
  const [a, b, c, d] = ctrl;
  const center = `M${a[0]} ${a[1]}C${b[0]} ${b[1]} ${c[0]} ${c[1]} ${d[0]} ${d[1]}`;
  return { center, shape };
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
  const { center, shape } = buildTail(seed);
  const live = !settled;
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
        <path d={shape} fill="currentColor" mask={`url(#${maskId})`} />
        <circle cx={HEAD_X} cy={HEAD_Y} r={HEAD_R} fill="currentColor" />
      </svg>
    </span>
  );
}
