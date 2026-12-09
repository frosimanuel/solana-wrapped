import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { reportSchema, type Report } from "@/lib/report/types";
import { toSlideViewModel, type SlideView } from "@/lib/slides/view-model";

// An old stored report drew SOL weekly from December 24 (28K7: Dec 24, Dec 31, Jan 7, ...). reconcileReport starts the
// year on the first point on or after January 1, here January 7. The screen must then say January 7 everywhere: the
// footnote, the Method window, the from line, and the % move computed from that day's price.
const A28K = "28K7hJPL1KQx1ioTa2tUwA5Kzie9C5dCkFTDTuMYRV8K";

function load(): Report {
  return reportSchema.parse(JSON.parse(readFileSync(`fixtures/report/${A28K}.json`, "utf8")) as unknown);
}

type SolYearView = Extract<SlideView, { key: "solyear" }>;

function solYear(report: Report): SolYearView {
  const slide = toSlideViewModel(report).slides.find((s): s is SolYearView => s.key === "solyear");
  if (slide === undefined || slide.data === null) throw new Error("no SOL's year screen");
  return slide;
}

function pctMove(from: number, to: number): number {
  return Math.round((Math.abs(to - from) / from) * 100);
}

describe("SOL's year on a report with no January 1 point", () => {
  const report = load();
  const points = report.extras?.solYear?.points ?? [];
  const jan7 = points.find(([d]) => d >= "2026-01-01");
  const last = report.extras?.solYear?.last;

  it("the fixture is the shape this guards: weekly points from December, the first in-year one on January 7", () => {
    expect(points[0]?.[0]).toBe("2025-12-24");
    expect(points.some(([d]) => d === "2026-01-01")).toBe(false);
    expect(jan7?.[0]).toBe("2026-01-07");
  });

  it("the footnote names the start the screen used, never January 1", () => {
    const view = solYear(report);
    expect(view.source).toContain("Window: January 7 to");
    expect(view.source).not.toContain("January 1");
  });

  it("the Method window for SOL's price says the same start", () => {
    const view = solYear(report);
    const sol = view.provenance.entries.find((e) => e.endpoint === "coins/solana/market_chart/range");
    expect(sol?.window).toMatch(/^Jan 7 to /);
  });

  it("the from line and the % move both read from January 7", () => {
    const view = solYear(report);
    if (jan7 === undefined || last === undefined || view.data === null) throw new Error("fixture changed");
    expect(view.data.from).toMatch(/ on Jan 7$/);
    expect(view.data.from).toContain(`$${Math.round(jan7[1])}`);
    const pct = pctMove(jan7[1], last.usd);
    expect(view.data.changeLine).toBe(`SOL fell ${pct}%`);
    expect(view.hero?.text).toBe(`DOWN ${pct}%`);
  });

  it("a report whose SOL year starts on January 1 keeps the plain January 1 window", () => {
    const extras = report.extras;
    const year = extras?.solYear;
    if (extras === undefined || year === undefined) throw new Error("fixture changed");
    const inYear = year.points.filter(([d]) => d >= "2026-01-01");
    const fromJan1: Report = {
      ...report,
      extras: { ...extras, solYear: { ...year, first: { date: "2026-01-01", usd: 125 }, points: [["2026-01-01", 125], ...inYear] } },
    };
    const view = solYear(fromJan1);
    expect(view.source).toContain("Window: January 1 to");
    expect(view.data?.from).toMatch(/ on Jan 1$/);
  });
});
