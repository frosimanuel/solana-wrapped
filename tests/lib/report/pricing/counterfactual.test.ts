import { describe, expect, it } from "vitest";
import { computeCounterfactuals } from "@/lib/report/pricing/counterfactual";
import { USDC_MINT } from "@/lib/report/pricing/constants";
import { computeLedger } from "@/lib/report/pricing/ledger";
import type { DailySeries, PnlEvent, PricingInputs, SwapEvent } from "@/lib/report/pricing/types";
import { fixtureSeries, HOMELESS, makeSeries, unix, WIF } from "./helpers";

const ASOF = new Date("2026-12-01T12:00:00Z");

function rel(actual: number, expected: number): void {
  expect(Math.abs(actual - expected) / Math.abs(expected)).toBeLessThan(1e-9);
}

function sell(mint: string, qty: number, usd: number, iso: string, sig: string): SwapEvent {
  return {
    kind: "swap",
    signature: sig,
    blockTime: unix(iso),
    feeLamports: 0,
    legOut: { mint, amount: qty, decimals: 6 },
    legIn: { mint: USDC_MINT, amount: usd, decimals: 6 },
  };
}

function buy(mint: string, qty: number, usd: number, iso: string, sig: string): SwapEvent {
  return {
    kind: "swap",
    signature: sig,
    blockTime: unix(iso),
    feeLamports: 0,
    legOut: { mint: USDC_MINT, amount: usd, decimals: 6 },
    legIn: { mint, amount: qty, decimals: 6 },
  };
}

function run(events: PnlEvent[], series: DailySeries[]) {
  const inputs: PricingInputs = {
    sol: null,
    series: new Map(series.map((s) => [s.mint, s])),
    currentPrices: new Map(),
  };
  const ledger = computeLedger(events, inputs, ASOF);
  return computeCounterfactuals(ledger, inputs, ASOF);
}

function flat(mint: string, from: string, days: number, close: number, volume: number | null = 1000): [string, number, number | null][] {
  const out: [string, number, number | null][] = [];
  const start = Date.parse(`${from}T00:00:00Z`);
  for (let i = 0; i < days; i += 1) {
    out.push([new Date(start + i * 86_400_000).toISOString().slice(0, 10), close, volume]);
  }
  return out;
}

const wif = fixtureSeries(WIF, ["ohlcv-day-WIF-page1.json", "ohlcv-day-WIF-page2.json"]);
const pA = wif.candles.get("2026-09-01")?.close ?? 0;
const pB = wif.candles.get("2026-11-10")?.close ?? 0;

