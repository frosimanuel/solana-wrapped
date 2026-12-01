import { describe, expect, it } from "vitest";
import { closeUsd, openingPrice, solUsd } from "@/lib/report/pricing/lookup";
import { fixtureSeries, HOMELESS, makeSeries, solSeries, WIF } from "./helpers";

describe("closeUsd lookup", () => {
  const wif = fixtureSeries(WIF, ["ohlcv-day-WIF-page1.json", "ohlcv-day-WIF-page2.json"]);
  const homeless = fixtureSeries(HOMELESS, ["ohlcv-day-dead-HOMELESS.json"]);

  it("returns exact when the day exists", () => {
    expect(closeUsd(wif, "2026-01-01", null)).toEqual({ kind: "exact", usd: 0.3006751972131781, day: "2026-01-01" });
  });

  it("carries the previous candle within 7 days and reports ageDays", () => {
    expect(closeUsd(homeless, "2026-01-12", null)).toEqual({
      kind: "carried",
      usd: 3.6991401118085148e-6,
      day: "2026-01-11",
      ageDays: 1,
    });
  });

  it("is unpriced at 8 days of gap", () => {
    expect(closeUsd(homeless, "2026-03-01", null)).toEqual({ kind: "unpriced", reason: "no-candle-in-lookback" });
  });

  it("is unpriced when the previous candle is 10 days back", () => {
    expect(closeUsd(homeless, "2026-01-05", null)).toEqual({ kind: "unpriced", reason: "no-candle-in-lookback" });
  });

  it("never looks forward", () => {
    // 2026-01-10 has no candle; the next one is 2026-01-11. Previous is 2025-12-26, 15 days back.
    expect(closeUsd(homeless, "2026-01-10", null).kind).toBe("unpriced");
  });

  it("treats zero, negative and NaN closes as missing", () => {
    const s = makeSeries("M", [
      ["2026-02-01", 5, 1000],
      ["2026-02-02", 0, 1000],
      ["2026-02-03", -1, 1000],
      ["2026-02-04", Number.NaN, 1000],
    ]);
    expect(closeUsd(s, "2026-02-04", null)).toMatchObject({ kind: "carried", usd: 5, day: "2026-02-01", ageDays: 3 });
    const only = makeSeries("M", [["2026-02-02", 0, 1]]);
    expect(closeUsd(only, "2026-02-02", null)).toEqual({ kind: "unpriced", reason: "non-positive" });
  });

  it("reports no-series for an absent series and denomination-unresolved for an unresolved one", () => {
    expect(closeUsd(undefined, "2026-02-02", null)).toEqual({ kind: "unpriced", reason: "no-series" });
    const s = makeSeries("M", [["2026-02-02", 1, 1]], "unresolved");
    expect(closeUsd(s, "2026-02-02", null)).toEqual({ kind: "unpriced", reason: "denomination-unresolved" });
  });

  it("SOL lookback is 3 days", () => {
    const sol = solSeries([["2026-03-01", 100]]);
    expect(solUsd(sol, "2026-03-04")).toMatchObject({ kind: "carried", ageDays: 3, usd: 100 });
    expect(solUsd(sol, "2026-03-05")).toEqual({ kind: "unpriced", reason: "no-candle-in-lookback" });
  });

  it("converts SOL-denominated candles with the SOL price of the candle day", () => {
    const sol = solSeries([
      ["2026-03-01", 100],
      ["2026-03-02", 200],
    ]);
    const s = makeSeries("M", [["2026-03-01", 0.5, 1]], "sol");
    // Queried on 03-02: carried from 03-01, converted at the 03-01 SOL price (100), not 200.
    expect(closeUsd(s, "2026-03-02", sol)).toMatchObject({ kind: "carried", usd: 50, day: "2026-03-01" });
    expect(closeUsd(s, "2026-03-02", null)).toEqual({ kind: "unpriced", reason: "no-series" });
  });
});

describe("openingPrice", () => {
  it("uses the Jan 1 close when it exists", () => {
    const wif = fixtureSeries(WIF, ["ohlcv-day-WIF-page1.json", "ohlcv-day-WIF-page2.json"]);
    expect(openingPrice(wif, null)).toEqual({ kind: "exact", usd: 0.3006751972131781, day: "2026-01-01" });
  });

  it("uses the first candle after Jan 1 and says so (HOMELESS)", () => {
    const homeless = fixtureSeries(HOMELESS, ["ohlcv-day-dead-HOMELESS.json"]);
    expect(openingPrice(homeless, null)).toEqual({
      kind: "substitute",
      usd: 3.6991401118085148e-6,
      day: "2026-01-11",
      substituteDay: "2026-01-11",
    });
  });

  it("is unpriced beyond 30 days ahead", () => {
    const s = makeSeries("M", [["2026-02-05", 1, 1]]);
    expect(openingPrice(s, null).kind).toBe("unpriced");
    expect(openingPrice(undefined, null)).toEqual({ kind: "unpriced", reason: "no-series" });
  });
});
