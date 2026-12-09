import { describe, expect, it } from "vitest";
import { USDC_MINT } from "@/lib/report/pricing/constants";
import { priceAndMeasure } from "@/lib/report/pricing";
import type { DailySeries, PnlEvent, SwapEvent } from "@/lib/report/pricing/types";
import { reportExtrasSchema } from "@/lib/report/extras-schema";
import { assembleReport, type AssembleInput } from "@/lib/report/stages/assemble";
import type { FetchState, MetricsState } from "@/lib/report/stages/pipeline";
import { summarize } from "@/lib/report/stages/summarize";
import { fixtureSeries, makeSeries, unix } from "../pricing/helpers";

// Real CoinGecko candles: UBERCAT has exactly one day of trading (2026-10-03, close 3.5143e-6, volume $8,396) and
// nothing after it; Art trades big on 2026-10-02/03 and then only dust (every later day under $100).
const UBERCAT = "UBERcatTestMint1111111111111111111111111111";
const ART = "ArtTestMint11111111111111111111111111111111";
const ubercat = { ...fixtureSeries(UBERCAT, ["ohlcv-day-dead-UBERCAT.json"]), mint: UBERCAT };
const art = { ...fixtureSeries(ART, ["ohlcv-day-dead-Art.json"]), mint: ART };
const UBER_CLOSE = ubercat.candles.get("2026-10-03")?.close ?? 0;
const ART_CLOSE_1003 = art.candles.get("2026-10-03")?.close ?? 0;
const ART_CLOSE_1013 = art.candles.get("2026-10-13")?.close ?? 0;
const ASOF = new Date("2026-12-01T12:00:00Z");

function swap(sig: string, iso: string, mint: string, side: "buy" | "sell", qty: number, usd: number): SwapEvent {
  const token = { mint, amount: qty, decimals: 6 };
  const cash = { mint: USDC_MINT, amount: usd, decimals: 6 };
  return { kind: "swap", signature: sig, blockTime: unix(iso), feeLamports: 0, legOut: side === "buy" ? cash : token, legIn: side === "buy" ? token : cash };
}

function priced(events: PnlEvent[], series: DailySeries[]) {
  return priceAndMeasure(events, { sol: null, series: new Map(series.map((s) => [s.mint, s])), currentPrices: new Map() }, ASOF);
}

function summaryOf(events: PnlEvent[], series: DailySeries[]) {
  const p = priced(events, series);
  return summarize({ events: [], ledger: p.ledger, counterfactuals: p.counterfactuals, sol: null, series: new Map(series.map((s) => [s.mint, s])), graveyard: [], asOf: p.asOf });
}

const fetchState: FetchState = {
  from: 1767225600, to: 1796100000, monthIndex: 12, kept: 10, truncated: false, windowEnd: 1796100000, lastBlockTime: 1796100000,
  months: [], monthsFromCache: 0, monthsFetched: 12, parsedEventsCalls: 1, unlabeledMonths: 0, malformed: 0, droppedDust: 0, droppedUntouched: 0, complete: true,
};
const metrics: MetricsState = { symbols: { [UBERCAT]: "TARD", [ART]: "ART" }, bars: [], sampleAvailable: false, deadPercent: 0, percentile: null };

function extrasOf(summary: ReturnType<typeof summaryOf>) {
  const input: AssembleInput = {
    address: "28K7hJPL1KQx1ioTa2tUwA5Kzie9C5dCkFTDTuMYRV8K", generatedAt: "2026-12-01T12:00:00Z", fetch: fetchState, summary, metrics,
    pricing: { requested: 2, priced: 2, failed: 0, budgetHit: false }, hidePlaceholderPercentile: false,
  };
  return assembleReport(input).extras;
}