describe("WIF counterfactuals (spec 8.2)", () => {
  const result = run(
    [sell(WIF, 4000, 4000 * pA, "2026-09-01T12:00:00Z", "A"), sell(WIF, 6000, 6000 * pB, "2026-11-10T12:00:00Z", "B")],
    [wif],
  );
  const a = result.sells.find((s) => s.signature === "A");
  const b = result.sells.find((s) => s.signature === "B");

  it("takes the max close in D+1..D+30 inclusive and excludes the sell day", () => {
    expect(a?.windowStart).toBe("2026-09-02");
    expect(a?.windowEnd).toBe("2026-10-01");
    expect(a?.windowDays).toBe(30);
    expect(a?.peakUsd).toBe(0.25589643697228653);
    expect(a?.peakDay).toBe("2026-09-22");
    expect(a?.daysToPeak).toBe(21);
    expect(a?.partial).toBe(false);
  });

  it("classifies A as missed with 245.239762 missed", () => {
    expect(a?.outcome).toBe("missed");
    rel(a?.missedUsd ?? 0, 245.239762);
    expect(a?.ratio).toBeCloseTo(1.315078, 6);
    expect(a?.minor).toBe(false);
    expect(a?.provenance.endpoint).toBe(wif.endpoint);
    expect(a?.provenance.notes).toContain("peak day 2026-09-22");
  });

  it("truncates B at the last full day, flags it partial, and calls it neutral", () => {
    expect(b?.partial).toBe(true);
    expect(b?.windowEnd).toBe("2026-11-30");
    expect(b?.windowDays).toBe(20);
    expect(b?.peakUsd).toBe(0.1547400056741688);
    expect(b?.peakDay).toBe("2026-11-11");
    expect(b?.outcome).toBe("neutral");
  });

  it("makes A the ONE headline", () => {
    expect(result.headline).toMatchObject({ kind: "missed" });
    expect(result.headline?.item.signature).toBe("A");
  });

  it("has no mirror slide for WIF buys that fell under 50%", () => {
    const r = run(
      [
        buy(WIF, 1000, 1000 * (wif.candles.get("2026-03-05")?.close ?? 0), "2026-03-05T12:00:00Z", "m1"),
        buy(WIF, 1000, 1000 * (wif.candles.get("2026-01-20")?.close ?? 0), "2026-01-20T12:00:00Z", "m2"),
      ],
      [wif],
    );
    expect(r.buys.filter((x) => x.qualifies)).toHaveLength(0);
    const m1 = r.buys.find((x) => x.signature === "m1");
    expect(m1?.troughUsd).toBe(0.16356239297418057);
    expect(m1?.troughDay).toBe("2026-03-10");
    expect(m1?.drop).toBeCloseTo(0.237, 3);
  });
});

describe("qualification", () => {
  it("reports too-recent below 7 days (GROKTIMUS shape, spec 8.1)", () => {
    const s = makeSeries("G", flat("G", "2026-11-30", 2, 0.001));
    const r = run([buy("G", 1000, 1, "2026-11-29T00:00:00Z", "b"), sell("G", 1000, 100, "2026-11-30T12:00:00Z", "s")], [s]);
    expect(r.sells).toHaveLength(0);
    expect(r.notQualified.find((n) => n.signature === "s")?.reason).toBe("too-recent");
  });

  it("requires 25 USD of proceeds", () => {
    const s = makeSeries("T", [...flat("T", "2026-03-02", 30, 5)]);
    const low = run([buy("T", 10, 10, "2026-02-01T00:00:00Z", "b"), sell("T", 10, 24.99, "2026-03-01T12:00:00Z", "s")], [s]);
    expect(low.notQualified.find((n) => n.signature === "s")?.reason).toBe("below-min-sell");
    const ok = run([buy("T", 10, 10, "2026-02-01T00:00:00Z", "b"), sell("T", 10, 25, "2026-03-01T12:00:00Z", "s")], [s]);
    expect(ok.sells).toHaveLength(1);
  });

  it("is no-price-history when the series is absent, empty or unresolved", () => {
    const none = run([sell("T", 100, 100, "2026-03-01T12:00:00Z", "s")], []);
    expect(none.notQualified.find((n) => n.signature === "s")?.reason).toBe("no-price-history");
    const unresolved = { ...makeSeries("T", flat("T", "2026-03-02", 30, 5)), denomination: "unresolved" as const };
    const r = run([sell("T", 100, 100, "2026-03-01T12:00:00Z", "s")], [unresolved]);
    expect(r.notQualified.find((n) => n.signature === "s")?.reason).toBe("no-price-history");
  });

  it("has no window candles: reason no-window-candles", () => {
    // A market_chart series carries no volume, so an empty window cannot be read as "stopped trading".
    const s = makeSeries("T", [["2026-03-01", 1, null]], "usd", "coins/market_chart/range");
    const r = run([sell("T", 100, 100, "2026-03-01T12:00:00Z", "s")], [s]);
    expect(r.notQualified.find((n) => n.signature === "s")?.reason).toBe("no-window-candles");
  });

  it("an onchain series that ends on the sale day is dodged as stopped trading, not rejected", () => {
    const s = makeSeries("T", [["2026-03-01", 1, 1000]]);
    const r = run([sell("T", 100, 100, "2026-03-01T12:00:00Z", "s")], [s]);
    expect(r.notQualified.find((n) => n.signature === "s")).toBeUndefined();
    expect(r.sells[0]).toMatchObject({ outcome: "dodged", stoppedTrading: true, deathDay: "2026-03-01", windowDays: 0 });
  });

  it("classifies missed only at ratio >= 1.2 and missed >= 50", () => {
    // ratio 1.1 with big qty: not missed. ratio 2 with tiny missed: minor.
    const lowRatio = makeSeries("L", [...flat("L", "2026-03-02", 30, 1.1)]);
    const r1 = run([sell("L", 1_000_000, 1_000_000, "2026-03-01T12:00:00Z", "s")], [lowRatio]);
    expect(r1.sells[0]?.outcome).toBe("neutral");
    const small = makeSeries("S", [...flat("S", "2026-03-02", 30, 2)]);
    const r2 = run([sell("S", 30, 30, "2026-03-01T12:00:00Z", "s")], [small]);
    expect(r2.sells[0]).toMatchObject({ outcome: "neutral", minor: true });
    expect(r2.headline).toBeNull();
  });
});

