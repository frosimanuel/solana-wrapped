import { describe, expect, it } from "vitest";
import { buildTicker } from "@/lib/slides/beats/ticker";
import { FKEY, W28K, W5FZF, extrasOf, withWaveC } from "./beat-fixtures";

describe("buildTicker", () => {
  it("5FZf: four facts in S2 order; free tokens carry no dollar value when valueUsd is 0", () => {
    const beat = buildTicker(extrasOf(W5FZF));
    expect(beat?.facts).toEqual([
      "$4.16 in network fees.",
      "13 failed attempts.",
      "216 free tokens landed in your wallet.",
      "94 trades in one day.",
    ]);
    expect(beat?.setup).toBe("And the small print.");
    expect(beat?.facts.join(" ")).not.toMatch(/\$0|worth/);
  });

  it("shows a dollar value for free tokens only when it is above zero", () => {
    const extras = withWaveC(W5FZF, { airdrops: { count: 216, valueUsd: 30 } });
    expect(buildTicker(extras)?.facts).toContain("216 free tokens landed in your wallet, worth about $30.");
  });

  it("never says worth about $0.00 for a value under a cent (review 5, 4DaB)", () => {
    const extras = withWaveC(W5FZF, { airdrops: { count: 1, valueUsd: 0.004 } });
    expect(buildTicker(extras)?.facts).toContain("1 free token landed in your wallet.");
  });

  it("28K7: three facts", () => {
    expect(buildTicker(extrasOf(W28K))?.facts).toEqual(["$0.35 in network fees.", "11 failed attempts.", "11 trades in one day."]);
  });

  it("FKey: three facts", () => {
    expect(buildTicker(extrasOf(FKEY))?.facts).toEqual(["$0.19 in network fees.", "9 failed attempts.", "10 trades in one day."]);
  });

  it("drops a fact that cannot be computed instead of padding (no failed attempts)", () => {
    const extras = withWaveC(FKEY, { fees: { usd: 0.11, sol: 0.001, failedCount: 0, tipsUsd: 0 } });
    expect(buildTicker(extras)?.facts).toEqual(["$0.11 in network fees.", "10 trades in one day."]);
  });

  it("says 1 failed attempt, not 1 failed attempts", () => {
    const extras = withWaveC(FKEY, { fees: { usd: 0.11, sol: 0.001, failedCount: 1, tipsUsd: 0 } });
    expect(buildTicker(extras)?.facts).toContain("1 failed attempt.");
  });

  it("skips with fewer than 2 facts", () => {
    const one = withWaveC(FKEY, { fees: undefined, airdrops: undefined, busiest: { date: "2026-10-03", swaps: 7, volumeUsd: 1, busiestHourUtc: 1 } });
    expect(buildTicker(one)).toBeNull();
    const none = withWaveC(FKEY, { fees: undefined, airdrops: undefined, busiest: undefined });
    expect(buildTicker(none)).toBeNull();
    expect(buildTicker(undefined)).toBeNull();
  });

  it("names the window when the history was cut (5FZf)", () => {
    expect(buildTicker(extrasOf(W5FZF))?.window).toBe("January 1 to November 13");
    expect(buildTicker(extrasOf(FKEY))?.window).toBeNull();
  });

  it("never carries more than five facts", () => {
    expect((buildTicker(extrasOf(W5FZF))?.facts.length ?? 0)).toBeLessThanOrEqual(5);
  });
});
