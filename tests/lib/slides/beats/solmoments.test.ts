import { describe, expect, it } from "vitest";
import { buildSolMoments } from "@/lib/slides/beats/solmoments";
import { FKEY, W5FZF, consecutiveDays, extrasOf, withWaveC } from "./beat-fixtures";

// solYear and rhythm are SYNTHETIC.
const YEAR = {
  first: { date: "2026-10-01", usd: 120 },
  last: { date: "2026-10-20", usd: 80 },
  high: { date: "2026-10-02", usd: 150 },
  low: { date: "2026-10-10", usd: 60 },
  worstDay: { date: "2026-10-03", pct: -12.4 },
  points: [["2026-10-01", 120], ["2026-10-20", 80]] as [string, number][],
  windowEnd: "2026-10-20",
};

describe("buildSolMoments", () => {
  it("lists the high, the low and the worst day, and whether you traded that day", () => {
    const extras = withWaveC(FKEY, { solYear: YEAR, rhythm: { activeDays: consecutiveDays("2026-10-02", 2, 3), monthly: [{ month: "2026-10", swaps: 6 }] } });
    const beat = buildSolMoments(extras);
    expect(beat?.setup).toBe("SOL had some days.");
    expect(beat?.moments.map((m) => m.kind)).toEqual(["high", "low", "worst"]);
    expect(beat?.moments[0]).toMatchObject({ kind: "high", line: "SOL's high: $150 on October 2. You traded that day.", traded: true });
    expect(beat?.moments[1]).toMatchObject({ kind: "low", line: "SOL's low: $60 on October 10. You did not trade that day.", traded: false });
    expect(beat?.moments[2]).toMatchObject({ kind: "worst", line: "SOL's worst day: October 3, down 12%. You traded that day.", traded: true });
    expect(beat?.hero).toBe("-12%");
  });

  it("leaves out the 'did you trade' clause when the day list is missing (never guesses; derived: FKey with rhythm deleted)", () => {
    // The real FKey fixture now carries rhythm, so the missing-list branch needs a named mutation.
    const extras = structuredClone(withWaveC(FKEY, { solYear: YEAR }));
    delete extras.rhythm;
    const beat = buildSolMoments(extras);
    expect(beat?.moments.every((m) => m.traded === null)).toBe(true);
    expect(beat?.moments[0]?.line).toBe("SOL's high: $150 on October 2.");
  });

  it("says nothing about trading on a day before the wallet's first trade (R4a: a newcomer got 'You did not trade that day' three times)", () => {
    const extras = withWaveC(FKEY, { solYear: YEAR, rhythm: { activeDays: consecutiveDays("2026-10-08", 2, 3), monthly: [] } });
    const beat = buildSolMoments(extras);
    // High Oct 2 and worst day Oct 3 come before the first trade (Oct 8): no clause. Low Oct 10 is after it.
    expect(beat?.moments[0]).toMatchObject({ line: "SOL's high: $150 on October 2.", traded: null });
    expect(beat?.moments[1]).toMatchObject({ line: "SOL's low: $60 on October 10. You did not trade that day.", traded: false });
    expect(beat?.moments[2]).toMatchObject({ line: "SOL's worst day: October 3, down 12%.", traded: null });
  });

  it("does not claim 'you did not trade' for a day before the data window", () => {
    const extras = withWaveC(FKEY, {
      solYear: YEAR,
      rhythm: { activeDays: consecutiveDays("2026-10-05", 2, 3), monthly: [] },
      coverage: { sharingOff: false, windowStart: "2026-10-05" },
    });
    const beat = buildSolMoments(extras);
    expect(beat?.moments[0]?.traded).toBeNull();
  });

  it("drops the worst-day row when SOL never fell in a day", () => {
    const extras = withWaveC(FKEY, { solYear: { ...YEAR, worstDay: { date: "2026-10-03", pct: 0 } } });
    const beat = buildSolMoments(extras);
    expect(beat?.moments.map((m) => m.kind)).toEqual(["high", "low"]);
    expect(beat?.hero).toBe(`$150`);
  });

  it("skips when the high and low are the same price, or there is no solYear", () => {
    expect(buildSolMoments(withWaveC(FKEY, { solYear: { ...YEAR, low: { date: "2026-10-02", usd: 150 } } }))).toBeNull();
    // Derived: the real FKey fixture now carries solYear, so delete it.
    const noSolYear = structuredClone(extrasOf(FKEY));
    delete noSolYear.solYear;
    expect(buildSolMoments(noSolYear)).toBeNull();
    expect(buildSolMoments(undefined)).toBeNull();
  });

  it("names the window when the history was cut (5FZf)", () => {
    const extras = withWaveC(W5FZF, { solYear: { ...YEAR, windowEnd: "2026-11-13" } });
    expect(buildSolMoments(extras)?.window).toBe("January 1 to November 13");
  });
});
