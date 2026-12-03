import { deflateSync, crc32 } from "node:zlib";
import { describe, expect, it } from "vitest";
import * as fc from "../../scripts/frame-check/lib.mjs";

function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

function png(width: number, height: number, rgba: number[]): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const rows: number[] = [];
  for (let y = 0; y < height; y++) {
    rows.push(0, ...rgba.slice(y * width * 4, (y + 1) * width * 4));
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(Buffer.from(rows))),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

describe("frame naming and offsets", () => {
  it("names by sequence then signed ms offset", () => {
    expect(fc.frameName(3, 240)).toBe("f003_t+00240ms.png");
    expect(fc.frameName(0, -323.4)).toBe("f000_t-00323ms.png");
    expect(fc.frameName(12, 1760, "jpg")).toBe("f012_t+01760ms.jpg");
  });
  it("sorts in capture order", () => {
    const names = [fc.frameName(10, 5), fc.frameName(2, -100), fc.frameName(1, -300)].sort();
    expect(names[0]).toContain("f001");
    expect(names[2]).toContain("f010");
  });
  it("computes offsets from epoch-second timestamps", () => {
    expect(fc.offsetMs(100.2405, 100)).toBe(240.5);
    expect(fc.offsetMs(99.9, 100)).toBe(-100);
  });
});

describe("motion start and end on synthetic diffs", () => {
  const T = 0.01;
  // diff vs baseline: change begins at 120 ms.
  const vsBase = [-50, 0, 40, 80, 120, 160, 200].map((offsetMs, i) => ({ offsetMs, diff: i < 4 ? 0 : 0.3 }));
  it("finds the first changed frame at or after the action", () => {
    expect(fc.motionStart(vsBase, T)).toBe(120);
  });
  it("ignores frames before the action and before minOffsetMs", () => {
    const early = [{ offsetMs: -20, diff: 0.5 }, { offsetMs: 10, diff: 0 }, { offsetMs: 50, diff: 0.2 }];
    expect(fc.motionStart(early, T)).toBe(50);
    expect(fc.motionStart([{ offsetMs: 100, diff: 0.4 }, { offsetMs: 140, diff: 0.4 }], T, 100)).toBe(140);
  });
  it("returns null when nothing changes", () => {
    expect(fc.motionStart([{ offsetMs: 10, diff: 0 }], T)).toBeNull();
  });
  it("ends at the first frame after which it stays stable 200 ms to the window end", () => {
    // diff vs the final frame: converging, final from 300 ms on.
    const vsFinal = [0, 100, 200, 300, 400, 500].map((offsetMs, i) => ({ offsetMs, diff: [0.5, 0.3, 0.1, 0, 0, 0][i] }));
    const r = fc.motionEnd(vsFinal, T, 200, 3000);
    expect(r.endMs).toBe(300);
    expect(r.stable).toBe(true);
  });
  it("counts silence after the last frame as stable", () => {
    const r = fc.motionEnd([{ offsetMs: 10, diff: 0.4 }, { offsetMs: 50, diff: 0 }], T, 200, 1000);
    expect(r.endMs).toBe(50);
  });
  it("refuses an end when still changing within stableMs of the window end", () => {
    const series = [{ offsetMs: 100, diff: 0.4 }, { offsetMs: 2900, diff: 0.2 }, { offsetMs: 3000, diff: 0 }];
    const r = fc.motionEnd(series, T, 200, 3000);
    expect(r.endMs).toBeNull();
    expect(r.stable).toBe(false);
  });
  it("is not fooled by sub-threshold steps in a slow tail", () => {
    // each step is under T but the tail is far from the final frame until 800 ms.
    const series = [0, 200, 400, 600, 800, 1000].map((offsetMs, i) => ({ offsetMs, diff: [0.4, 0.2, 0.05, 0.02, 0, 0][i] }));
    expect(fc.motionEnd(series, T, 200, 3000).endMs).toBe(800);
  });
  it("reports no frames after the action", () => {
    const r = fc.motionEnd([{ offsetMs: -10, diff: 0.3 }], T, 200, 1000);
    expect(r.endMs).toBeNull();
  });
});

describe("frame-rate verdict", () => {
  it("is usable at 60 fps", () => {
    const v = fc.frameRateVerdict(Array(30).fill(16.7));
    expect(v.usable).toBe(true);
    expect(v.medianMs).toBeCloseTo(16.7);
  });
  it("is not usable when the median is above 50 ms, even with a fast tail", () => {
    const v = fc.frameRateVerdict([80, 90, 70, 100, 20, 20, 20]);
    expect(v.medianMs).toBe(70);
    expect(v.usable).toBe(false);
    expect(v.reason).toContain("not usable");
  });
  it("reports p90 and max", () => {
    const v = fc.frameRateVerdict([10, 10, 10, 10, 10, 10, 10, 10, 10, 100]);
    expect(v.maxMs).toBe(100);
    expect(v.p90Ms).toBeCloseTo(19);
  });
  it("is not usable with too few intervals", () => {
    expect(fc.frameRateVerdict([16]).usable).toBe(false);
    expect(fc.frameRateVerdict([]).medianMs).toBeNull();
  });
  it("derives intervals from times", () => {
    expect(fc.intervalsMs([0, 16, 50])).toEqual([16, 34]);
  });
});

describe("png decode and region diff", () => {
  const px = (r: number, g: number, b: number) => [r, g, b, 255];
  it("round-trips a small RGBA image and measures a changed fraction", () => {
    const a = fc.decodePng(png(2, 2, [...px(0, 0, 0), ...px(0, 0, 0), ...px(0, 0, 0), ...px(0, 0, 0)]));
    const b = fc.decodePng(png(2, 2, [...px(0, 0, 0), ...px(255, 0, 0), ...px(0, 0, 0), ...px(0, 0, 0)]));
    expect(a.width).toBe(2);
    expect(b.data[4]).toBe(255);
    const full = { x: 0, y: 0, width: 2, height: 2 };
    expect(fc.diffFraction(a, b, full)).toBe(0.25);
    expect(fc.diffFraction(a, a, full)).toBe(0);
    expect(fc.diffFraction(a, b, { x: 0, y: 0, width: 1, height: 2 })).toBe(0);
  });
  it("picks evenly with first and last", () => {
    expect(fc.pickEven([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 4)).toEqual([1, 4, 7, 10]);
    expect(fc.pickEven([1, 2], 4)).toEqual([1, 2]);
  });
});
