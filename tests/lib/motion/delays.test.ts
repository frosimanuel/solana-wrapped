import { describe, expect, it } from "vitest";
import { beat, delayStyle, settleDelays } from "@/lib/motion/delays";

describe("settleDelays", () => {
  it("steps by 60 ms and caps at 4 steps", () => {
    expect(settleDelays(6, 60)).toEqual([0, 60, 120, 180, 240, 240]);
  });
  it("defaults to the 60 ms stagger", () => {
    expect(settleDelays(3)).toEqual([0, 60, 120]);
  });
  it("supports the 90 ms graveyard stagger with a wider cap", () => {
    expect(settleDelays(5, 90, 8)).toEqual([0, 90, 180, 270, 360]);
  });
  it("returns an empty list for zero or negative counts", () => {
    expect(settleDelays(0)).toEqual([]);
    expect(settleDelays(-2)).toEqual([]);
  });
});

describe("beat", () => {
  it("is 400 ms the first time and 200 ms on repeats", () => {
    expect(beat()).toBe(400);
    expect(beat(400, true)).toBe(200);
  });
  it("never lengthens a repeat", () => {
    expect(beat(100, true)).toBe(100);
    expect(beat(600, false)).toBe(600);
  });
  it("builds the --d style", () => {
    expect(delayStyle(120)).toEqual({ "--d": 120 });
  });
});
