import { describe, expect, it } from "vitest";
import { buildBusiest } from "@/lib/slides/beats/busiest";
import { friendlyUtcHour } from "@/lib/slides/beats/shared";
import { FKEY, TARD_A, TARD_B, W28K, W5FZF, extrasOf, withWaveC } from "./beat-fixtures";

describe("buildBusiest", () => {
  it("5FZf: 94 trades on November 1, hour in UTC, window named (real fixture values)", () => {
    const beat = buildBusiest(extrasOf(W5FZF));
    expect(beat?.hero).toBe("94 trades");
    // R2-14: the date, count and hour are on screen above; the sentence says only the dollars.
    expect(beat?.sentence).toBe("About $10,629 moved that day.");
    expect(beat?.hourLabel).toBe("around 5 am UTC");
    // Baked before Dec 9: its busiest.topToken is the year's top by dollars, not the day's, so it is never shown.
    expect(beat?.topToken).toBeNull();
    expect(beat?.window).toBe("January 1 to November 13");
  });

  it("28K7: 11 trades on December 1, peak at 22:00 UTC, no window", () => {
    const beat = buildBusiest(extrasOf(W28K));
    expect(beat?.hero).toBe("11 trades");
    expect(beat?.sentence).toBe("About $641 moved that day.");
    expect(beat?.hourLabel).toBe("around 10 pm UTC");
    expect(beat?.window).toBeNull();
  });

  it("FKey: 10 trades on December 2, around 8 pm UTC", () => {
    const beat = buildBusiest(extrasOf(FKEY));
    expect(beat?.sentence).toBe("About $284 moved that day.");
    expect(beat?.hourLabel).toBe("around 8 pm UTC");
  });

  it("never writes a local-time wording for the hour", () => {
    const beat = buildBusiest(extrasOf(W5FZF));
    expect(beat?.sentence).not.toMatch(/local|your time|night|morning/i);
    expect(beat?.hourLabel).toBe("around 5 am UTC");
  });

  it("R2-14: the sentence never repeats the day or the hour the date line shows", () => {
    for (const fixture of [W5FZF, W28K, FKEY]) {
      const beat = buildBusiest(extrasOf(fixture));
      expect(beat?.sentence).not.toMatch(/UTC|January|February|March|April|May|June|July|August|September|October|November|December/);
      expect(beat?.sentence).not.toContain("trades");
    }
  });

  it("skips when no day stood out (under 3 swaps) or there is no busiest day", () => {
    const quiet = withWaveC(FKEY, { busiest: { date: "2026-10-03", swaps: 2, volumeUsd: 10, busiestHourUtc: 1 } });
    expect(buildBusiest(quiet)).toBeNull();
    expect(buildBusiest({ ...extrasOf(FKEY), busiest: undefined })).toBeNull();
    expect(buildBusiest(undefined)).toBeNull();
  });

  it("drops the dollar part when the day has no priced volume instead of writing $0", () => {
    const extras = withWaveC(FKEY, { busiest: { date: "2026-10-03", swaps: 7, volumeUsd: 0, busiestHourUtc: 13 } });
    const beat = buildBusiest(extras);
    expect(beat?.sentence).toBe("");
    expect(beat?.hourLabel).toBe("around 1 pm UTC");
  });

  it("tells the two TARD tokens of 28K7 apart in the day's top-token line", () => {
    const base = extrasOf(W28K);
    if (base?.busiest === undefined) throw new Error("no busiest day");
    const extras = withWaveC(W28K, {
      topTokens: [
        { token: TARD_A, swaps: 20 },
        { token: TARD_B, swaps: 8 },
        { token: { symbol: "PlagueNut", mint: "FDnHSGvksz3VMn6nvT5jFh1JWyiPrAZf4rRLwwKvpump" }, swaps: 3 },
      ],
      busiest: { ...base.busiest, dayTopToken: TARD_A },
    });
    expect(buildBusiest(extras)?.topToken).toBe("T*RD EB8y");
  });

  it("reads only the day's own leader (dayTopToken), never the legacy year-wide topToken", () => {
    const base = extrasOf(FKEY);
    if (base?.busiest === undefined) throw new Error("no busiest day");
    const legacy = withWaveC(FKEY, { busiest: { ...base.busiest, topToken: { symbol: "Art", mint: "J1cnn2hiyNiPLwxUeNe64AZb5prG62W1gyv85nv9zvMM" }, dayTopToken: undefined } });
    expect(buildBusiest(legacy)?.topToken).toBeNull();
  });
});

describe("friendlyUtcHour (R2-14)", () => {
  it("says the hour as people say it, always UTC", () => {
    expect(friendlyUtcHour(0)).toBe("midnight UTC");
    expect(friendlyUtcHour(5)).toBe("5 am UTC");
    expect(friendlyUtcHour(11)).toBe("11 am UTC");
    expect(friendlyUtcHour(12)).toBe("noon UTC");
    expect(friendlyUtcHour(13)).toBe("1 pm UTC");
    expect(friendlyUtcHour(23)).toBe("11 pm UTC");
  });
});
