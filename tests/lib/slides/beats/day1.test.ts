import { describe, expect, it } from "vitest";
import { buildDay1 } from "@/lib/slides/beats/day1";
import { FKEY, TARD_A, TARD_B, W28K, W5FZF, extrasOf, withWaveC } from "./beat-fixtures";

// Wave C values (first and last swap) are SYNTHETIC; mints and symbols are the real fixture's.
const ART = { symbol: "Art", mint: "J1cnn2hiyNiPLwxUeNe64AZb5prG62W1gyv85nv9zvMM" };

describe("buildDay1", () => {
  it("builds the hero, setup and sentence from the first swap (FKey, Art on Oct 2)", () => {
    const extras = withWaveC(FKEY, {
      firstSwap: { date: "2026-10-02", token: ART },
      lastSwap: { date: "2026-10-03", token: ART },
      coverage: { sharingOff: false, windowStart: "2026-10-02" },
    });
    const beat = buildDay1(extras);
    expect(beat).not.toBeNull();
    expect(beat?.hero).toBe("OCT 2");
    expect(beat?.setup).toBe("Your first trade came on...");
    expect(beat?.sentence).toBe("Your first trade of the year was ART. 1 day later you were still going.");
    expect(beat?.window).toBeNull();
  });

  it("tells a one-day wallet the same-day line", () => {
    const extras = withWaveC(FKEY, {
      firstSwap: { date: "2026-10-03", token: ART },
      lastSwap: { date: "2026-10-03", token: ART },
    });
    expect(buildDay1(extras)?.sentence).toBe("Your first trade of the year was ART. You made all of your trades that day.");
  });

  // FKey's re-baked extras carry a real first swap (Art, 2026-10-02) and last swap (2026-12-02): 61 days apart.
  it("FKey's real data builds the beat: first trade Art on Oct 2, 61 days before the last", () => {
    const beat = buildDay1(extrasOf(FKEY));
    expect(beat?.hero).toBe("OCT 2");
    expect(beat?.sentence).toBe("Your first trade of the year was ART. 61 days later you were still going.");
  });

  it("skips without a first swap, or when extras are missing (derived: FKey with firstSwap deleted)", () => {
    const noFirst = structuredClone(extrasOf(FKEY));
    delete noFirst.firstSwap;
    expect(buildDay1(noFirst)).toBeNull();
    expect(buildDay1(undefined)).toBeNull();
  });

  it("skips when the first swap is not in the report year", () => {
    const extras = withWaveC(FKEY, { firstSwap: { date: "2025-12-31", token: ART } });
    expect(buildDay1(extras)).toBeNull();
  });

  it("skips when the first swap is earlier than the data window (inconsistent)", () => {
    const extras = withWaveC(FKEY, {
      firstSwap: { date: "2026-09-01", token: ART },
      coverage: { sharingOff: false, windowStart: "2026-10-02" },
    });
    expect(buildDay1(extras)).toBeNull();
  });

  it("names the window when the history was cut (5FZf, to November 13)", () => {
    const extras = withWaveC(W5FZF, { firstSwap: { date: "2026-03-04", token: { symbol: "PLTR", mint: "2yfYzpFxvVUHmke4dgxereN24V4BNwEPjnRscs6dpump" } } });
    const beat = buildDay1(extras);
    expect(beat?.hero).toBe("MAR 4");
    expect(beat?.window).toBe("January 1 to November 13");
  });

  it("tells the two TARD tokens of 28K7 apart", () => {
    const extras = withWaveC(W28K, { firstSwap: { date: "2026-10-06", token: TARD_B } });
    expect(extras.totals.topToken?.mint).toBe(TARD_A.mint);
    expect(buildDay1(extras)?.sentence).toContain("T*RD 8GXB");
  });

  it("does not use a local-time wording", () => {
    const extras = withWaveC(FKEY, { firstSwap: { date: "2026-10-02", token: ART } });
    expect(buildDay1(extras)?.sentence).not.toMatch(/local|your time/i);
  });
});
