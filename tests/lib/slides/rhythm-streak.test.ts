import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { reportSchema, type Report } from "@/lib/report/types";
import { toSlideViewModel, type RhythmData } from "@/lib/slides/view-model";

// R4b: on a short cut window every active day sat in one run, so "Longest streak: 3 days, Jan 1 to Jan 3" only repeated
// the hero ("3 days") and the calendar. A streak that holds every active day says nothing new, so the slide drops it.
const FKEY = "FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND";

function withRhythm(days: readonly string[], streak: { days: number; from: string; to: string }): Report {
  const report = reportSchema.parse(JSON.parse(readFileSync(`fixtures/report/${FKEY}.json`, "utf8")));
  if (report.extras === undefined) throw new Error("fixture without extras");
  const rhythm = { activeDays: days.map((date) => ({ date, swaps: 2 })), longestStreak: streak, monthly: [{ month: "2026-01", swaps: days.length * 2 }] };
  return { ...report, extras: { ...report.extras, rhythm } } as Report;
}

function rhythmData(report: Report): RhythmData | null {
  const slide = toSlideViewModel(report).slides.find((s) => s.key === "rhythm");
  if (slide === undefined || slide.key !== "rhythm") return null;
  return slide.data;
}

describe("the rhythm streak", () => {
  it("is dropped when it holds every active day", () => {
    const d = rhythmData(withRhythm(["2026-01-01", "2026-01-02", "2026-01-03"], { days: 3, from: "2026-01-01", to: "2026-01-03" }));
    expect(d?.activeDays).toBe(3);
    expect(d?.streak).toBeNull();
  });
  it("stays when there were active days outside it", () => {
    const d = rhythmData(withRhythm(["2026-01-01", "2026-01-02", "2026-01-03", "2026-01-09"], { days: 3, from: "2026-01-01", to: "2026-01-03" }));
    expect(d?.streak?.days).toBe(3);
  });
});
