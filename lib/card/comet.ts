import { mulberry32 } from "@/components/kit/prng";

/**
 * The comet tail as one SVG path, for the share poster (Satori cannot run the kit's React component, which leans on
 * CSS masks and animation). Same recipe as components/kit/Comet.tsx: a round head and a tail that tapers to a point
 * with a gentle bend. Pure and deterministic: the same arguments give the same string.
 */
export interface CometSpec {
  /** Centre of the head. */
  readonly headX: number;
  readonly headY: number;
  /** Where the tail ends (usually past the frame edge so the tail bleeds). */
  readonly tailX: number;
  readonly tailY: number;
  /** Head radius, also the tail's starting half-width. */
  readonly radius: number;
  /** Sideways bow of the tail in px; the sign picks the side. */
  readonly bend: number;
}

const STEPS = 28;

type Pt = readonly [number, number];

function round(n: number): number {
  return Math.round(n * 100) / 100;
}

function quad(a: Pt, c: Pt, b: Pt, t: number): Pt {
  const u = 1 - t;
  return [u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]];
}

/** Kit proportions (components/kit/Comet.tsx, commit a427d41): head r 48, tail half-width 26 at the head, one point at the far end. */
const KIT_HEAD_R = 48;
const KIT_TAIL_HALF = 26;

function centreLine(spec: CometSpec): Pt[] {
  const a: Pt = [spec.headX, spec.headY];
  const b: Pt = [spec.tailX, spec.tailY];
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len = Math.hypot(dx, dy) || 1;
  const control: Pt = [(a[0] + b[0]) / 2 + (-dy / len) * spec.bend, (a[1] + b[1]) / 2 + (dx / len) * spec.bend];
  const pts: Pt[] = [];
  for (let i = 0; i <= STEPS; i += 1) pts.push(quad(a, control, b, i / STEPS));
  return pts;
}

/** A tapered ribbon along the centre line, shifted sideways by `off`, from step i0 to i1, ending in a point. */
function ribbon(pts: readonly Pt[], i0: number, i1: number, off: number, w0: number): string {
  const upper: string[] = [];
  const lower: string[] = [];
  for (let i = i0; i <= i1; i += 1) {
    const p = pts[i] as Pt;
    const prev = pts[Math.max(0, i - 1)] ?? p;
    const next = pts[Math.min(STEPS, i + 1)] ?? p;
    const tl = Math.hypot(next[0] - prev[0], next[1] - prev[1]) || 1;
    const nx = -(next[1] - prev[1]) / tl;
    const ny = (next[0] - prev[0]) / tl;
    const half = w0 * (1 - (i - i0) / (i1 - i0));
    upper.push(`${round(p[0] + nx * (off + half))} ${round(p[1] + ny * (off + half))}`);
    lower.push(`${round(p[0] + nx * (off - half))} ${round(p[1] + ny * (off - half))}`);
  }
  return `M${upper.join("L")}L${lower.reverse().join("L")}Z`;
}

/** The closed tail outline: half-width KIT_TAIL_HALF/KIT_HEAD_R of the head radius at the head, straight taper to 0. */
export function cometTailPath(spec: CometSpec): string {
  const pts = centreLine(spec);
  const startHalf = spec.radius * (KIT_TAIL_HALF / KIT_HEAD_R);
  const upper: string[] = [];
  const lower: string[] = [];
  pts.forEach((p, i) => {
    const prev = pts[Math.max(0, i - 1)] ?? p;
    const next = pts[Math.min(STEPS, i + 1)] ?? p;
    const tx = next[0] - prev[0];
    const ty = next[1] - prev[1];
    const tl = Math.hypot(tx, ty) || 1;
    const half = startHalf * (1 - i / STEPS);
    upper.push(`${round(p[0] + (-ty / tl) * half)} ${round(p[1] + (tx / tl) * half)}`);
    lower.push(`${round(p[0] - (-ty / tl) * half)} ${round(p[1] - (tx / tl) * half)}`);
  });
  return `M${upper.join("L")}L${lower.reverse().join("L")}Z`;
}

export interface CometExtras {
  readonly streaks: readonly string[];
  readonly debris: readonly (readonly [number, number, number])[];
}

/** Two thin streaks parallel to the tail and four small dots, as the kit draws them. Deterministic per seed. */
export function cometExtras(spec: CometSpec, seed = 1): CometExtras {
  const pts = centreLine(spec);
  const k = spec.radius / KIT_HEAD_R;
  const rnd = mulberry32(seed);
  const streaks = [ribbon(pts, 3, 19, 40 * k, 3.2 * k), ribbon(pts, 5, 15, -42 * k, 2.6 * k)];
  const debris: [number, number, number][] = [];
  for (let n = 0; n < 4; n += 1) {
    const i = 6 + n * 5 + Math.floor(rnd() * 3);
    const p = pts[Math.min(i, STEPS - 3)] as Pt;
    const side = n % 2 === 0 ? 1 : -1;
    debris.push([round(p[0]), round(p[1] + side * (46 + rnd() * 14) * k), round((3.5 - n * 0.6 + rnd()) * k)]);
  }
  return { streaks, debris };
}
