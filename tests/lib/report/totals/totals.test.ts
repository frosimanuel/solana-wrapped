import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { USDC_MINT, WSOL_MINT } from "@/lib/report/graveyard";
import { parseWalletTradeRows } from "@/lib/report/percentile";
import { computeTotals, coingeckoTotals, NIGHT_WINDOW_UTC, type ActivityEvent } from "@/lib/report/totals";

const FOO = "FooMint1111111111111111111111111111111111111";
const BAR = "BarMint1111111111111111111111111111111111111";

function swap(id: string, iso: string, extra: Partial<ActivityEvent> = {}): ActivityEvent {
  return {
    id,
    timestamp: Date.parse(iso) / 1000,
    kind: "swap",
    tokenIn: WSOL_MINT,
    tokenOut: FOO,
    usdValue: 10,
    feeSol: 0.000005,
    tipSol: 0,
    ...extra,
  };
}
const AS_OF = "2026-12-01";

describe("totals", () => {
  it("zero swaps makes every swap-derived total null, fees still counted", () => {
    const t = computeTotals(
      [{ id: "a", timestamp: 1767225600, kind: "failed", tokenIn: null, tokenOut: null, usdValue: null, feeSol: 0.01, tipSol: 0.002 }],
      { asOf: AS_OF },
    );
    expect(t.tradesCount).toBeNull();
    expect(t.volume).toBeNull();
    expect(t.busiestDay).toBeNull();
    expect(t.streaks).toBeNull();
    expect(t.firstTrade).toBeNull();
    expect(t.feesSol).toBeCloseTo(0.01);
    expect(t.tipsSol).toBeCloseTo(0.002);
  });

  it("counts swaps, excludes non-token mints from distinct tokens, not airdrops or transfers", () => {
    const events = [
      swap("1", "2026-03-01T10:00:00Z"),
      swap("2", "2026-03-01T11:00:00Z", { tokenIn: FOO, tokenOut: USDC_MINT }),
      swap("3", "2026-03-02T11:00:00Z", { tokenIn: USDC_MINT, tokenOut: BAR }),
      { ...swap("4", "2026-03-03T00:00:00Z"), kind: "airdrop" as const, tokenOut: "AirMint" },
      { ...swap("5", "2026-03-03T00:00:00Z"), kind: "transfer" as const },
    ];
    const t = computeTotals(events, { asOf: AS_OF });
    expect(t.tradesCount).toBe(3);
    expect(t.distinctTokens).toBe(2);
    expect(t.airdropsCount).toBe(1);
  });

  it("volume sums one USD value per swap and reports unpriced swaps as notCounted, never 0", () => {
    const t = computeTotals(
      [swap("1", "2026-03-01T10:00:00Z", { usdValue: 25.5 }), swap("2", "2026-03-01T11:00:00Z", { usdValue: null })],
      { asOf: AS_OF },
    );
    expect(t.volume).toEqual({ usd: 25.5, notCounted: 1 });
  });

  it("busiest day is UTC and ties go to the earliest date", () => {
    const t = computeTotals(
      [
        swap("1", "2026-03-02T23:59:00Z"),
        swap("2", "2026-03-03T00:01:00Z"),
        swap("3", "2026-03-03T00:02:00Z"),
        swap("4", "2026-03-01T01:00:00Z"),
        swap("5", "2026-03-01T02:00:00Z"),
      ],
      { asOf: AS_OF },
    );
    expect(t.busiestDay).toEqual({ date: "2026-03-01", count: 2 });
  });

  it("busiest hour is UTC", () => {
    const t = computeTotals([swap("1", "2026-03-02T23:30:00Z")], { asOf: AS_OF });
    expect(t.busiestHour).toEqual({ hour: 23, count: 1 });
  });

  it("longest streak crosses UTC midnight; ties go to the earliest run", () => {
    const t = computeTotals(
      [
        swap("1", "2026-03-01T23:59:00Z"),
        swap("2", "2026-03-02T00:01:00Z"),
        swap("3", "2026-03-10T10:00:00Z"),
        swap("4", "2026-03-11T10:00:00Z"),
      ],
      { asOf: AS_OF },
    );
    expect(t.streaks?.longestStreak).toEqual({ days: 2, from: "2026-03-01", to: "2026-03-02" });
  });

  it("longest break excludes the edges and is 0 for one trade day", () => {
    const t = computeTotals(
      [swap("1", "2026-03-01T10:00:00Z"), swap("2", "2026-03-05T10:00:00Z"), swap("3", "2026-03-06T10:00:00Z")],
      { asOf: AS_OF },
    );
    expect(t.streaks?.longestBreak).toEqual({ days: 3, from: "2026-03-02", to: "2026-03-04" });
    const one = computeTotals([swap("1", "2026-03-01T10:00:00Z")], { asOf: AS_OF });
    expect(one.streaks?.longestBreak.days).toBe(0);
    expect(one.streaks?.longestStreak.days).toBe(1);
  });

  it("night share uses a named UTC window", () => {
    expect(NIGHT_WINDOW_UTC).toEqual({ startHour: 0, endHour: 5 });
    const t = computeTotals(
      [swap("1", "2026-03-01T00:00:00Z"), swap("2", "2026-03-01T04:59:59Z"), swap("3", "2026-03-01T05:00:00Z"), swap("4", "2026-03-01T15:00:00Z")],
      { asOf: AS_OF },
    );
    expect(t.streaks?.nightShare).toBeCloseTo(0.5);
    expect(t.activeDays).toBe(1);
  });

  it("first and last trade tie-break by id ascending", () => {
    const t = computeTotals(
      [swap("b", "2026-03-01T10:00:00Z"), swap("a", "2026-03-01T10:00:00Z"), swap("z", "2026-03-09T10:00:00Z")],
      { asOf: AS_OF },
    );
    expect(t.firstTrade?.id).toBe("a");
    expect(t.lastTrade?.id).toBe("z");
  });

  it("fees include failed transactions and keep tips separate", () => {
    const t = computeTotals(
      [
        swap("1", "2026-03-01T10:00:00Z", { feeSol: 0.001, tipSol: 0.01 }),
        { id: "f", timestamp: 1772000000, kind: "failed", tokenIn: null, tokenOut: null, usdValue: null, feeSol: 0.002, tipSol: 0 },
      ],
      { asOf: AS_OF },
    );
    expect(t.feesSol).toBeCloseTo(0.003);
    expect(t.tipsSol).toBeCloseTo(0.01);
  });

  it("provenance strings end with the window", () => {
    const t = computeTotals([swap("1", "2026-03-01T10:00:00Z")], { asOf: AS_OF });
    expect(t.provenance.tradesCount).toMatch(/Window: 2026-01-01 to 2026-12-01 UTC\.$/);
  });
});

describe("CoinGecko-side totals", () => {
  it("volume of multi-hop-swap-rows.json is the max over the hops (6.86), one trade", () => {
    const raw = JSON.parse(readFileSync("fixtures/coingecko/multi-hop-swap-rows.json", "utf8"));
    const rows = parseWalletTradeRows(raw);
    expect(rows).toHaveLength(3);
    const t = coingeckoTotals(rows);
    expect(t.tradesCount).toBe(1);
    expect(t.volumeUsd).toBeCloseTo(6.864, 3);
    expect(t.volumeUsd).toBeLessThan(7);
  });

  it("counts distinct tokens on either leg minus non-token mints", () => {
    const rows = parseWalletTradeRows(JSON.parse(readFileSync("fixtures/coingecko/wallet-trades-Hq48-30d.json", "utf8")));
    const t = coingeckoTotals(rows);
    expect(t.tradesCount).toBe(16);
    expect(t.distinctTokens).toBeGreaterThan(0);
  });
});
