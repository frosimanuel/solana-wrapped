import { describe, expect, it } from "vitest";
import { splitTeaser } from "@/components/slides/IntroSlide";
import { bestBarKey, fillPercent } from "@/components/slides/PercentileSlide";
import type { PercentileBar } from "@/lib/slides/view-model";

describe("splitTeaser", () => {
  it("splits the dead-token clause off the lead", () => {
    expect(splitTeaser("14 trades, 6 tokens, and 3 of them didn't make it.")).toEqual({
      lead: "14 trades, 6 tokens, and ",
      clause: "3 of them didn't make it.",
    });
  });
  it("handles the all-alive teaser", () => {
    expect(splitTeaser("5 trades, 2 tokens, all still trading.").clause).toBe("all still trading.");
  });
  it("leaves an unknown teaser whole, with no accent clause", () => {
    expect(splitTeaser("Nothing to see.")).toEqual({ lead: "Nothing to see.", clause: "" });
  });
});

describe("percentile helpers", () => {
  it("fills the bar by how many wallets you beat, never to zero", () => {
    expect(fillPercent(20)).toBe(80);
    expect(fillPercent(100)).toBeGreaterThan(0);
  });
  it("picks the best rank (lowest top percent) for the accent bar", () => {
    const bars = [
      { key: "trades", topPct: 95 },
      { key: "volume", topPct: 80 },
      { key: "tokens", topPct: 83 },
    ] as unknown as readonly PercentileBar[];
    expect(bestBarKey(bars)).toBe("volume");
    expect(bestBarKey([])).toBeNull();
  });
});
