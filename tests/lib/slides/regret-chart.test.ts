import { describe, expect, it } from "vitest";
import mihaoJson from "@/fixtures/report/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ.json";
import type { RegretSeries } from "@/lib/report/extras-schema";
import { buildRegretSeries, counterfactualWindowEnd } from "@/lib/report/regret-series";
import { reportSchema } from "@/lib/report/types";
import { regretChartFor, seriesMatchesCounterfactual, type StoredCounterfactual } from "@/lib/slides/regret-chart";

const MINT = "Mint1111111111111111111111111111111111111111";

function missedCf(over: Partial<StoredCounterfactual> = {}): StoredCounterfactual {
  return {
    kind: "missed",
    token: { symbol: "TEST", mint: MINT },
    soldAt: "2026-11-10",
    priced: true,
    peakAt: "2026-11-15",
    multiple: 4,
    missedUsd: 300,
    ...over,
  } as StoredCounterfactual;
}

function dodgedCf(over: Partial<StoredCounterfactual> = {}): StoredCounterfactual {
  return {
    kind: "dodged",
    token: { symbol: "TEST", mint: MINT },
    soldAt: "2026-10-06",
    priced: true,
    lowAt: "2026-10-12",
    dropPct: 75,
    salePriceUsd: 2,
    savedUsd: 100,
    ...over,
  } as StoredCounterfactual;
}

/** Sale on Nov 10 at $1; closes 1..4 before, a 4x peak on Nov 15, lower after. */
function missedSeries(over: Partial<RegretSeries> = {}): RegretSeries {
  const closes: Array<[string, number]> = [
    ["2026-11-05", 0.8],
    ["2026-11-06", 0.9],
    ["2026-11-08", 1.1],
    ["2026-11-09", 1.0],
    ["2026-11-10", 1.6],
    ["2026-11-12", 2.5],
    ["2026-11-15", 4.0],
    ["2026-11-20", 3.0],
  ];
  return {
    kind: "missed",
    mint: MINT,
    symbol: "TEST",
    pool: null,
    coinId: null,
    currency: "usd",
    source: "coingecko-onchain-ohlcv-day",
    saleDate: "2026-11-10",
    peakDate: "2026-11-15",
    windowEnd: "2026-12-03",
    closes,
    fetchedAt: "2026-12-15T00:00:00.000Z",
    ...over,
  };
}

function dodgedSeries(over: Partial<RegretSeries> = {}): RegretSeries {
  return {
    ...missedSeries(),
    kind: "dodged",
    saleDate: "2026-10-06",
    peakDate: "2026-10-12",
    windowEnd: "2026-11-05",
    closes: [
      ["2026-10-01", 1.5],
      ["2026-10-03", 1.8],
      ["2026-10-04", 2.2],
      ["2026-10-06", 1.9],
      ["2026-10-08", 1.2],
      ["2026-10-12", 0.5],
      ["2026-10-20", 0.7],
    ],
    ...over,
  };
}

