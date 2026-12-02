import { describe, expect, it } from "vitest";
import {
  buildMarketChartSeries,
  buildOnchainSeries,
  buildSolSeries,
  mergeCandlePages,
  resolveDenomination,
} from "@/lib/report/pricing/price-series";
import { fixture, GROK, rawCandles, solSeries, WIF } from "./helpers";

const usdCandle = (day: string, close: number) => ({ timestamp: Date.parse(`${day}T00:00:00Z`) / 1000, close, volumeUsd: 500 });

describe("resolveDenomination", () => {
  it("detects usd when close/ref is within 25% of 1 (GROKTIMUS 0.00063 vs 0.0006357)", () => {
    const candles = [usdCandle("2026-12-01", 0.00063)];
    expect(resolveDenomination(candles, { usd: 0.0006357 }, solSeries([["2026-12-01", 72]]))).toBe("usd");
  });

  it("detects sol when close x solUsd matches the reference", () => {
    // 0.0125 SOL * 72 = 0.9 USD vs ref 1.0: r = 0.0125, r * 72 = 0.9 within 25%.
    const candles = [usdCandle("2026-12-01", 0.0125)];
    expect(resolveDenomination(candles, { usd: 1.0 }, solSeries([["2026-12-01", 72]]))).toBe("sol");
  });

  it("returns unresolved with no reference or a mismatch", () => {
    const candles = [usdCandle("2026-12-01", 0.5)];
    expect(resolveDenomination(candles, null, solSeries([["2026-12-01", 72]]))).toBe("unresolved");
    expect(resolveDenomination(candles, { usd: 100 }, solSeries([["2026-12-01", 72]]))).toBe("unresolved");
    expect(resolveDenomination([], { usd: 1 }, null)).toBe("unresolved");
  });

  it("does not guess sol when the SOL price is unavailable", () => {
    expect(resolveDenomination([usdCandle("2026-12-01", 0.0125)], { usd: 1 }, null)).toBe("unresolved");
  });

  it("ignores meta.quote: the WIF fixture says wSOL but its candles are usd", () => {
    const history = { candles: rawCandles("ohlcv-day-WIF-page1.json", "ohlcv-day-WIF-page2.json"), coingeckoCoinId: "dogwifcoin", endpoint: "e" };
    const series = buildOnchainSeries({ mint: WIF, history, reference: { usd: 0.138952866487207 }, sol: solSeries([["2026-12-01", 72]]) });
    expect(series.denomination).toBe("usd");
    expect(series.candles.size).toBe(365);
    expect(series.coingeckoCoinId).toBe("dogwifcoin");
    expect(series.origin).toBe("onchain/ohlcv/day");
  });

  it("a SOL-quoted synthetic series is converted at load time", () => {
    const history = { candles: [usdCandle("2026-12-01", 0.0125)], coingeckoCoinId: null, endpoint: "e" };
    const series = buildOnchainSeries({ mint: GROK, history, reference: { usd: 1 }, sol: solSeries([["2026-12-01", 72]]) });
    expect(series.denomination).toBe("sol");
  });
});

describe("series builders", () => {
  it("market_chart series are usd without a check, volume null, last point per UTC day", () => {
    const day = Date.UTC(2026, 2, 1);
    const points = [
      { timestampMs: day + 3_600_000, priceUsd: 1 },
      { timestampMs: day + 7_200_000, priceUsd: 2 },
      { timestampMs: day + 86_400_000, priceUsd: 3 },
    ];
    const series = buildMarketChartSeries({ mint: WIF, coinId: "dogwifcoin", points });
    expect(series.denomination).toBe("usd");
    expect(series.candles.get("2026-03-01")).toEqual({ day: "2026-03-01", close: 2, volumeUsd: null });
    expect(series.candles.get("2026-03-02")?.close).toBe(3);
    expect(series.origin).toBe("coins/market_chart/range");
    expect(series.endpoint).toBe("coins/dogwifcoin/market_chart/range");
  });

  it("buildSolSeries maps daily 00:00Z points to day keys", () => {
    const sol = buildSolSeries([{ timestampMs: Date.UTC(2026, 0, 1), priceUsd: 124.52 }]);
    expect(sol.mint).toBe("So11111111111111111111111111111111111111112");
    expect(sol.candles.get("2026-01-01")?.close).toBe(124.52);
    expect(sol.endpoint).toBe("coins/solana/market_chart/range");
  });

  it("mergeCandlePages dedupes by timestamp", () => {
    const a = [usdCandle("2026-01-02", 2), usdCandle("2026-01-01", 1)];
    const b = [usdCandle("2026-01-01", 1)];
    expect(mergeCandlePages([a, b]).map((c) => c.close)).toEqual([1, 2]);
  });
});

