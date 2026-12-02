import { describe, expect, it } from "vitest";
import demoExtras from "@/fixtures/report/demo-extras.json";
import demoReport from "@/fixtures/report/demo-report.json";
import { reportExtrasSchema } from "@/lib/report/extras-schema";
import { reportSchema } from "@/lib/report/types";
import { slideExtrasSchema } from "@/lib/slides/extras";
import { toSlideViewModel } from "@/lib/slides/view-model";

describe("Report carries the slide extras", () => {
  it("reportExtrasSchema parses the demo extras exactly like slideExtrasSchema", () => {
    expect(reportExtrasSchema.parse(demoExtras)).toEqual(slideExtrasSchema.parse(demoExtras));
  });

  it("rejects the same bad input as the slides schema", () => {
    const bad = { ...demoExtras, totals: { ...demoExtras.totals, tokenCount: -1 } };
    expect(reportExtrasSchema.safeParse(bad).success).toBe(false);
    expect(slideExtrasSchema.safeParse(bad).success).toBe(false);
  });

  it("the plain demo report still validates (new fields are optional)", () => {
    expect(reportSchema.safeParse(demoReport).success).toBe(true);
  });

  it("toSlideViewModel reads extras from the Report when no second argument is given", () => {
    const folded = reportSchema.parse({ ...demoReport, extras: demoExtras });
    const a = toSlideViewModel(folded);
    const b = toSlideViewModel(reportSchema.parse(demoReport), slideExtrasSchema.parse(demoExtras));
    expect(a.metrics).toEqual(b.metrics);
    expect(a.slides.map((s) => s.key)).toEqual(b.slides.map((s) => s.key));
  });

  it("a hidden percentile section drops the percentile slide (D-023: a slide without data is skipped)", () => {
    const hidden = reportSchema.parse({
      ...demoReport,
      extras: { ...demoExtras, percentileBars: [] },
      sections: demoReport.sections.map((s) => (s.kind === "percentile" ? { ...s, hidden: true } : s)),
    });
    const vm = toSlideViewModel(hidden);
    expect(vm.slides.find((s) => s.key === "percentile")).toBeUndefined();
    // The visible demo keeps it, so the absence above comes from the hidden section.
    const shown = toSlideViewModel(reportSchema.parse({ ...demoReport, extras: demoExtras }));
    expect(shown.slides.some((s) => s.key === "percentile")).toBe(true);
  });
});
