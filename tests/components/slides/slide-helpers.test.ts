import { describe, expect, it } from "vitest";
import { bestBarKey, fillPercent } from "@/components/slides/PercentileSlide";
import type { PercentileBar } from "@/lib/slides/view-model";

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
