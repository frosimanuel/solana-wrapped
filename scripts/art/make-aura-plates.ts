/**
 * Procedural PLACEHOLDER aura plates and grain for the D-059 look (docs/design/aura.md). Codex replaces the plates later
 * at the same paths. No network, no SVG. Deterministic (seeded noise).
 *
 * Output (public/aura/): <set>-portrait.webp (1080x1920), <set>-landscape.webp (1920x1080) for each of the six
 * unified sets, and grain.webp (256 px, tileable, RGBA). Colors come from GLOWS and FIELDS in lib/design/fields.ts.
 *
 * Geometry: concentric arcs hug the screen edges. `e` is a rounded distance to the edge, measured in units of the calm
 * box's margin (e = 1 at the box edge), so glow only exists at e < 0.75 and the calm center stays dark.
 *
 * Usage: pnpm tsx scripts/art/make-aura-plates.ts   (run from the repo root)
 */
import { mkdirSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { FIELDS, GLOWS, UNIFIED_FIELDS, type FieldName } from "../../lib/design/fields";

// sharp is not a direct dependency; Next ships it. Resolve it from Next's own location.
const nextRequire = createRequire(createRequire(join(process.cwd(), "package.json")).resolve("next/package.json"));
interface SharpPipeline {
  blur(sigma: number): SharpPipeline;
  webp(options: Record<string, number>): SharpPipeline;
  toFile(path: string): Promise<unknown>;
}
type SharpFactory = (input: Buffer, options: { raw: { width: number; height: number; channels: number } }) => SharpPipeline;
const sharp = nextRequire("sharp") as SharpFactory;

const OUT = join(process.cwd(), "public/aura");

/** Calm box per orientation, as the margin fractions left on each side of the middle box. */
export const CALM = {
  portrait: { w: 1080, h: 1920, mx: 0.12, my: 0.19 },
  landscape: { w: 1920, h: 1080, mx: 0.2, my: 0.12 },
} as const;
export type Orientation = keyof typeof CALM;

function hex(h: string): [number, number, number] {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function smooth(x: number): number {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
}

/** Position along the cyclic stop list, 0..n, to a color. */
function ramp(stops: readonly [number, number, number][], pos: number): [number, number, number] {
  const n = stops.length;
  const p = ((pos % n) + n) % n;
  const i = Math.floor(p);
  const f = smooth(p - i);
  const a = stops[i] as [number, number, number];
  const b = stops[(i + 1) % n] as [number, number, number];
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
}

const RINGS: readonly { e: number; amp: number }[] = [
  { e: 0.08, amp: 0.95 },
  { e: 0.28, amp: 0.78 },
  { e: 0.46, amp: 0.58 },
  { e: 0.6, amp: 0.3 },
];

export function renderPlate(name: FieldName, orientation: Orientation, seed: number): Buffer {
  const { w, h, mx, my } = CALM[orientation];
  const stops = GLOWS[name].stops.map(hex);
  const base = hex(FIELDS[name].field);
  const rand = mulberry32(seed);
  const buf = Buffer.alloc(w * h * 3);
  const p = 3;
  for (let y = 0; y < h; y += 1) {
    const v = (y + 0.5) / h;
    const dy = Math.min(v, 1 - v) / my;
    for (let x = 0; x < w; x += 1) {
      const u = (x + 0.5) / w;
      const dx = Math.min(u, 1 - u) / mx;
      // Rounded distance: arcs bend around the corners.
      let e = Math.pow(Math.pow(Math.max(dx, 1e-4), -p) + Math.pow(Math.max(dy, 1e-4), -p), -1 / p);
      e += 0.03 * Math.sin(u * 9 + v * 6) + 0.015 * Math.sin(u * 23 - v * 17);
      const angle = Math.atan2(v - 0.5, u - 0.5) / (2 * Math.PI);
      let glow = 0;
      let ringIndex = 0;
      let best = 0;
      for (let i = 0; i < RINGS.length; i += 1) {
        const r = RINGS[i] as { e: number; amp: number };
        const d = (e - r.e) / 0.085;
        const g = r.amp * Math.exp(-d * d);
        glow += g;
        if (g > best) {
          best = g;
          ringIndex = i;
        }
      }
      glow *= 1 + 0.05 * Math.sin(e * 55);
      const reach = 1 - smooth((e - 0.68) / 0.1); // zero at and beyond e = 0.78: the calm box starts at 0.79
      glow *= reach;
      const haze = 0.16 * Math.exp(-Math.max(e, 0) / 0.5) * reach;
      const hue = ramp(stops, ringIndex * 0.9 + angle * stops.length + 0.6 * Math.sin(e * 7));
      const k = (y * w + x) * 3;
      const noise = (rand() - 0.5) * 2.2;
      for (let c = 0; c < 3; c += 1) {
        const lit = (base[c] as number) + (hue[c] as number) * (glow * 0.92 + haze) + noise;
        buf[k + c] = Math.max(0, Math.min(255, Math.round(lit)));
      }
    }
  }
  return buf;
}

async function writePlates(): Promise<void> {
  mkdirSync(OUT, { recursive: true });
  let seed = 11;
  for (const name of UNIFIED_FIELDS) {
    for (const orientation of ["portrait", "landscape"] as const) {
      const { w, h } = CALM[orientation];
      seed += 1;
      const raw = renderPlate(name, orientation, seed);
      const file = join(OUT, `${name}-${orientation}.webp`);
      await sharp(raw, { raw: { width: w, height: h, channels: 3 } })
        .blur(6)
        .webp({ quality: 80, effort: 5 })
        .toFile(file);
      console.log(`${file} ${statSync(file).size} bytes`);
    }
  }
}

async function writeGrain(): Promise<void> {
  const size = 256;
  const rand = mulberry32(2026);
  const raw = Buffer.alloc(size * size * 4);
  for (let i = 0; i < size * size; i += 1) {
    const light = rand() > 0.5;
    const strength = Math.pow(rand(), 1.6); // many faint grains, a few strong
    raw[i * 4] = light ? 255 : 0;
    raw[i * 4 + 1] = light ? 246 : 0;
    raw[i * 4 + 2] = light ? 232 : 0;
    raw[i * 4 + 3] = Math.round(20 + strength * 150);
  }
  const file = join(OUT, "grain.webp");
  await sharp(raw, { raw: { width: size, height: size, channels: 4 } })
    .webp({ quality: 55, alphaQuality: 45, effort: 5 })
    .toFile(file);
  console.log(`${file} ${statSync(file).size} bytes`);
}

async function main(): Promise<void> {
  await writePlates();
  await writeGrain();
}

if (process.argv[1] !== undefined && process.argv[1].endsWith("make-aura-plates.ts")) {
  main().catch((error: unknown) => {
    console.error(error);
    process.exit(1);
  });
}
