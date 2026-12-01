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

  it("a hidden percentile section leaves the percentile slide empty", () => {
    const hidden = reportSchema.parse({
      ...demoReport,
      extras: { ...demoExtras, percentileBars: [] },
      sections: demoReport.sections.map((s) => (s.kind === "percentile" ? { ...s, hidden: true } : s)),
    });
    const vm = toSlideViewModel(hidden);
    const slide = vm.slides.find((s) => s.key === "percentile");
    expect(slide?.key === "percentile" && slide.data).toBeNull();
  });
});
