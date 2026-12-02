import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { Candle } from "@/lib/report/graveyard";

// T-G15, docs/specs/graveyard-totals-percentile.md section 1.2 item 9(b) and section 7:
// "a priced mint's candle `close` equals `token_price` within 5%". It is the guard for the SOL-denomination
// risk (plan section 10): onchain OHLCV is USD by default, and `currency=token` would return a SOL-quoted series.
// Fixtures, both captured 2026-12-01: ohlcv-day-WIF-page1.json (newest candle first) and token-price-multi.json.

const WIF = "EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm";
const TOLERANCE = 0.05;
/** SOL/USD on 2026-12-01 was about 150 in the repo's own fakes; any value far from 1 makes a SOL-quoted close visibly wrong. */
const SOL_USD_ORDER_OF_MAGNITUDE = 100;

interface OhlcvFixture {
  readonly data: { readonly attributes: { readonly ohlcv_list: Candle[] } };
}
interface PriceFixture {
  readonly data: { readonly attributes: { readonly token_prices: Readonly<Record<string, string | null>> } };
}

function load<T>(name: string): T {
  return JSON.parse(readFileSync(`fixtures/coingecko/${name}`, "utf8")) as T;
}

const candles = load<OhlcvFixture>("ohlcv-day-WIF-page1.json").data.attributes.ohlcv_list;
const rawPrice = load<PriceFixture>("token-price-multi.json").data.attributes.token_prices[WIF];

function relativeGap(a: number, b: number): number {
  return Math.abs(a - b) / b;
}

describe("graveyard contract T-G15", () => {
  it("T-G15: candle close matches token_price within 5% (WIF newest candle vs token-price-multi)", () => {
    expect(rawPrice).toBeTypeOf("string");
    const tokenPrice = Number(rawPrice);
    const newest = candles[0] as Candle;
    expect(Number.isFinite(tokenPrice)).toBe(true);
    expect(tokenPrice).toBeGreaterThan(0);
    // Newest first: the first candle is the latest UTC day of the capture (2026-12-01T00:00:00Z).
    expect(new Date(newest[0] * 1000).toISOString()).toBe("2026-12-01T00:00:00.000Z");
    const close = newest[4];
    expect(relativeGap(close, tokenPrice)).toBeLessThan(TOLERANCE);
  });

  it("T-G15: the fixture is newest first, so index 0 is the right candle to compare", () => {
    const stamps = candles.map((c) => c[0]);
    const sorted = [...stamps].sort((a, b) => b - a);
    expect(stamps).toEqual(sorted);
  });

  it("T-G15: a SOL-quoted series would fail the 5% check (the check can go RED on the denomination risk)", () => {
    const tokenPrice = Number(rawPrice);
    const newest = candles[0] as Candle;
    const closeIfQuotedInSol = newest[4] / SOL_USD_ORDER_OF_MAGNITUDE;
    expect(relativeGap(closeIfQuotedInSol, tokenPrice)).toBeGreaterThan(TOLERANCE);
  });
});
