import { describe, expect, it } from "vitest";
import {
  GREEN_HUE_MAX,
  GREEN_HUE_MIN,
  GREEN_SAT_MIN,
  MAX_GREEN_FRACTION,
  checkFrames,
  rgbToHsv,
  scanFrame,
} from "../../../scripts/motion/lib/hue";

function frame(pixels: readonly (readonly [number, number, number])[]): Uint8Array {
  const out = new Uint8Array(pixels.length * 3);
  pixels.forEach(([r, g, b], i) => {
    out[i * 3] = r;
    out[i * 3 + 1] = g;
    out[i * 3 + 2] = b;
  });
  return out;
}

function fill(n: number, px: readonly [number, number, number]): readonly (readonly [number, number, number])[] {
  return Array.from({ length: n }, () => px);
}

describe("hue band constants (D-052, D-059: hue 65 to 170 at saturation above 25%)", () => {
  it("pins the banned band", () => {
    expect(GREEN_HUE_MIN).toBe(65);
    expect(GREEN_HUE_MAX).toBe(170);
    expect(GREEN_SAT_MIN).toBe(0.25);
  });
});

describe("rgbToHsv", () => {
  it("reads primaries", () => {
    expect(rgbToHsv(255, 0, 0).h).toBeCloseTo(0);
    expect(rgbToHsv(0, 255, 0).h).toBeCloseTo(120);
    expect(rgbToHsv(0, 0, 255).h).toBeCloseTo(240);
    expect(rgbToHsv(0, 255, 0).s).toBeCloseTo(1);
    expect(rgbToHsv(255, 255, 255).s).toBe(0);
  });
  it("reads our palette hues outside the band", () => {
    expect(rgbToHsv(0xff, 0x7a, 0x66).h).toBeLessThan(65); // coral
    expect(rgbToHsv(0xff, 0xb2, 0x24).h).toBeLessThan(65); // amber
    expect(rgbToHsv(0x7b, 0x4d, 0xff).h).toBeGreaterThan(170); // violet
    expect(rgbToHsv(0x3c, 0x6b, 0xff).h).toBeGreaterThan(170); // electric blue
  });
});

describe("scanFrame", () => {
  it("counts a pure green pixel as green and visible", () => {
    const r = scanFrame(frame([[0, 255, 0]]));
    expect(r).toMatchObject({ visible: 1, green: 1, fraction: 1 });
  });
  it("counts teal (hue 170) and lime-yellow (hue 65) as green, inclusive", () => {
    // hue 170: r=0,g=255,b=~213 -> use hsv conversion check instead of magic numbers
    const teal: [number, number, number] = [0, 255, 213];
    const lime: [number, number, number] = [234, 255, 0];
    expect(Math.round(rgbToHsv(...teal).h)).toBe(170);
    expect(Math.round(rgbToHsv(...lime).h)).toBe(65);
    expect(scanFrame(frame([teal, lime])).green).toBe(2);
  });
  it("ignores hue 171 and hue 64", () => {
    const cyan: [number, number, number] = [0, 255, 217];
    const yellowish: [number, number, number] = [238, 255, 0];
    expect(rgbToHsv(...cyan).h).toBeGreaterThan(170);
    expect(rgbToHsv(...yellowish).h).toBeLessThan(65);
    expect(scanFrame(frame([cyan, yellowish])).green).toBe(0);
  });
  it("ignores a pale green below 25 percent saturation", () => {
    const pale: [number, number, number] = [200, 220, 200]; // sat ~9%
    expect(scanFrame(frame([pale])).green).toBe(0);
    expect(scanFrame(frame([pale])).visible).toBe(1);
  });
  it("does not count near-black pixels as visible", () => {
    const base: [number, number, number] = [13, 10, 14];
    const noisyGreenBlack: [number, number, number] = [2, 12, 4];
    const r = scanFrame(frame([base, noisyGreenBlack]));
    expect(r.visible).toBe(0);
    expect(r.green).toBe(0);
    expect(r.fraction).toBe(0);
  });
  it("reports a fraction over visible pixels only", () => {
    const px = [...fill(90, [13, 10, 14]), ...fill(5, [255, 122, 102]), ...fill(5, [0, 200, 40])];
    const r = scanFrame(frame(px));
    expect(r.visible).toBe(10);
    expect(r.green).toBe(5);
    expect(r.fraction).toBeCloseTo(0.5);
  });
});

describe("checkFrames", () => {
  const clean = frame(fill(2000, [255, 122, 102]));
  const dirty = frame([...fill(1900, [255, 122, 102]), ...fill(100, [0, 220, 60])]);
  it("passes frames with no green", () => {
    const r = checkFrames([clean, clean]);
    expect(r.ok).toBe(true);
    expect(r.worstFraction).toBe(0);
    expect(r.failedFrames).toEqual([]);
  });
  it("fails and names the frame indexes that carry green", () => {
    const r = checkFrames([clean, dirty, clean]);
    expect(r.ok).toBe(false);
    expect(r.failedFrames).toEqual([1]);
    expect(r.worstFraction).toBeCloseTo(0.05);
  });
  it("allows green only up to the pinned fraction and not more", () => {
    expect(MAX_GREEN_FRACTION).toBeLessThanOrEqual(0.001);
    const n = 10000;
    const atLimit = frame([...fill(n - Math.floor(n * MAX_GREEN_FRACTION), [255, 122, 102]), ...fill(Math.floor(n * MAX_GREEN_FRACTION), [0, 220, 60])]);
    const over = frame([...fill(n - Math.floor(n * MAX_GREEN_FRACTION) - 5, [255, 122, 102]), ...fill(Math.floor(n * MAX_GREEN_FRACTION) + 5, [0, 220, 60])]);
    expect(checkFrames([atLimit]).ok).toBe(true);
    expect(checkFrames([over]).ok).toBe(false);
  });
  it("fails a frame set with no frames", () => {
    expect(checkFrames([]).ok).toBe(false);
  });
  it("fails a frame set with no visible pixels at all (black clip)", () => {
    expect(checkFrames([frame(fill(100, [13, 10, 14]))]).ok).toBe(false);
  });
});
