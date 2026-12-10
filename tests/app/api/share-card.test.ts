import { describe, expect, it } from "vitest";
import demoExtras from "@/fixtures/report/demo-extras.json";
import demoReport from "@/fixtures/report/demo-report.json";
import { buildSharePayload } from "@/lib/api/share-card";
import { reportSchema } from "@/lib/report/types";

const base = reportSchema.parse(demoReport);
const pick = { id: "x", text: "You bought the top. Bold.", tone: "dry", priority: 1, isFallback: false, pool: "p" };

describe("buildSharePayload extras", () => {
  it("carries bestMoment text, percentile method and top token", () => {
    const report = reportSchema.parse({
      ...demoReport,
      extras: { ...demoExtras, totals: { ...demoExtras.totals, topToken: { symbol: "WIF", mint: "EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm" } } },
      bestMoment: pick,
      sections: demoReport.sections.map((s) => (s.kind === "percentile" ? { ...s, method: "placeholder" } : s)),
    });
    const p = buildSharePayload(report, 1);
    expect(p.bestMoment).toBe("You bought the top. Bold.");
    expect(p.percentileMethod).toBe("placeholder");
    // The label names the ranking (lib/report/consistency.ts): most swaps, the Top five's leader.
    // demo-extras also holds a WIF on another mint (a counterfactual), so the name carries its mint suffix (R4-07).
    expect(p.topToken).toEqual({ symbol: "WIF EKpQ", mint: "EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm", label: "Most traded" });
  });

  it("is null when the report has none of them", () => {
    const p = buildSharePayload(base, 1);
    expect(p.bestMoment).toBeNull();
    expect(p.topToken).toBeNull();
    expect(p.percentileMethod).toBeNull();
  });

  it("leaves a hidden percentile out of the payload", () => {
    const report = reportSchema.parse({
      ...demoReport,
      sections: demoReport.sections.map((s) => (s.kind === "percentile" ? { ...s, method: "placeholder", hidden: true } : s)),
    });
    const p = buildSharePayload(report, 1);
    expect(p.percentile).toBeUndefined();
    expect(p.percentileMethod).toBeNull();
  });
});
