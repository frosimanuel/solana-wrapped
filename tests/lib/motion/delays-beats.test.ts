import { describe, expect, it } from "vitest";
import { atStyle, durStyle, listStyle, mergeStyles } from "@/lib/motion/delays";

describe("beat style helpers", () => {
  it("atStyle sets --d as a bare number and --dur in ms", () => {
    expect(atStyle(2140, 400)).toEqual({ "--d": 2140, "--dur": "400ms" });
    expect(atStyle(120)).toEqual({ "--d": 120 });
  });
  it("durStyle sets only the duration", () => {
    expect(durStyle(240)).toEqual({ "--dur": "240ms" });
  });
  it("listStyle steps item i by stepMs from startMs", () => {
    expect(listStyle(2540, 250, 0)).toEqual({ "--d": 2540 });
    expect(listStyle(2540, 250, 2)).toEqual({ "--d": 3040 });
    expect(listStyle(2540, 250, 2, 320)).toEqual({ "--d": 3040, "--dur": "320ms" });
  });
  it("mergeStyles keeps the later key", () => {
    expect(mergeStyles(atStyle(1), durStyle(5), { "--d": 9 })).toEqual({ "--d": 9, "--dur": "5ms" });
  });
});
