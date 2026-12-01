import { describe, expect, it } from "vitest";
import demoExtras from "@/fixtures/report/demo-extras.json";
import demoReport from "@/fixtures/report/demo-report.json";
import { slideExtrasSchema } from "@/lib/slides/extras";
import { reportSchema } from "@/lib/report/types";

describe("demo fixtures", () => {
  it("the mock report conforms to the Report schema", () => {
    const parsed = reportSchema.safeParse(demoReport);
    expect(parsed.success).toBe(true);
  });

  it("the extras conform to the SlideExtras schema", () => {
    const parsed = slideExtrasSchema.safeParse(demoExtras);
    expect(parsed.success).toBe(true);
  });

  it("is clearly not a real wallet", () => {
    expect(demoReport.address.startsWith("Demo")).toBe(true);
  });
});