describe("peak-volume guard (D-013)", () => {
  it("ignores window days below the volume floor and picks the next highest close", () => {
    const entries: [string, number, number | null][] = [
      ["2026-03-02", 1, 1000],
      ["2026-03-03", 9, 20],
      ["2026-03-04", 4, 500],
      ["2026-03-05", 2, 1000],
    ];
    const r = run([sell("T", 100, 100, "2026-03-01T12:00:00Z", "s")], [makeSeries("T", entries)]);
    expect(r.sells[0]).toMatchObject({ peakUsd: 4, peakDay: "2026-03-04", outcome: "missed" });
    rel(r.sells[0]?.missedUsd ?? 0, 300);
  });

  it("skips the guard on market_chart series with null volume", () => {
    const entries: [string, number, number | null][] = [
      ["2026-03-02", 1, null],
      ["2026-03-03", 9, null],
    ];
    const s = makeSeries("T", entries, "usd", "coins/market_chart/range");
    const r = run([sell("T", 100, 100, "2026-03-01T12:00:00Z", "s")], [s]);
    expect(r.sells[0]).toMatchObject({ peakUsd: 9, outcome: "missed" });
  });
});

describe("dodged", () => {
  const h = fixtureSeries(HOMELESS, ["ohlcv-day-dead-HOMELESS.json"]);
  const P = 3.5375899573435e-6;

  it("dead token with a short window is dodged, never zero-filled (HOMELESS)", () => {
    const r = run([sell(HOMELESS, 10_000_000, 10_000_000 * P, "2026-01-17T12:00:00Z", "d")], [h]);
    const item = r.sells[0];
    expect(item?.outcome).toBe("dodged");
    expect(item?.windowDays).toBe(6);
    expect(item?.deathDay).toBe("2026-01-17");
    expect(item?.lastCloseUsd).toBe(2.00633577623239e-6);
    expect(item?.peakUsd).toBeNull();
    rel(item?.savedUsd ?? 0, 10_000_000 * (P - 2.00633577623239e-6));
    expect(r.headline).toMatchObject({ kind: "dodged" });
  });

  it("market_chart series are dodged only by the halving branch", () => {
    const s = makeSeries("T", flat("T", "2026-03-02", 30, 4), "usd", "coins/market_chart/range");
    const r = run([sell("T", 100, 1000, "2026-03-01T12:00:00Z", "s")], [s]); // P = 10, last = 4 <= 5
    expect(r.sells[0]).toMatchObject({ outcome: "dodged" });
    rel(r.sells[0]?.savedUsd ?? 0, 600);
    const flatSeries = makeSeries("U", flat("U", "2026-03-02", 30, 9), "usd", "coins/market_chart/range");
    const r2 = run([sell("U", 100, 1000, "2026-03-01T12:00:00Z", "s")], [flatSeries]);
    expect(r2.sells[0]?.outcome).toBe("neutral");
  });
});

