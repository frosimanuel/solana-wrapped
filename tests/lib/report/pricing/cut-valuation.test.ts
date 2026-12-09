import { describe, expect, it } from "vitest";
import { USDC_MINT } from "@/lib/report/pricing/constants";
import { priceAndMeasure } from "@/lib/report/pricing";
import { valuationCutoff } from "@/lib/report/stages/pipeline";
import type { SwapEvent } from "@/lib/report/pricing/types";
import { fixtureSeries, unix, WIF } from "./helpers";

// Handoff open item 3: a report cut at the transaction cap showed "Result to Jan 21" with every lot it never saw sold
// valued at today's price. A cut report values what it still holds at the cut day's close; the counterfactuals (what a
// token did after each sale) and the graveyard (when a token stopped trading) stay facts about the market, priced to
// the request, as What if's window line says ("Prices up to 30 days after each sale").
function swap(sig: string, iso: string, wifQty: number, usd: number, side: "buy" | "sell"): SwapEvent {
  const wif = { mint: WIF, amount: wifQty, decimals: 6 };
  const usdc = { mint: USDC_MINT, amount: usd, decimals: 6 };
  return { kind: "swap", signature: sig, blockTime: unix(iso), feeLamports: 0, legOut: side === "buy" ? usdc : wif, legIn: side === "buy" ? wif : usdc };
}

describe("a cut report values its holdings at the cut day", () => {
  const series = fixtureSeries(WIF, ["ohlcv-day-WIF-page1.json", "ohlcv-day-WIF-page2.json"]);
  const pBuy = series.candles.get("2026-09-01")?.close ?? 0;
  const pSell = series.candles.get("2026-09-05")?.close ?? 0;
  const pCut = series.candles.get("2026-09-20")?.close ?? 0;
  const inputs = { sol: null, series: new Map([[WIF, series]]), currentPrices: new Map<string, number | null>([[WIF, 999]]) };
  const events = [swap("B", "2026-09-01T12:00:00Z", 1000, 1000 * pBuy, "buy"), swap("S", "2026-09-05T12:00:00Z", 400, 400 * pSell, "sell")];
  const request = new Date("2026-12-01T12:00:00Z");
  const cutEnd = new Date("2026-09-20T23:59:59Z");

  it("the fixture has the candles the test reads", () => {
    expect(pBuy).toBeGreaterThan(0);
    expect(pCut).toBeGreaterThan(0);
  });

  it("uncut: the 600 still held are valued at today's price", () => {
    const out = priceAndMeasure(events, inputs, request);
    const t = out.ledger.perToken.get(WIF);
    expect(t?.valuedAt).toBe("current");
    expect(t?.currentPriceUsd).toBe(999);
  });

  it("cut: the 600 still held are valued at the cut day's close, never today's price", () => {
    const out = priceAndMeasure(events, inputs, request, cutEnd);
    const t = out.ledger.perToken.get(WIF);
    expect(t?.valuedAt).toBe("candle");
    expect(t?.currentPriceUsd).toBeCloseTo(pCut, 9);
    expect(t?.unrealizedUsd ?? 0).toBeCloseTo(600 * (pCut - pBuy), 6);
    expect(out.ledger.totals.realizedUsd).toBeCloseTo(priceAndMeasure(events, inputs, request).ledger.totals.realizedUsd, 9);
  });

  it("cut: counterfactuals and the report's asOf stay at the request", () => {
    const whole = priceAndMeasure(events, inputs, request);
    const out = priceAndMeasure(events, inputs, request, cutEnd);
    expect(out.asOf.toISOString()).toBe(request.toISOString());
    expect(out.counterfactuals.sells).toEqual(whole.counterfactuals.sells);
  });
});

describe("valuationCutoff", () => {
  const now = Date.parse("2026-12-09T10:00:00Z");
  it("is null for a report that read the whole window", () => {
    expect(valuationCutoff({ truncated: false, windowEnd: unix("2026-01-21T08:00:00Z") }, now)).toBeNull();
  });
  it("is the end of the cut day (UTC) for a cut report", () => {
    expect(valuationCutoff({ truncated: true, windowEnd: unix("2026-01-21T08:00:00Z") }, now)?.toISOString()).toBe("2026-01-21T23:59:59.000Z");
  });
  it("never runs past the request", () => {
    expect(valuationCutoff({ truncated: true, windowEnd: unix("2026-12-09T08:00:00Z") }, now)).toBeNull();
  });
});
