import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { reportSchema, type Report } from "@/lib/report/types";
import { toSlideViewModel } from "@/lib/slides/view-model";

// R4b: a wallet cut at the transaction cap still opened on "Your year" and "One sale this year still stings", though the
// deck covers only January 1 to the cut day. The opener names what it covers: no "year" on a cut report's slide 1.
const FKEY = "FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND";

function load(id: string): Report {
  return reportSchema.parse(JSON.parse(readFileSync(`fixtures/report/${id}.json`, "utf8")));
}

function cut(report: Report): Report {
  if (report.extras === undefined) throw new Error("fixture without extras");
  return { ...report, extras: { ...report.extras, coverage: { ...report.extras.coverage, truncatedAt: "2026-01-21" } } } as Report;
}

function introWords(report: Report): string {
  const slide = toSlideViewModel(report).slides.find((s) => s.key === "intro");
  if (slide === undefined || slide.key !== "intro" || slide.data === null) throw new Error("no intro");
  return [slide.label, slide.headline, slide.setup, slide.data.teaser, slide.data.hook?.before ?? "", slide.data.period].join(" | ");
}

describe("slide 1 of a cut report", () => {
  const whole = load(FKEY);
  it("an uncut report opens on the year", () => {
    expect(introWords(whole)).toMatch(/year/i);
  });
  it("a cut report never says 'year' on slide 1 and names its window", () => {
    const words = introWords(cut(whole));
    expect(words).not.toMatch(/year/i);
    expect(words).toContain("January 1 to January 21");
  });
});
