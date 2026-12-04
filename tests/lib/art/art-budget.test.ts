import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { ART_ASSETS, artUrl } from "@/lib/art/manifest";

const PUBLIC = join(process.cwd(), "public");
const ART_DIR = join(PUBLIC, "art");

const HERO_MAX = 120 * 1024;
const OVERLAY_MAX = 40 * 1024;
const TOTAL_MAX = 1.2 * 1024 * 1024;
const LONG_SIDE_MAX = 1080;

function walk(dir: string): string[] {
  const out: string[] = [];
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) out.push(...walk(p));
    else out.push(p);
  }
  return out;
}

function fileOf(url: string): string {
  return join(PUBLIC, url);
}

/** Reads width and height from a WebP header (VP8, VP8L or VP8X). */
function webpSize(file: string): { width: number; height: number } {
  const b = readFileSync(file);
  const kind = b.toString("ascii", 12, 16);
  if (kind === "VP8 ") return { width: b.readUInt16LE(26) & 0x3fff, height: b.readUInt16LE(28) & 0x3fff };
  if (kind === "VP8L") {
    const bits = b.readUInt32LE(21);
    return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 };
  }
  if (kind === "VP8X") return { width: b.readUIntLE(24, 3) + 1, height: b.readUIntLE(27, 3) + 1 };
  throw new Error(`not a WebP: ${file}`);
}

describe("art budget (A1, D-054)", () => {
  it("every manifest file exists", () => {
    for (const a of ART_ASSETS) expect(existsSync(fileOf(artUrl(a.id))), a.id).toBe(true);
  });

  it("every file under public/art is referenced by the manifest, except public/art/share (SH owns it)", () => {
    const referenced = new Set(ART_ASSETS.map((a) => fileOf(artUrl(a.id))));
    const files = walk(ART_DIR).filter((f) => !f.startsWith(join(ART_DIR, "share")));
    for (const f of files) expect(referenced.has(f), f).toBe(true);
  });

  it("only WebP: no .svg, .png or .jpg under public/art", () => {
    for (const f of walk(ART_DIR)) expect(f, f).toMatch(/\.webp$/);
  });

  it("heroes are at most 120 KB, everything else at most 40 KB", () => {
    for (const a of ART_ASSETS) {
      const size = statSync(fileOf(artUrl(a.id))).size;
      const max = a.role === "hero" ? HERO_MAX : OVERLAY_MAX;
      expect(size, `${a.id} is ${size} B`).toBeLessThanOrEqual(max);
    }
  });

  it("declared dimensions keep the long side at 1080 px or less", () => {
    for (const a of ART_ASSETS) expect(Math.max(a.width, a.height), a.id).toBeLessThanOrEqual(LONG_SIDE_MAX);
  });

  it("declared dimensions equal the real file dimensions", () => {
    for (const a of ART_ASSETS) {
      expect(webpSize(fileOf(artUrl(a.id))), a.id).toEqual({ width: a.width, height: a.height });
    }
  });

  it("the whole set stays under 1.2 MB", () => {
    const total = ART_ASSETS.reduce((n, a) => n + statSync(fileOf(artUrl(a.id))).size, 0);
    expect(total).toBeLessThanOrEqual(TOTAL_MAX);
  });
});
