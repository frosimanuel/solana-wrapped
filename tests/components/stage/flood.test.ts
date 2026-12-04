import { describe, expect, it } from "vitest";
import * as flood from "@/components/stage/flood";
import { candleDelayMs } from "@/components/stage/flood";
import { SHARED } from "@/lib/motion/beats";

// Clause: the flood is an aura bloom (D-059); only the center-out stagger delay and the flood length remain.
describe("flood timing", () => {
  it("staggers from the center: abs(i - 7) * 30 ms", () => {
    expect(candleDelayMs(7)).toBe(0);
    expect(candleDelayMs(0)).toBe(210);
    expect(candleDelayMs(13)).toBe(180);
    expect(candleDelayMs(6)).toBe(SHARED.floodStaggerMs);
  });
  it("no longer exports the unused candle generator", () => {
    expect("candlesFor" in flood).toBe(false);
  });
  it("fits 600 to 700 ms of flood", () => {
    expect(SHARED.floodMs).toBeGreaterThanOrEqual(600);
    expect(SHARED.floodMs).toBeLessThanOrEqual(700);
  });
});
