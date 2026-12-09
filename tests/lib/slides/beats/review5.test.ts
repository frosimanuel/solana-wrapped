import { describe, expect, it } from "vitest";
import { buildDay1 } from "@/lib/slides/beats/day1";
import { buildRhythm } from "@/lib/slides/beats/rhythm";
import { W28K, withWaveC } from "./beat-fixtures";

const ART = { symbol: "ART", mint: "ArtMint1111111111111111111111111111111111111" };

describe("review 5: day one on a cut report", () => {
  it("names the stretch, never the year", () => {
    const base = withWaveC(W28K, { firstSwap: { date: "2026-01-02", token: ART }, lastSwap: { date: "2026-01-04", token: ART } });
    const extras = { ...base, coverage: { ...base.coverage, truncatedAt: "2026-01-05", windowStart: "2026-01-01" } };
    expect(buildDay1(extras)?.sentence).toMatch(/^Your first trade of the stretch was ART\./);
  });
});

describe("review 5: the rhythm sentence", () => {
  it("never says '1 trades', and names no busiest day when the top days tie", () => {
    const extras = withWaveC(W28K, {
      busiest: undefined,
      rhythm: { activeDays: [{ date: "2026-01-02", swaps: 1 }, { date: "2026-01-09", swaps: 1 }], monthly: [{ month: "2026-01", swaps: 2 }] },
    });
    const sentence = buildRhythm(extras)?.sentence ?? "";
    expect(sentence).not.toMatch(/\b1 trades\b/);
    expect(sentence).not.toContain("busiest");
    expect(sentence).toBe("You traded on 2 days.");
  });
  it("a single top day keeps its busiest line, with the right plural", () => {
    const extras = withWaveC(W28K, {
      busiest: undefined,
      rhythm: { activeDays: [{ date: "2026-01-02", swaps: 1 }, { date: "2026-01-09", swaps: 3 }], monthly: [{ month: "2026-01", swaps: 4 }] },
    });
    expect(buildRhythm(extras)?.sentence).toBe("You traded on 2 days. Your busiest was January 9: 3 trades.");
  });
});
