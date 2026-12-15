import { describe, expect, it } from "vitest";
import { USDC_MINT } from "@/lib/report/pricing/constants";
import { priceAndMeasure } from "@/lib/report/pricing";
import { addDays } from "@/lib/report/pricing/dates";
import type { DailySeries, PnlEvent, SwapEvent } from "@/lib/report/pricing/types";
import { regretSeriesFromPricing } from "@/lib/report/regret-series";
import { assembleReport, type AssembleInput } from "@/lib/report/stages/assemble";
import type { FetchState, MetricsState } from "@/lib/report/stages/pipeline";
import { summarize } from "@/lib/report/stages/summarize";
import { seriesMatchesCounterfactual } from "@/lib/slides/regret-chart";
import { makeSeries, unix } from "../pricing/helpers";

const MINT = "RegretTestMint1111111111111111111111111111111";
const ASOF = new Date("2026-12-01T12:00:00Z");
const SALE = "2026-10-20";
const SALE_PRICE = 0.1;
const PEAK_DAY = "2026-10-25";

// Ten days before the sale at about the sale price, then a climb to a 5x peak on PEAK_DAY, then a slide.
function missedSeries(): DailySeries {
  const entries: [string, number, number | null][] = [];
  for (let d = addDays(SALE, -12); d <= addDays(SALE, 30); d = addDays(d, 1)) {
    let close = 0.09;
    if (d > SALE) close = d <= PEAK_DAY ? 0.1 + (0.4 * (Date.parse(d) - Date.parse(SALE))) / (Date.parse(PEAK_DAY) - Date.parse(SALE)) : 0.2;
    entries.push([d, close, 5000]);
  }
  return { ...makeSeries(MINT, entries), coingeckoCoinId: "regret-coin" };
}

function swap(sig: string, iso: string, side: "buy" | "sell", qty: number, usd: number): SwapEvent {
  const token = { mint: MINT, amount: qty, decimals: 6 };
  const cash = { mint: USDC_MINT, amount: usd, decimals: 6 };
  return { kind: "swap", signature: sig, blockTime: unix(iso), feeLamports: 0, legOut: side === "buy" ? cash : token, legIn: side === "buy" ? token : cash };
}

const events: PnlEvent[] = [
  swap("b", `${SALE}T08:00:00Z`, "buy", 2_000_000, 2_000_000 * 0.05),
  swap("s", `${SALE}T14:00:00Z`, "sell", 2_000_000, 2_000_000 * SALE_PRICE),
];

function pricedWith(series: DailySeries) {
  const map = new Map([[series.mint, series]]);
  const p = priceAndMeasure(events, { sol: null, series: map, currentPrices: new Map() }, ASOF);
  return { p, map };
}

describe("regretSeriesFromPricing", () => {
  it("builds the lead missed sale's series with the sale price, and the guard checks the multiple", () => {
    const { p, map } = pricedWith(missedSeries());
    expect(p.counterfactuals.headline?.kind).toBe("missed");
    const rs = regretSeriesFromPricing({ headline: p.counterfactuals.headline, series: map, sol: null, symbol: "RGT", asOfDay: "2026-12-01", fetchedAt: ASOF.toISOString() });
    expect(rs).not.toBeNull();
    expect(rs?.peakDate).toBe(PEAK_DAY);
    expect(rs?.coinId).toBe("regret-coin");
    expect(rs?.salePriceUsd).toBeCloseTo(SALE_PRICE, 10);
    expect(rs?.closes[0]?.[0]).toBe(addDays(SALE, -10));
    const summary = summarize({ events: [], ledger: p.ledger, counterfactuals: p.counterfactuals, sol: null, series: map, graveyard: [], asOf: p.asOf });
    const row = summary.counterfactuals[0];
    const stored = { kind: row?.kind as "missed", token: { symbol: "RGT", mint: MINT }, soldAt: row?.soldAt as string, peakAt: row?.peakAt ?? undefined, multiple: row?.multiple ?? undefined, priced: true };
    const guard = seriesMatchesCounterfactual(rs as NonNullable<typeof rs>, stored);
    expect(guard.ok).toBe(true);
    expect(guard.passed).toContain("multiple");
    expect(guard.multipleUnchecked).toBe(false);
  });

  it("is null without a headline and when the headline's mint has no series", () => {
    const { p, map } = pricedWith(missedSeries());
    const base = { sol: null, symbol: "RGT", asOfDay: "2026-12-01", fetchedAt: ASOF.toISOString() };
    expect(regretSeriesFromPricing({ ...base, headline: null, series: map })).toBeNull();
    expect(regretSeriesFromPricing({ ...base, headline: p.counterfactuals.headline, series: new Map() })).toBeNull();
  });
});

describe("assemble carries the live regret series", () => {
  const fetchState: FetchState = {
    from: 1767225600, to: 1796100000, monthIndex: 12, kept: 10, truncated: false, windowEnd: 1796100000, lastBlockTime: 1796100000,
    months: [], monthsFromCache: 0, monthsFetched: 12, parsedEventsCalls: 1, unlabeledMonths: 0, malformed: 0, droppedDust: 0, droppedUntouched: 0, complete: true,
  };
  const metrics: MetricsState = { symbols: { [MINT]: "RGT" }, bars: [], sampleAvailable: false, deadPercent: 0, percentile: null };

  function extrasOf(withSeries: boolean, tamper = false) {
    const { p, map } = pricedWith(missedSeries());
    const summary = summarize({ events: [], ledger: p.ledger, counterfactuals: p.counterfactuals, sol: null, series: map, graveyard: [], asOf: p.asOf });
    const rs = regretSeriesFromPricing({ headline: p.counterfactuals.headline, series: map, sol: null, symbol: MINT, asOfDay: "2026-12-01", fetchedAt: ASOF.toISOString() });
    const series = tamper && rs !== null ? { ...rs, salePriceUsd: (rs.salePriceUsd ?? 1) * 2 } : rs;
    const input: AssembleInput = {
      address: "28K7hJPL1KQx1ioTa2tUwA5Kzie9C5dCkFTDTuMYRV8K", generatedAt: "2026-12-01T12:00:00Z", fetch: fetchState,
      summary: withSeries && series !== null ? { ...summary, regretSeries: series } : summary, metrics,
      pricing: { requested: 1, priced: 1, failed: 0, budgetHit: false }, hidePlaceholderPercentile: false,
    };
    return assembleReport(input).extras as NonNullable<ReturnType<typeof assembleReport>["extras"]>;
  }

  it("writes extras.regretSeries with the counterfactual's symbol and leaves every other field unchanged", () => {
    const without = extrasOf(false);
    const withIt = extrasOf(true);
    expect(without.regretSeries).toBeUndefined();
    expect(withIt.regretSeries?.symbol).toBe("RGT");
    expect(withIt.regretSeries?.mint).toBe(MINT);
    const { regretSeries: _drop, ...rest } = withIt;
    expect(rest).toEqual(without);
  });

  it("drops a series that does not reproduce the stored counterfactual", () => {
    expect(extrasOf(true, true).regretSeries).toBeUndefined();
  });
});