describe("seriesMatchesCounterfactual (the honesty guard)", () => {
  it("missed: passes when the highest window close falls on peakAt; the multiple is unchecked without a stored sale price", () => {
    const r = seriesMatchesCounterfactual(missedSeries(), missedCf());
    expect(r.ok).toBe(true);
    expect(r.passed).toEqual(["mint", "sale-date", "kind", "peak-day"]);
    expect(r.multipleUnchecked).toBe(true);
  });

  it("missed: checks the multiple within 0.5% when the sale price is stored", () => {
    expect(seriesMatchesCounterfactual(missedSeries({ salePriceUsd: 1 }), missedCf()).passed).toContain("multiple");
    expect(seriesMatchesCounterfactual(missedSeries({ salePriceUsd: 1.004 }), missedCf()).ok).toBe(true);
    const off = seriesMatchesCounterfactual(missedSeries({ salePriceUsd: 1.01 }), missedCf());
    expect(off).toMatchObject({ ok: false, failed: "multiple" });
  });

  it("missed: a tampered close that moves the peak fails the peak-day check", () => {
    const tampered = missedSeries();
    const closes = tampered.closes.map(([d, c]) => [d, d === "2026-11-12" ? 9 : c] as [string, number]);
    expect(seriesMatchesCounterfactual({ ...tampered, closes }, missedCf())).toMatchObject({ ok: false, failed: "peak-day" });
  });

  it("missed: a thin day (under the volume floor) cannot be the peak, as in the counterfactual", () => {
    const closes = missedSeries().closes.map(([d, c]) => [d, d === "2026-11-12" ? 9 : c] as [string, number]);
    expect(seriesMatchesCounterfactual(missedSeries({ closes, thinDays: ["2026-11-12"] }), missedCf()).ok).toBe(true);
  });

  it("missed: a peak beyond 30 days after the sale is outside the window", () => {
    const closes: Array<[string, number]> = [...missedSeries().closes, ["2026-12-11", 99]];
    expect(seriesMatchesCounterfactual(missedSeries({ closes, windowEnd: "2026-12-20" }), missedCf()).ok).toBe(true);
  });

  it("rejects another token, another sale day or another kind", () => {
    expect(seriesMatchesCounterfactual(missedSeries({ mint: "Other" }), missedCf()).failed).toBe("mint");
    expect(seriesMatchesCounterfactual(missedSeries({ saleDate: "2026-11-09" }), missedCf()).failed).toBe("sale-date");
    expect(seriesMatchesCounterfactual(missedSeries(), dodgedCf({ soldAt: "2026-11-10" })).failed).toBe("kind");
  });

  it("dodged: the lowest window close falls on lowAt and matches the drop within 0.5%", () => {
    expect(seriesMatchesCounterfactual(dodgedSeries(), dodgedCf())).toMatchObject({ ok: true, failed: null });
    expect(seriesMatchesCounterfactual(dodgedSeries(), dodgedCf({ dropPct: 70 }))).toMatchObject({ ok: false, failed: "drop" });
    expect(seriesMatchesCounterfactual(dodgedSeries(), dodgedCf({ lowAt: "2026-10-08" }))).toMatchObject({ ok: false, failed: "low-day" });
  });

  it("dodged, stopped trading: no window candle and a death day on or before the sale", () => {
    const stopped = dodgedSeries({ peakDate: null, closes: [["2026-10-01", 1.5], ["2026-10-06", 1.9]] });
    const cf = dodgedCf({ lowAt: undefined, dropPct: undefined, diedAt: "2026-10-06" });
    expect(seriesMatchesCounterfactual(stopped, cf)).toMatchObject({ ok: true, passed: ["mint", "sale-date", "kind", "stopped-trading"] });
    const traded = dodgedSeries({ peakDate: null });
    expect(seriesMatchesCounterfactual(traded, cf)).toMatchObject({ ok: false, failed: "stopped-trading" });
  });
});

