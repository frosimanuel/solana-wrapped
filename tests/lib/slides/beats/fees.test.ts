import { describe, expect, it } from "vitest";
import { buildFees } from "@/lib/slides/beats/fees";
import { FKEY, W28K, W5FZF, extrasOf, withWaveC } from "./beat-fixtures";

describe("buildFees", () => {
  it("28K7: 11 failed attempts, $0.35 in fees", () => {
    const beat = buildFees(extrasOf(W28K));
    expect(beat?.hero).toBe("11");
    expect(beat?.sentence).toBe("11 failed attempts, $0.35 in fees.");
    expect(beat?.window).toBeNull();
  });

  it("FKey: 5 failed attempts, $0.11 in fees", () => {
    expect(buildFees(extrasOf(FKEY))?.sentence).toBe("5 failed attempts, $0.11 in fees.");
  });

  it("5FZf: 13 failed attempts, $4.16 in fees, window named", () => {
    const beat = buildFees(extrasOf(W5FZF));
    expect(beat?.sentence).toBe("13 failed attempts, $4.16 in fees.");
    expect(beat?.window).toBe("January 1 to November 13");
  });

  it("with no failed attempts the fee is the hero", () => {
    const extras = withWaveC(FKEY, { fees: { usd: 4.16, sol: 0.04, failedCount: 0, tipsUsd: 0 } });
    const beat = buildFees(extras);
    expect(beat?.hero).toBe("$4.16");
    expect(beat?.sentence).toBe("$4.16 in network fees.");
  });

  it("with fees at zero but failed attempts, only the attempts are told", () => {
    const extras = withWaveC(FKEY, { fees: { usd: 0, sol: 0, failedCount: 3, tipsUsd: 0 } });
    expect(buildFees(extras)?.sentence).toBe("3 failed attempts.");
  });

  it("says 1 failed attempt", () => {
    const extras = withWaveC(FKEY, { fees: { usd: 0.11, sol: 0.001, failedCount: 1, tipsUsd: 0 } });
    expect(buildFees(extras)?.sentence).toBe("1 failed attempt, $0.11 in fees.");
  });

  it("skips when there are no fees and no failed attempts, or no fees field", () => {
    expect(buildFees(withWaveC(FKEY, { fees: { usd: 0, sol: 0, failedCount: 0, tipsUsd: 0 } }))).toBeNull();
    expect(buildFees(withWaveC(FKEY, { fees: undefined }))).toBeNull();
    expect(buildFees(undefined)).toBeNull();
  });
});