// Spec 3.3 step 1, second branch: a dead token has no current price, so the wallet's own swap is the reference.
// Real data recorded 2026-12-02 for wallet FKeyMdbp (pump.fun tokens that died on 2026-10-03).
describe("resolveDenomination with swap-implied references (dead tokens)", () => {
  type Row = readonly number[];
  const SOL_DAILY = fixture<{ daily: Record<string, number> }>("sol-usd-daily-2026-10.json").daily;
  const sol = solSeries(Object.entries(SOL_DAILY));

  function candlesOf(file: string): { timestamp: number; close: number; high: number; low: number; volumeUsd: number }[] {
    const rows = fixture<{ data: { attributes: { ohlcv_list: Row[] } } }>(file).data.attributes.ohlcv_list;
    return rows.map((r) => ({ timestamp: r[0] as number, close: r[4] as number, high: r[2] as number, low: r[3] as number, volumeUsd: r[5] as number }));
  }

  it("Art: candles are usd when the wallet's own buy lands inside the day's range", () => {
    // Buy 2026-10-02T16:03Z: 1.49634848 SOL for 24,702,214.937114 Art at SOL 118.51 = 7.18e-6 USD per token.
    const ref = { timestamp: Date.parse("2026-10-02T16:03:00Z") / 1000, usd: (1.49634848 * 118.51155465981594) / 24702214.937114 };
    expect(resolveDenomination(candlesOf("ohlcv-day-dead-Art.json"), null, sol, [ref])).toBe("usd");
  });

  it("UBERCAT: one candle, the swap price is above its close but inside its high-low range", () => {
    // Buy 2026-10-03T13:42Z: 1.00351384 SOL for 21,332,456.094345 = 5.63e-6 USD; the candle closed at 3.51e-6.
    const ref = { timestamp: Date.parse("2026-10-03T13:42:00Z") / 1000, usd: (1.00351384 * 119.71193937592238) / 21332456.094345 };
    expect(resolveDenomination(candlesOf("ohlcv-day-dead-UBERCAT.json"), null, sol, [ref])).toBe("usd");
  });

  it("is sol when the candles are SOL-quoted", () => {
    const solQuoted = candlesOf("ohlcv-day-dead-Art.json").map((c) => ({ ...c, close: c.close / 118.5, high: c.high / 118.5, low: c.low / 118.5 }));
    const ref = { timestamp: Date.parse("2026-10-02T16:03:00Z") / 1000, usd: (1.49634848 * 118.51155465981594) / 24702214.937114 };
    expect(resolveDenomination(solQuoted, null, sol, [ref])).toBe("sol");
  });

  it("stays unresolved with no references, or when every reference is more than 2 days from any candle", () => {
    const candles = candlesOf("ohlcv-day-dead-UBERCAT.json");
    expect(resolveDenomination(candles, null, sol, [])).toBe("unresolved");
    const farAway = { timestamp: Date.parse("2026-10-20T12:00:00Z") / 1000, usd: 5.6e-6 };
    expect(resolveDenomination(candles, null, sol, [farAway])).toBe("unresolved");
  });

  it("stays unresolved when the swap price matches neither reading", () => {
    const wrong = { timestamp: Date.parse("2026-10-03T13:42:00Z") / 1000, usd: 0.5 };
    expect(resolveDenomination(candlesOf("ohlcv-day-dead-UBERCAT.json"), null, sol, [wrong])).toBe("unresolved");
  });

  it("a current price still wins over swap references", () => {
    const candles = [usdCandle("2026-12-01", 0.5)];
    const ref = { timestamp: Date.parse("2026-12-01T10:00:00Z") / 1000, usd: 100 };
    expect(resolveDenomination(candles, { usd: 0.5 }, solSeries([["2026-12-01", 72]]), [ref])).toBe("usd");
  });
});
