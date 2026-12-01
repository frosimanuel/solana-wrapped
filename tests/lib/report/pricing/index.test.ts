import { describe, expect, it } from "vitest";
import { USDC_MINT } from "@/lib/report/pricing/constants";
import { effectiveAsOf, priceAndMeasure } from "@/lib/report/pricing";
import type { SwapEvent } from "@/lib/report/pricing/types";
import { fixtureSeries, unix, WIF } from "./helpers";

function sell(qty: number, usd: number, iso: string, sig: string): SwapEvent {
  return {
    kind: "swap",
    signature: sig,
    blockTime: unix(iso),
    feeLamports: 0,
    legOut: { mint: WIF, amount: qty, decimals: 6 },
    legIn: { mint: USDC_MINT, amount: usd, decimals: 6 },
  };
}

describe("effectiveAsOf", () => {
  it("is the request time before year end and caps at 2026-12-31T23:59:59Z after", () => {
    expect(effectiveAsOf(new Date("2026-12-01T12:00:00Z")).toISOString()).toBe("2026-12-01T12:00:00.000Z");
    expect(effectiveAsOf(new Date("2027-01-05T00:00:00Z")).toISOString()).toBe("2026-12-31T23:59:59.000Z");
  });
});

describe("priceAndMeasure", () => {
  const wif = fixtureSeries(WIF, ["ohlcv-day-WIF-page1.json", "ohlcv-day-WIF-page2.json"]);
  const pA = wif.candles.get("2026-09-01")?.close ?? 0;
  const pB = wif.candles.get("2026-11-10")?.close ?? 0;
  const inputs = { sol: null, series: new Map([[WIF, wif]]), currentPrices: new Map<string, number | null>() };
  const events = [sell(4000, 4000 * pA, "2026-09-01T12:00:00Z", "A"), sell(6000, 6000 * pB, "2026-11-10T12:00:00Z", "B")];

  it("returns ledger and counterfactuals for the WIF example (spec 8.2)", () => {
    const out = priceAndMeasure(events, inputs, new Date("2026-12-01T12:00:00Z"));
    expect(out.asOf.toISOString()).toBe("2026-12-01T12:00:00.000Z");
    expect(Math.abs(out.ledger.totals.realizedUsd - -1286.909529)).toBeLessThan(1e-5);
    expect(out.counterfactuals.headline?.item.signature).toBe("A");
  });

  it("is deterministic and does not depend on input order", () => {
    const a = priceAndMeasure(events, inputs, new Date("2026-12-01T12:00:00Z"));
    const b = priceAndMeasure([...events].reverse(), inputs, new Date("2026-12-01T12:00:00Z"));
    expect(b.ledger.totals).toEqual(a.ledger.totals);
    expect(b.counterfactuals.sells).toEqual(a.counterfactuals.sells);
  });

  it("after year end it measures as of Dec 31 and ignores later events", () => {
    const late = sell(1, 1, "2027-01-02T00:00:00Z", "late");
    const out = priceAndMeasure([...events, late], inputs, new Date("2027-01-05T00:00:00Z"));
    expect(out.ledger.coverage.counts.invalid).toBe(1);
  });
});
