import { describe, expect, it } from "vitest";
import { buildSolSeries } from "@/lib/report/pricing/price-series";
import type { BuyRecord, SellRecord } from "@/lib/report/pricing/types";
import { holdSolResultUsd } from "@/lib/report/stages/sol-hold";

// SOL/USD daily points: 100 on Mar 1, 200 on Jun 1, 150 on Dec 1 (the as-of day).
const MS = (day: string): number => Date.parse(`${day}T00:00:00Z`);
const sol = buildSolSeries([
  { timestampMs: MS("2026-03-01"), priceUsd: 100 },
  { timestampMs: MS("2026-06-01"), priceUsd: 200 },
  { timestampMs: MS("2026-12-01"), priceUsd: 150 },
]);
const unix = (day: string): number => MS(day) / 1000 + 3600;

function buy(mint: string, day: string, qty: number, costUsd: number): BuyRecord {
  return { mint, signature: `b-${mint}-${day}`, blockTime: unix(day), qty, unitPriceUsd: costUsd / qty, costUsd };
}
function sell(mint: string, day: string, qty: number, proceedsUsd: number): SellRecord {
  return { mint, signature: `s-${mint}-${day}`, blockTime: unix(day), qty, unitPriceUsd: proceedsUsd / qty, proceedsUsd };
}

describe("holdSolResultUsd (D-018 per-buy, D-021)", () => {
  it("prices each buy from its own buy day, held buys to the as-of day", () => {
    // A: $1000 on Mar 1 -> 1000 * (150/100 - 1) = +500. B: $1000 on Jun 1 -> 1000 * (150/200 - 1) = -250.
    const buys = [buy("A", "2026-03-01", 10, 1000), buy("B", "2026-06-01", 10, 1000)];
    expect(holdSolResultUsd(buys, [], sol, "2026-12-01")).toBeCloseTo(250, 9);
    // The old aggregate: 2000 * (150/100 - 1) = 1000, $750 higher.
  });

  it("uses the sell day for a buy that was sold, as-of for the one still held", () => {
    // A sold in full on Jun 1: 1000 * (200/100 - 1) = +1000. B held: 1000 * (150/200 - 1) = -250.
    const buys = [buy("A", "2026-03-01", 10, 1000), buy("B", "2026-06-01", 10, 1000)];
    const sells = [sell("A", "2026-06-01", 10, 3000)];
    expect(holdSolResultUsd(buys, sells, sol, "2026-12-01")).toBeCloseTo(750, 9);
    // The old aggregate would say 1000, $250 higher.
  });

  it("splits a partly sold buy: sold share to the sell day, the rest to the as-of day", () => {
    // 4 of 10 sold on Jun 1: 400 * (200/100 - 1) = +400; 600 held: 600 * (150/100 - 1) = +300.
    const buys = [buy("A", "2026-03-01", 10, 1000)];
    const sells = [sell("A", "2026-06-01", 4, 1200)];
    expect(holdSolResultUsd(buys, sells, sol, "2026-12-01")).toBeCloseTo(700, 9);
  });

  it("matches sells to the oldest buy of the same token first", () => {
    // Buys of A on Mar 1 ($1000, 10) and Jun 1 ($1000, 10); a sale of 10 on Jun 1 consumes the Mar 1 lot.
    // Mar lot: 1000 * (200/100 - 1) = +1000. Jun lot held: 1000 * (150/200 - 1) = -250.
    const buys = [buy("A", "2026-03-01", 10, 1000), buy("A", "2026-06-01", 10, 1000)];
    const sells = [sell("A", "2026-06-01", 10, 2500)];
    expect(holdSolResultUsd(buys, sells, sol, "2026-12-01")).toBeCloseTo(750, 9);
  });

  it("skips a buy whose day has no SOL price and returns 0 with no series", () => {
    const early = [buy("A", "2026-01-01", 10, 1000)];
    expect(holdSolResultUsd(early, [], sol, "2026-12-01")).toBe(0);
    expect(holdSolResultUsd([buy("A", "2026-03-01", 10, 1000)], [], null, "2026-12-01")).toBe(0);
  });
});
