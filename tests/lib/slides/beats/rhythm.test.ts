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
    expect(beat?.sentence).toBe("You traded on 6 days. Your busiest was December 1: 11 trades, about $641 moved, at its peak around 10 pm UTC.");
    expect(beat?.dots).toHaveLength(6);
    expect(beat?.dots[5]).toEqual({ date: "2026-12-01", swaps: 11 });
  });

  it("dots equal the active-day list (5FZf, 62 days) and the window is named", () => {
    const extras = withWaveC(W5FZF, { rhythm: { activeDays: consecutiveDays("2026-03-01", 62, 3), monthly: [{ month: "2026-03", swaps: 93 }] } });
    const beat = buildRhythm(extras);
    expect(beat?.hero).toBe("62");
    expect(beat?.dots).toHaveLength(62);
    expect(beat?.window).toBe("January 1 to November 13");
    expect(beat?.sentence).toContain("around 5 am UTC");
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

  describe("with the busiest-day screen in the deck (R1-07)", () => {
    // DNfu's cut report: 21 active days, January 1 to 21, busiest January 16 with 45 trades.
    const dnfu = withWaveC(W28K, {
      rhythm: { activeDays: consecutiveDays("2026-01-01", 21, 3), monthly: [{ month: "2026-01", swaps: 63 }] },
      busiest: { date: "2026-01-16", swaps: 45, volumeUsd: 101_000, busiestHourUtc: 2 },
    });

    it("never repeats the busiest day's facts", () => {
      const text = buildRhythm(dnfu, { busiestShown: true, windowDays: 21 })?.sentence ?? "";
      expect(text).not.toMatch(/busiest|January 16|45 trades|\$101K|02:00/);
    });
    it("says every day was a trading day when the window has no day off", () => {
      expect(buildRhythm(dnfu, { busiestShown: true, windowDays: 21 })?.sentence).toBe("You traded on all 21 days, not one day off.");
    });
    it("says N of M days, and the longest break when it is two days or more", () => {
      const gappy = withWaveC(W28K, {
        rhythm: {
          activeDays: consecutiveDays("2026-10-06", 3, 2),
          longestBreak: { days: 9, from: "2026-10-09", to: "2026-10-17" },
          monthly: [{ month: "2026-10", swaps: 6 }],
        },
      });
      expect(buildRhythm(gappy, { busiestShown: true, windowDays: 30 })?.sentence).toBe("You traded on 3 of 30 days. Your longest break was 9 days.");
    });
    it("falls back to the plain count when the window is unknown or smaller than the active days", () => {
      expect(buildRhythm(dnfu, { busiestShown: true })?.sentence).toBe("You traded on 21 days.");
      expect(buildRhythm(dnfu, { busiestShown: true, windowDays: 5 })?.sentence).toBe("You traded on 21 days.");
    });
    it("keeps the busiest day when no busiest screen is shown", () => {
      expect(buildRhythm(dnfu)?.sentence).toContain("Your busiest was January 16: 45 trades");
    });
  });

  it("states every hour in UTC, never as local time", () => {
    const extras = withWaveC(W28K, { rhythm: { activeDays: consecutiveDays("2026-10-06", 3, 2), monthly: [] } });
    const text = buildRhythm(extras)?.sentence ?? "";
    expect(text).toMatch(/\d{1,2} (am|pm) UTC|midnight UTC|noon UTC/);
    expect(text).not.toMatch(/local|your time/i);
  });
});
