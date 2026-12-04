import { describe, expect, it } from "vitest";
import { coverScale, flipKeyframes, toStageSpace } from "@/lib/motion/transitions/flip";

// Clauses: S3 section 2.4 step 4 (the clone is rendered at the larger of the two font sizes and scaled DOWN, never up) and
// section 5 (375x667, 375x812 and 1280x800 stage rects; the Backdrop and the stage column are different spaces).
const STAGES = [
  { name: "375x667", w: 375, h: 667 },
  { name: "375x812", w: 375, h: 812 },
  { name: "1280x800 column", w: 400, h: 711 },
] as const;

function must<T>(value: T | null): T {
  if (value === null) throw new Error("expected a flip, got null");
  return value;
}

describe.each(STAGES)("flipKeyframes in a $name stage", ({ w, h }) => {
  const from = { rect: { x: 24, y: h * 0.3, w: w - 48, h: 120 }, fontSizePx: 96 };
  const to = { rect: { x: 24, y: h * 0.55, w: 180, h: 48 }, fontSizePx: 40 };

  it("the clone is laid out at the larger size and the scale never exceeds 1 at either end", () => {
    const flip = must(flipKeyframes(from, to));
    expect(flip.fontSizePx).toBe(96);
    expect(flip.scaleFrom).toBe(1);
    expect(flip.scaleTo).toBeCloseTo(40 / 96, 6);
    expect(Math.max(flip.scaleFrom, flip.scaleTo)).toBeLessThanOrEqual(1);
  });

  it("going to a larger slot, the clone is laid out at the larger size and starts scaled down", () => {
    const flip = must(flipKeyframes(to, from));
    expect(flip.fontSizePx).toBe(96);
    expect(flip.scaleFrom).toBeCloseTo(40 / 96, 6);
    expect(flip.scaleTo).toBe(1);
  });

  it("translates from the source top-left to the target top-left", () => {
    const flip = must(flipKeyframes(from, to));
    expect(flip.left).toBe(from.rect.x);
    expect(flip.top).toBe(from.rect.y);
    expect(flip.frames[0]).toEqual({ transform: "translate(0px, 0px) scale(1)" });
    expect(flip.frames[1]).toEqual({ transform: `translate(${to.rect.x - from.rect.x}px, ${to.rect.y - from.rect.y}px) scale(${40 / 96})` });
  });

  it("equal sizes make a pure translate at scale 1", () => {
    const flip = must(flipKeyframes(from, { rect: to.rect, fontSizePx: 96 }));
    expect(flip.scaleFrom).toBe(1);
    expect(flip.scaleTo).toBe(1);
  });
});

describe("flipKeyframes guards", () => {
  it("rejects zero or negative sizes so the shell falls back to the flood", () => {
    const good = { rect: { x: 0, y: 0, w: 10, h: 10 }, fontSizePx: 20 };
    expect(flipKeyframes({ ...good, fontSizePx: 0 }, good)).toBeNull();
    expect(flipKeyframes(good, { ...good, fontSizePx: Number.NaN })).toBeNull();
    expect(flipKeyframes({ ...good, rect: { x: 0, y: 0, w: 0, h: 10 } }, good)).toBeNull();
  });
});

describe("toStageSpace", () => {
  it("subtracts the stage origin, so a 1280 column and a phone viewport give the same stage rect", () => {
    const stage = { left: 440, top: 32, width: 400, height: 711 };
    const viewportRect = { left: 464, top: 232, width: 352, height: 120 };
    expect(toStageSpace(viewportRect, stage)).toEqual({ x: 24, y: 200, w: 352, h: 120 });
    expect(toStageSpace({ left: 24, top: 200, width: 352, height: 120 }, { left: 0, top: 0, width: 375, height: 812 })).toEqual({
      x: 24,
      y: 200,
      w: 352,
      h: 120,
    });
  });
});

describe("coverScale (disc radius from the viewport diagonal)", () => {
  it("a disc of the given diameter, centered on the point, must reach the farthest corner", () => {
    const viewport = { x: 0, y: 0, w: 1280, h: 800 };
    const scale = coverScale({ x: 640, y: 400 }, 100, viewport);
    expect(scale).toBeCloseTo((2 * Math.hypot(640, 400)) / 100, 6);
  });
  it("an off-center origin uses the farthest corner, not the diagonal from the center", () => {
    const viewport = { x: 0, y: 0, w: 375, h: 812 };
    const scale = coverScale({ x: 0, y: 0 }, 80, viewport);
    expect(scale).toBeCloseTo((2 * Math.hypot(375, 812)) / 80, 6);
  });
  it("is never below 1 for a disc that already covers the viewport", () => {
    expect(coverScale({ x: 100, y: 100 }, 10_000, { x: 0, y: 0, w: 375, h: 667 })).toBe(1);
  });
});
