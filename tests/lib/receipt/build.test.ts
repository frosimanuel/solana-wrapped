import { afterEach, describe, expect, it, vi } from "vitest";
import { buildReceipt } from "@/lib/receipt/build";
import { reconcileReport } from "@/lib/report/consistency";
import { ReceiptSchema } from "@/lib/receipt/types";
import { toSlideViewModel } from "@/lib/slides/view-model";
import { NO_FACT_SCREENS } from "@/lib/slides/deck-shape";
import { loadReport, MIHAO, WALLETS } from "./fixtures";

afterEach(() => {
  vi.useRealTimers();
});

describe("buildReceipt", () => {
  it.each(WALLETS)("%s: parses as receipt v1 and follows the deck's own order", (address) => {
    const report = loadReport(address);
    const receipt = buildReceipt(report, report.generatedAt);
    expect(ReceiptSchema.safeParse(receipt).success).toBe(true);
    expect(receipt.receipt).toBe(1);
    expect(receipt.address).toBe(report.address);
    // The utility screen states no fact, so it has no section (NO_FACT_SCREENS); every other screen does, in deck order.
    expect(receipt.sections.map((s) => s.key)).toEqual(toSlideViewModel(report).slides.map((s) => s.key).filter((k) => !NO_FACT_SCREENS.has(k)));
  });

  it.each(WALLETS)("%s: byte-stable, whatever the clock says", (address) => {
    const report = loadReport(address);
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-14T00:00:00Z"));
    const first = JSON.stringify(buildReceipt(report, report.generatedAt));
    vi.setSystemTime(new Date("2027-06-01T12:34:56Z"));
    const second = JSON.stringify(buildReceipt(structuredClone(report), report.generatedAt));
    expect(second).toBe(first);
  });

  it("generatedAt is the argument, never the clock", () => {
    const report = loadReport(MIHAO);
    expect(buildReceipt(report, "fixed").generatedAt).toBe("fixed");
  });

  it("coverage is the Report's, verbatim", () => {
    const report = loadReport(MIHAO);
    expect(buildReceipt(report, report.generatedAt).coverage).toEqual(report.coverage);
  });

  it("mihao: window ends on the truncation day, and the cut is named", () => {
    const report = loadReport(MIHAO);
    const { window } = buildReceipt(report, report.generatedAt);
    expect(window).toEqual({ from: "2026-01-01", to: "2026-11-13", label: "2026 so far", truncatedAt: "2026-11-13" });
  });

  it("every provenance block is the slide's own ProvenanceView", () => {
    const report = loadReport(MIHAO);
    const model = toSlideViewModel(report);
    const receipt = buildReceipt(report, report.generatedAt);
    receipt.sections.forEach((s, i) => {
      const slide = model.slides[i];
      expect(s.provenance.entries).toEqual(slide?.provenance.entries);
      expect(s.provenance.summary).toBe(slide?.provenance.summary);
    });
  });

  it("mihao: amounts carry the Report's own values and the series are its dated tables", () => {
    const report = loadReport(MIHAO);
    const receipt = buildReceipt(report, report.generatedAt);
    const byPath = new Map(receipt.amounts.map((a) => [a.path, a]));
    expect(byPath.get("extras.win.profitUsd")?.value).toBe(report.extras?.win?.profitUsd);
    expect(byPath.get("extras.win.profitUsd")?.section).toBe("trades");
    expect(byPath.get("extras.totals.volumeUsd")?.value).toBe(report.extras?.totals.volumeUsd);
    expect(receipt.series.map((s) => s.id)).toEqual(["activeDays", "solWeekly"]);
    // The SOL series is the deck's: reconciled to start on January 1, never on the lookback's late-December closes.
    const solPoints = receipt.series[1]?.points ?? [];
    expect(solPoints).toEqual(reconcileReport(report).extras?.solYear?.points);
    expect(solPoints[0]?.[0]).toBe("2026-01-07");
  });

  it("an absent value is dropped, never filled in", () => {
    const report = loadReport(MIHAO);
    if (report.extras === undefined) throw new Error("mihao has extras");
    const extras = { ...report.extras };
    delete extras.win;
    const receipt = buildReceipt({ ...report, extras }, report.generatedAt);
    expect(receipt.amounts.some((a) => a.path.startsWith("extras.win."))).toBe(false);
  });

  it("the rank stays out when the deck hides it", () => {
    for (const address of WALLETS) {
      const report = loadReport(address);
      const receipt = buildReceipt(report, report.generatedAt);
      const hasRankSlide = receipt.sections.some((s) => s.key === "percentile");
      expect(receipt.amounts.some((a) => a.path.startsWith("extras.percentileBars"))).toBe(hasRankSlide);
    }
  });

  it("a report without coverage says its gaps are unknown", () => {
    const report = { ...loadReport(MIHAO) };
    delete report.coverage;
    const receipt = buildReceipt(report, report.generatedAt);
    expect(receipt.coverage).toBeNull();
    expect(receipt.limits).toEqual([{ code: "coverageMissing", text: expect.stringMatching(/^This report/) }]);
  });
});