describe("regretChartFor", () => {
  it("draws the closes before the sale, the sale at its own price (peak / multiple), and the closes through the peak", () => {
    const chart = regretChartFor({ counterfactuals: [missedCf()], regretSeries: missedSeries() });
    expect(chart).not.toBeNull();
    expect(chart?.points.map((p) => p.date)).toEqual(["2026-11-05", "2026-11-06", "2026-11-08", "2026-11-09", "2026-11-10", "2026-11-12", "2026-11-15"]);
    expect(chart?.saleIndex).toBe(4);
    expect(chart?.points[4]?.close).toBe(1); // 4.0 / 4, not the sale day's close of 1.6
    expect(chart?.peakIndex).toBe(6);
    expect(chart?.direction).toBe("up");
  });

  it("uses the stored sale price when the series carries one", () => {
    const chart = regretChartFor({ counterfactuals: [missedCf()], regretSeries: missedSeries({ salePriceUsd: 1.002 }) });
    expect(chart?.points[chart.saleIndex]?.close).toBe(1.002);
  });

  it("a tampered series yields no chart", () => {
    const closes = missedSeries().closes.map(([d, c]) => [d, d === "2026-11-12" ? 7 : c] as [string, number]);
    expect(regretChartFor({ counterfactuals: [missedCf()], regretSeries: missedSeries({ closes }) })).toBeNull();
    expect(regretChartFor({ counterfactuals: [missedCf()], regretSeries: missedSeries({ peakDate: "2026-11-12" }) })).toBeNull();
  });

  it("no series, no matching counterfactual, or fewer than 5 points: no chart", () => {
    expect(regretChartFor({ counterfactuals: [missedCf()] })).toBeNull();
    expect(regretChartFor(undefined)).toBeNull();
    expect(regretChartFor({ counterfactuals: [missedCf({ priced: false })], regretSeries: missedSeries() })).toBeNull();
    const short = missedSeries({ closes: [["2026-11-09", 1], ["2026-11-12", 2], ["2026-11-15", 4]] });
    expect(regretChartFor({ counterfactuals: [missedCf()], regretSeries: short })).toBeNull();
  });

  it("dodged: the ghost falls to the low", () => {
    const chart = regretChartFor({ counterfactuals: [dodgedCf()], regretSeries: dodgedSeries() });
    expect(chart?.direction).toBe("down");
    expect(chart?.points[chart.saleIndex]?.close).toBe(2);
    expect(chart?.points[chart.peakIndex ?? -1]?.date).toBe("2026-10-12");
  });

  it("the baked mihao fixture: guard passes and the chart ends on Nov 15 at 12x the sale price", () => {
    const report = reportSchema.parse(mihaoJson);
    const series = report.extras?.regretSeries;
    expect(series).toBeDefined();
    const chart = regretChartFor(report.extras);
    expect(chart).not.toBeNull();
    if (chart === null || chart.peakIndex === null) return;
    expect(chart.peakDate).toBe("2026-11-15");
    expect(chart.saleDate).toBe("2026-11-10");
    const ratio = (chart.points[chart.peakIndex]?.close ?? 0) / (chart.points[chart.saleIndex]?.close ?? 1);
    const cf = report.extras?.counterfactuals.find((c) => c.token.mint === series?.mint && c.soldAt === "2026-11-10");
    expect(ratio).toBeCloseTo(cf?.multiple ?? 0, 9);
  });
});

describe("buildRegretSeries", () => {
  it("keeps sale-10 days through the window end, sorted, and lists thin window days", () => {
    const s = buildRegretSeries({
      kind: "missed",
      mint: MINT,
      symbol: "TEST",
      coinId: null,
      saleDate: "2026-11-10",
      peakDate: "2026-11-15",
      asOfDay: "2026-11-20",
      candles: [
        { day: "2026-11-15", close: 4, volumeUsd: 5000 },
        { day: "2026-10-30", close: 0.5, volumeUsd: 5000 },
        { day: "2026-10-31", close: 0.6, volumeUsd: 5000 },
        { day: "2026-11-12", close: 2, volumeUsd: 20 },
        { day: "2026-11-20", close: 3, volumeUsd: 5000 },
        { day: "2026-11-11", close: 0, volumeUsd: 5000 },
      ],
      fetchedAt: "t",
    });
    expect(s.windowEnd).toBe("2026-11-19");
    expect(s.closes).toEqual([
      ["2026-10-31", 0.6],
      ["2026-11-12", 2],
      ["2026-11-15", 4],
    ]);
    expect(s.thinDays).toEqual(["2026-11-12"]);
    expect(s.salePriceUsd).toBeUndefined();
  });

  it("window end follows buildWindow: 30 days when complete, else the day before the report", () => {
    expect(counterfactualWindowEnd("2026-10-01", "2026-12-04")).toBe("2026-10-31");
    expect(counterfactualWindowEnd("2026-11-10", "2026-12-04")).toBe("2026-12-03");
  });
});
