import { describe, expect, it } from "vitest";
import { buildRhythm } from "@/lib/slides/beats/rhythm";
import { W28K, W5FZF, consecutiveDays, withWaveC } from "./beat-fixtures";

// Wave C values (the day list, streaks) are SYNTHETIC; totals, busiest day, hour and coverage are the real fixture's.
describe("buildRhythm", () => {
  it("28K7: 6 active days, busiest December 1 with 11 trades at 22:00 UTC", () => {
    const extras = withWaveC(W28K, {
      rhythm: {
        activeDays: [
          { date: "2026-10-06", swaps: 6 },
          { date: "2026-10-15", swaps: 4 },
          { date: "2026-11-10", swaps: 2 },
          { date: "2026-11-20", swaps: 1 },
          { date: "2026-11-28", swaps: 1 },
          { date: "2026-12-01", swaps: 11 },
        ],
        monthly: [
          { month: "2026-10", swaps: 10 },
          { month: "2026-11", swaps: 4 },
          { month: "2026-12", swaps: 11 },
        ],
      },
    });
    const beat = buildRhythm(extras);
    expect(beat?.hero).toBe("6");
    expect(beat?.sentence).toBe("You traded on 6 days. Your busiest was December 1: 11 trades, about $641 moved, at its peak around 22:00 UTC.");
    expect(beat?.dots).toHaveLength(6);
    expect(beat?.dots[5]).toEqual({ date: "2026-12-01", swaps: 11 });
  });

  it("dots equal the active-day list (5FZf, 62 days) and the window is named", () => {
    const extras = withWaveC(W5FZF, { rhythm: { activeDays: consecutiveDays("2026-03-01", 62, 3), monthly: [{ month: "2026-03", swaps: 93 }] } });
    const beat = buildRhythm(extras);
    expect(beat?.hero).toBe("62");
    expect(beat?.dots).toHaveLength(62);
    expect(beat?.window).toBe("January 1 to November 13");
    expect(beat?.sentence).toContain("05:00 UTC");
  });

  it("adds the streak and quiet-stretch lines only when the extras carry them", () => {
    const extras = withWaveC(W28K, {
      rhythm: {
        activeDays: consecutiveDays("2026-10-06", 3, 2),
        longestStreak: { days: 3, from: "2026-10-06", to: "2026-10-08" },
        longestBreak: { days: 9, from: "2026-10-09", to: "2026-10-17" },
        monthly: [{ month: "2026-10", swaps: 6 }],
      },
    });
    const beat = buildRhythm(extras);
    expect(beat?.streakLine).toBe("Longest streak: 3 days in a row, October 6 to October 8.");
    expect(beat?.breakLine).toBe("Longest quiet stretch: 9 days, October 9 to October 17.");
    const bare = buildRhythm(withWaveC(W28K, { rhythm: { activeDays: consecutiveDays("2026-10-06", 3, 2), monthly: [] } }));
    expect(bare?.streakLine).toBeNull();
    expect(bare?.breakLine).toBeNull();
  });

  it("skips with fewer than 2 active days, no rhythm, or no extras", () => {
    const one = withWaveC(W28K, { rhythm: { activeDays: consecutiveDays("2026-10-06", 1), monthly: [] } });
    expect(buildRhythm(one)).toBeNull();
    expect(buildRhythm(withWaveC(W28K, { rhythm: undefined }))).toBeNull();
    expect(buildRhythm(undefined)).toBeNull();
  });

  it("states every hour in UTC, never as local time", () => {
    const extras = withWaveC(W28K, { rhythm: { activeDays: consecutiveDays("2026-10-06", 3, 2), monthly: [] } });
    const text = buildRhythm(extras)?.sentence ?? "";
    expect(text).toMatch(/\d\d:00 UTC/);
    expect(text).not.toMatch(/local|your time/i);
  });
});
