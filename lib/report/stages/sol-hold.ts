import { solUsd } from "@/lib/report/pricing/lookup";
import { dayOfUnix } from "@/lib/report/pricing/dates";
import type { BuyRecord, DailySeries, SellRecord } from "@/lib/report/pricing/types";

interface Lot {
  readonly blockTime: number;
  readonly costUsd: number;
  readonly qty: number;
  remaining: number;
}

function byTime(a: { blockTime: number; signature: string }, b: { blockTime: number; signature: string }): number {
  if (a.blockTime !== b.blockTime) return a.blockTime - b.blockTime;
  if (a.signature < b.signature) return -1;
  if (a.signature > b.signature) return 1;
  return 0;
}

function holdGain(costUsd: number, fromDay: string, toDay: string, sol: DailySeries): number {
  const from = solUsd(sol, fromDay);
  const to = solUsd(sol, toDay);
  if (from.kind === "unpriced" || to.kind === "unpriced") return 0;
  return costUsd * (to.usd / from.usd - 1);
}

/**
 * D-018 / D-021: "if you had held SOL", per buy. Each buy's dollars are tracked from the buy day to the day they were
 * sold (sells consume the oldest buy of the same token first, a partly sold buy is split by quantity) or, while still
 * held, to the as-of day. Sum of boughtUsd_i * (solUsd(end_i) / solUsd(buyDay_i) - 1). A portion whose buy day or end
 * day has no SOL/USD point contributes nothing. Sells larger than the recorded buys (opening positions) are ignored.
 */
export function holdSolResultUsd(buys: readonly BuyRecord[], sells: readonly SellRecord[], sol: DailySeries | null, asOfDay: string): number {
  if (sol === null) return 0;
  const lotsByMint = new Map<string, Lot[]>();
  for (const b of [...buys].sort(byTime)) {
    if (!(b.qty > 0) || !(b.costUsd > 0)) continue;
    const lots = lotsByMint.get(b.mint) ?? [];
    lots.push({ blockTime: b.blockTime, costUsd: b.costUsd, qty: b.qty, remaining: b.qty });
    lotsByMint.set(b.mint, lots);
  }
  let total = 0;
  for (const s of [...sells].sort(byTime)) {
    const lots = lotsByMint.get(s.mint) ?? [];
    let left = s.qty;
    for (const lot of lots) {
      if (left <= 0) break;
      if (lot.remaining <= 0 || lot.blockTime > s.blockTime) continue;
      const taken = Math.min(lot.remaining, left);
      lot.remaining -= taken;
      left -= taken;
      total += holdGain(lot.costUsd * (taken / lot.qty), dayOfUnix(lot.blockTime), dayOfUnix(s.blockTime), sol);
    }
  }
  for (const lots of lotsByMint.values()) {
    for (const lot of lots) {
      if (lot.remaining <= 0) continue;
      total += holdGain(lot.costUsd * (lot.remaining / lot.qty), dayOfUnix(lot.blockTime), asOfDay, sol);
    }
  }
  return total;
}
