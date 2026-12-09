import { describe, expect, it } from "vitest";
import { buildDay1 } from "@/lib/slides/beats/day1";
import { buildRhythm } from "@/lib/slides/beats/rhythm";
import { buildSolYear } from "@/lib/slides/beats/solyear";
import { toSlideViewModel } from "@/lib/slides/view-model";
import { FKEY, W28K, withWaveC } from "./beat-fixtures";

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

describe("review 5: a wallet whose one trade priced nothing (Jupiter Perps)", () => {
  const zero = { solFromUsd: 71.5, solToUsd: 59.7, yourResultUsd: 0, holdSolResultUsd: 0 };

  it("the SOL beat drops the all-$0.00 comparison and keeps SOL's own year", () => {
    const beat = buildSolYear(withWaveC(FKEY, { solStory: zero }));
    expect(beat).not.toBeNull();
    expect(beat?.comparison).toBeNull();
  });

  it("the receipt drops Tokens 0 and Volume $0.00, and no slide compares $0.00 with $0.00", () => {
    const base = withWaveC(FKEY, { solStory: zero });
    const extras = { ...base, totals: { ...base.totals, tokenCount: 0, volumeUsd: 0 } };
    const oneTrade = FKEY.sections.map((s) => (s.kind === "totals" ? { ...s, tradeCount: 1 } : s));
    const vm = toSlideViewModel({ ...FKEY, sections: oneTrade }, extras);
    const totals = vm.slides.find((s) => s.key === "totals");
    if (!totals || totals.key !== "totals" || totals.data === null) throw new Error("totals empty");
    expect(totals.data.tokens).toBeNull();
    expect(totals.data.volume).toBeNull();
    expect(JSON.stringify(vm)).not.toContain("If you had kept the SOL instead");
    expect(totals.hero).toMatchObject({ unit: "trade", tag: "this year" });
    const priced = withWaveC(FKEY, { solStory: { ...zero, yourResultUsd: 12, holdSolResultUsd: 9 } });
    expect(JSON.stringify(toSlideViewModel(FKEY, priced))).toContain("If you had kept the SOL instead");
  });
});
