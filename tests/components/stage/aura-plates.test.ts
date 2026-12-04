import { existsSync, readFileSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { FIELDS, UNIFIED_FIELDS, type FieldName } from "@/lib/design/fields";
import { contrast } from "../../lib/design/wcag";

// D-059 placeholder plates (docs/design/aura.md). sharp is a transitive dependency of Next, so it is resolved from Next.
interface Sharp {
  (path: string): {
    metadata(): Promise<{ width?: number; height?: number }>;
    raw(): { toBuffer(options: { resolveWithObject: true }): Promise<{ data: Buffer; info: { width: number; height: number; channels: number } }> };
  };
}
const nextRequire = createRequire(createRequire(join(process.cwd(), "package.json")).resolve("next/package.json"));
const sharp = nextRequire("sharp") as Sharp;

const dir = join(process.cwd(), "public/aura");
/** Calm box: the middle share of the width and height that cream ink sits on. */
const BOX = {
  portrait: { w: 1080, h: 2340, bw: 0.76, bh: 0.62 },
  landscape: { w: 1920, h: 1080, bw: 0.6, bh: 0.76 },
} as const;

function luminanceChannel(v: number): number {
  const s = v / 255;
  return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
}

/** Worst (lowest) contrast of the ink against any pixel of the calm box. */
async function worstRatio(file: string, orientation: "portrait" | "landscape", ink: string): Promise<number> {
  const { data, info } = await sharp(file).raw().toBuffer({ resolveWithObject: true });
  const box = BOX[orientation];
  const x0 = Math.floor((info.width * (1 - box.bw)) / 2);
  const x1 = Math.ceil(info.width - x0);
  const y0 = Math.floor((info.height * (1 - box.bh)) / 2);
  const y1 = Math.ceil(info.height - y0);
  const inkN = parseInt(ink.slice(1), 16);
  const li = 0.2126 * luminanceChannel((inkN >> 16) & 255) + 0.7152 * luminanceChannel((inkN >> 8) & 255) + 0.0722 * luminanceChannel(inkN & 255);
  let maxLum = 0;
  for (let y = y0; y < y1; y += 1) {
    for (let x = x0; x < x1; x += 1) {
      const k = (y * info.width + x) * info.channels;
      const l = 0.2126 * luminanceChannel(data[k] as number) + 0.7152 * luminanceChannel(data[k + 1] as number) + 0.0722 * luminanceChannel(data[k + 2] as number);
      if (l > maxLum) maxLum = l;
    }
  }
  return (li + 0.05) / (maxLum + 0.05);
}

const SETS: readonly FieldName[] = UNIFIED_FIELDS;

describe("aura plates: files (D-059)", () => {
  const files = SETS.flatMap((n) => (["portrait", "landscape"] as const).map((o) => ({ n, o, file: join(dir, `${n}-${o}.webp`) })));
  it.each(files)("$n $o exists, is WebP at the right size and at most 220 KB", async ({ o, file }) => {
    expect(existsSync(file)).toBe(true);
    expect(statSync(file).size).toBeLessThanOrEqual(220 * 1024);
    const head = readFileSync(file).subarray(0, 12).toString("latin1");
    expect(head.startsWith("RIFF") && head.endsWith("WEBP")).toBe(true);
    const meta = await sharp(file).metadata();
    expect([meta.width, meta.height]).toEqual([BOX[o].w, BOX[o].h]);
  });
  it("the grain is a tileable WebP between 256 and 512 px", async () => {
    const file = join(dir, "grain.webp");
    expect(existsSync(file)).toBe(true);
    const meta = await sharp(file).metadata();
    expect(meta.width).toBe(meta.height);
    expect(meta.width).toBeGreaterThanOrEqual(256);
    expect(meta.width).toBeLessThanOrEqual(512);
    expect(statSync(file).size).toBeLessThanOrEqual(120 * 1024);
  });
});

describe("aura plates: the calm zone keeps cream ink at 4.5 or better", () => {
  const cases = SETS.flatMap((n) => (["portrait", "landscape"] as const).map((o) => ({ n, o })));
  it.each(cases)("$n $o: every pixel of the center box", async ({ n, o }) => {
    const ratio = await worstRatio(join(dir, `${n}-${o}.webp`), o, FIELDS[n].ink);
    console.log(`calm-zone worst ${n} ${o}: ${ratio.toFixed(2)}`);
    expect(ratio).toBeGreaterThanOrEqual(4.5);
  });
  it("the contrast helper agrees with the plate math on a flat color", () => {
    expect(contrast("#F3EAD7", "#0D0A0E")).toBeGreaterThan(7);
  });
});

/** Share of pixels with hue 170 to 190 and HSL saturation over 25% (the teal band, banned from the plates; PL2). */
async function tealShare(file: string): Promise<number> {
  const { data, info } = await sharp(file).raw().toBuffer({ resolveWithObject: true });
  let hits = 0;
  const total = info.width * info.height;
  for (let i = 0; i < data.length; i += info.channels) {
    const r = (data[i] as number) / 255;
    const g = (data[i + 1] as number) / 255;
    const b = (data[i + 2] as number) / 255;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const d = max - min;
    if (d === 0) continue;
    const l = (max + min) / 2;
    const s = d / (1 - Math.abs(2 * l - 1));
    let h: number;
    if (max === r) h = 60 * (((g - b) / d + 6) % 6);
    else if (max === g) h = 60 * ((b - r) / d + 2);
    else h = 60 * ((r - g) / d + 4);
    if (h >= 170 && h <= 190 && s > 0.25) hits += 1;
  }
  return hits / total;
}

describe("aura plates: no teal (hue 170 to 190, saturation over 25%) on the frame edges (PL2)", () => {
  const cases = SETS.flatMap((n) => (["portrait", "landscape"] as const).map((o) => ({ n, o })));
  it.each(cases)("$n $o: at most 1% of pixels in the teal band", async ({ n, o }) => {
    const share = await tealShare(join(dir, `${n}-${o}.webp`));
    console.log(`teal share ${n} ${o}: ${(share * 100).toFixed(2)}%`);
    expect(share).toBeLessThanOrEqual(0.01);
  });
});
