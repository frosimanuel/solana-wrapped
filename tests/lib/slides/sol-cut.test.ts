import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { buildSharePayload } from "@/lib/api/share-card";
import { reportSchema, type Report } from "@/lib/report/types";
import { toSlideViewModel } from "@/lib/slides/view-model";

// R2, verified in code (lib/report/stages/sol-hold.ts, pipeline asOf = request time): in a report cut at the transaction
// cap, every sale after the cut is unseen, so its lot counts as still held and both "Your result" and "If you had kept
// the SOL instead" run it to today. The comparison is not a fact about the window shown, so a cut report never shows it.
const FKEY = "FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND";

function load(id: string): Report {
  return reportSchema.parse(JSON.parse(readFileSync(`fixtures/report/${id}.json`, "utf8")));
}

function cut(report: Report): Report {
  if (report.extras === undefined) throw new Error("fixture without extras");
  return { ...report, extras: { ...report.extras, coverage: { ...report.extras.coverage, truncatedAt: "2026-01-03" } } } as Report;
}

function whatIfSol(report: Report): unknown {
  const slide = toSlideViewModel(report).slides.find((s) => s.key === "what-if");
  if (slide === undefined || slide.key !== "what-if" || slide.data === null) return undefined;
  return slide.data.sol;
}

describe("the SOL comparison of a cut report", () => {
  const whole = load(FKEY);
  it("an uncut report keeps it (the fixture has a SOL story)", () => {
    expect(whole.extras?.solStory).toBeDefined();
    expect(whatIfSol(whole)).not.toBeNull();
  });
  it("a cut report shows no 'If you had kept the SOL instead' row", () => {
    expect(whatIfSol(cut(whole))).toBeNull();
  });
  it("and its share card carries no SOL moment", () => {
    expect(buildSharePayload(cut(whole), 1).moments?.sol).toBeUndefined();
  });
});