describe("headline ranking", () => {
  it("picks the largest missedUsd among missed sells", () => {
    const small = makeSeries("S", [["2026-03-02", 3, 1000]]);
    const big = makeSeries("B", [["2026-03-02", 30, 1000]]);
    const r = run(
      [sell("S", 100, 100, "2026-03-01T12:00:00Z", "s"), sell("B", 100, 100, "2026-03-01T13:00:00Z", "b")],
      [small, big],
    );
    expect(r.headline?.item.signature).toBe("b");
  });

  it("breaks missed ties by the earlier sell", () => {
    const a = makeSeries("A", [["2026-03-02", 3, 1000], ["2026-03-04", 3, 1000]]);
    const b = makeSeries("B", [["2026-03-05", 3, 1000]]);
    const r = run([sell("B", 100, 100, "2026-03-04T12:00:00Z", "later"), sell("A", 100, 100, "2026-03-01T12:00:00Z", "earlier")], [a, b]);
    expect(r.headline?.item.signature).toBe("earlier");
  });

  it("falls back to the largest saved dodge when nothing was missed", () => {
    const s1 = makeSeries("D1", flat("D1", "2026-03-02", 30, 1, 1000), "usd", "coins/market_chart/range");
    const s2 = makeSeries("D2", flat("D2", "2026-03-02", 30, 1, 1000), "usd", "coins/market_chart/range");
    const r = run([sell("D1", 100, 1000, "2026-03-01T12:00:00Z", "small"), sell("D2", 500, 5000, "2026-03-01T13:00:00Z", "large")], [s1, s2]);
    expect(r.headline).toMatchObject({ kind: "dodged" });
    expect(r.headline?.item.signature).toBe("large");
  });
});

describe("mirror for buys", () => {
  it("uses the min close and a 50% drop floor", () => {
    const s = makeSeries("T", [["2026-03-02", 8, 1000], ["2026-03-10", 4, 1000], ["2026-03-20", 6, 1000]]);
    const r = run([buy("T", 20, 200, "2026-03-01T12:00:00Z", "b")], [s]);
    const item = r.buys[0];
    expect(item).toMatchObject({ troughUsd: 4, troughDay: "2026-03-10", qualifies: true });
    expect(item?.drop).toBeCloseTo(0.6, 9);
    rel(item?.lostUsd ?? 0, 120);
  });

  it("does not qualify below 50% drop or below 50 USD lost", () => {
    const s = makeSeries("T", [["2026-03-02", 6, 1000]]);
    expect(run([buy("T", 20, 200, "2026-03-01T12:00:00Z", "b")], [s]).buys[0]?.qualifies).toBe(false);
    const tiny = makeSeries("U", [["2026-03-02", 0.1, 1000]]);
    expect(run([buy("U", 20, 40, "2026-03-01T12:00:00Z", "b")], [tiny]).buys[0]?.qualifies).toBe(false);
  });
});

describe("token cap", () => {
  it("computes counterfactuals only for the top 25 tokens by traded USD", () => {
    const events: PnlEvent[] = [];
    const series: DailySeries[] = [];
    for (let i = 0; i < 26; i += 1) {
      const mint = `M${String(i).padStart(2, "0")}`;
      series.push(makeSeries(mint, [["2026-03-02", 3, 1000]]));
      events.push(sell(mint, 100, 100 + i, "2026-03-01T12:00:00Z", `s${i}`));
    }
    const r = run(events, series);
    expect(r.sells).toHaveLength(25);
    expect(r.notQualified.find((n) => n.signature === "s0")?.reason).toBe("beyond-token-cap");
  });
});