describe("dodged counterfactuals (spec 6, mirror of missed)", () => {
  // The TARD moment: bought, sold 3.6x up the same day, the token never traded again.
  const events = [
    swap("b", "2026-10-03T08:00:00Z", UBERCAT, "buy", 20_000_000, 20_000_000 * (UBER_CLOSE / 3.6)),
    swap("s", "2026-10-03T14:00:00Z", UBERCAT, "sell", 20_000_000, 20_000_000 * UBER_CLOSE),
  ];

  it("a sale on the token's last trading day is dodged: stopped trading, no invented drop", () => {
    const cf = priced(events, [ubercat]).counterfactuals;
    expect(cf.notQualified.filter((n) => n.kind === "sell")).toEqual([]);
    expect(cf.sells[0]).toMatchObject({ outcome: "dodged", stoppedTrading: true, windowDays: 0, deathDay: "2026-10-03", lowUsd: null, lastCloseUsd: null });
    expect(cf.headline).toMatchObject({ kind: "dodged" });
  });

  it("reaches extras as kind dodged with the sale date, the sale price and the death date", () => {
    const entry = extrasOf(summaryOf(events, [ubercat]))?.counterfactuals[0];
    expect(entry).toMatchObject({ kind: "dodged", soldAt: "2026-10-03", diedAt: "2026-10-03", priced: true, token: { symbol: "TARD" } });
    expect(entry?.salePriceUsd).toBeCloseTo(UBER_CLOSE, 12);
    expect(entry?.savedUsd).toBeCloseTo(20_000_000 * UBER_CLOSE, 6);
    expect(entry?.lowAt).toBeUndefined();
    expect(entry?.dropPct).toBeUndefined();
    expect(entry?.missedUsd).toBeUndefined();
  });

  it("a token that dies after the sale carries the low day and the measured drop (Art)", () => {
    const sale = [swap("s", "2026-10-03T14:00:00Z", ART, "sell", 30_000_000, 30_000_000 * ART_CLOSE_1003)];
    const entry = extrasOf(summaryOf(sale, [art]))?.counterfactuals[0];
    expect(entry).toMatchObject({ kind: "dodged", soldAt: "2026-10-03", lowAt: "2026-10-13", diedAt: "2026-10-03" });
    expect(entry?.dropPct).toBeCloseTo((1 - ART_CLOSE_1013 / ART_CLOSE_1003) * 100, 9);
  });

  it("a token that halves while still trading has a low day and a drop but no death date", () => {
    const entries: [string, number, number | null][] = [["2026-03-01", 10, 5000], ["2026-03-05", 8, 5000], ["2026-03-12", 3, 5000], ["2026-03-20", 4, 5000]];
    const s = makeSeries("H", entries);
    const sale = [swap("s", "2026-03-01T12:00:00Z", "H", "sell", 100, 1000)];
    const entry = extrasOf(summaryOf(sale, [s]))?.counterfactuals[0];
    expect(entry).toMatchObject({ kind: "dodged", lowAt: "2026-03-12", priced: true });
    expect(entry?.dropPct).toBeCloseTo(70, 9);
    expect(entry?.diedAt).toBeUndefined();
    expect(entry?.savedUsd).toBeCloseTo(100 * (10 - 4), 9);
  });

  it("a sale that was followed by a climb stays kind missed and a calm sale yields nothing", () => {
    const up = makeSeries("U", [["2026-03-01", 1, 5000], ["2026-03-10", 3, 5000]]);
    const sale = [swap("s", "2026-03-01T12:00:00Z", "U", "sell", 1000, 1000)];
    const entry = extrasOf(summaryOf(sale, [up]))?.counterfactuals[0];
    expect(entry).toMatchObject({ kind: "missed", multiple: 3 });
    expect(entry?.dropPct).toBeUndefined();
    const flat = makeSeries("F", [["2026-03-01", 1, 5000], ["2026-03-10", 0.9, 5000], ["2026-03-31", 1, 5000]]);
    expect(extrasOf(summaryOf([swap("s", "2026-03-01T12:00:00Z", "F", "sell", 1000, 1000)], [flat]))?.counterfactuals).toEqual([]);
  });

  it("an empty window on a series with no volume day at all stays unqualified (no-window-candles)", () => {
    const thin = makeSeries("T", [["2026-03-01", 1, 5]]);
    const cf = priced([swap("s", "2026-03-01T12:00:00Z", "T", "sell", 100, 100)], [thin]).counterfactuals;
    expect(cf.sells).toEqual([]);
    expect(cf.notQualified[0]?.reason).toBe("no-window-candles");
  });
});

describe("extras schema backward compatibility", () => {
  it("an entry written before `kind` existed parses as missed", () => {
    const parsed = reportExtrasSchema.parse({
      totals: { tokenCount: 1, volumeUsd: 1, activeDays: 1 },
      counterfactuals: [{ token: { symbol: "X" }, soldAt: "2026-03-01", priced: true, missedUsd: 5 }],
    });
    expect(parsed.counterfactuals[0]?.kind).toBe("missed");
  });
});

describe("a dodged sale's death date matches the graveyard and is never before the sale (data-consistency lane)", () => {
  const events = [
    swap("b", "2026-10-03T08:00:00Z", UBERCAT, "buy", 20_000_000, 20_000_000 * (UBER_CLOSE / 3.6)),
    swap("s", "2026-10-03T14:00:00Z", UBERCAT, "sell", 20_000_000, 20_000_000 * UBER_CLOSE),
  ];
  function summaryWithGrave(diedOn: string) {
    const p = priced(events, [ubercat]);
    const graveyard = [{ mint: UBERCAT, status: "dead", diedOn, firstTradedAt: "2026-10-03" }];
    return summarize({ events: [], ledger: p.ledger, counterfactuals: p.counterfactuals, sol: null, series: new Map([[UBERCAT, ubercat]]), graveyard, asOf: p.asOf });
  }

  it("takes the graveyard's date for the same token", () => {
    const row = summaryWithGrave("2026-10-05").counterfactuals.find((c) => c.kind === "dodged");
    expect(row?.diedAt).toBe("2026-10-05");
  });
  it("a death date before the sale moves to the sale day: the sale proves the token traded", () => {
    const row = summaryWithGrave("2026-10-01").counterfactuals.find((c) => c.kind === "dodged");
    expect(row?.diedAt).toBe("2026-10-03");
  });
});
