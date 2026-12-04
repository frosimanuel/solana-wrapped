import { describe, expect, it } from "vitest";
import { candleDelayMs, candlesFor } from "@/components/stage/flood";
import { SHARED } from "@/lib/motion/beats";

// Clause: wrapped-direction.md section 6, 14 candles, stagger calc(abs(i - 7) * 30ms), seeded heights per destination.
describe("flood candles", () => {
  it("has 14 candles", () => {
    expect(candlesFor("sun").length).toBe(14);
  });
  it("staggers from the center: abs(i - 7) * 30 ms", () => {
    expect(candleDelayMs(7)).toBe(0);
    expect(candleDelayMs(0)).toBe(210);
    expect(candleDelayMs(13)).toBe(180);
    expect(candleDelayMs(6)).toBe(SHARED.floodStaggerMs);
  });
  it("is deterministic per seed and differs between seeds", () => {
    expect(candlesFor("coral")).toEqual(candlesFor("coral"));
    expect(candlesFor("coral")).not.toEqual(candlesFor("mint"));
  });
  it("keeps heights and wicks in range", () => {
    for (const c of candlesFor("night")) {
      expect(c.rest).toBeGreaterThanOrEqual(0.45);
      expect(c.rest).toBeLessThanOrEqual(0.9);
      expect(c.wick).toBeGreaterThanOrEqual(0.04);
      expect(c.wick).toBeLessThanOrEqual(0.14);
    }
  });
  it("fits 600 to 700 ms of flood", () => {
    expect(SHARED.floodMs).toBeGreaterThanOrEqual(600);
    expect(SHARED.floodMs).toBeLessThanOrEqual(700);
  });
});
