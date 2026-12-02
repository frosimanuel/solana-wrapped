import { STABLE_MINTS, WSOL_MINT } from "@/lib/report/pricing/constants";
import { dayOfUnix } from "@/lib/report/pricing/dates";
import { solUsd } from "@/lib/report/pricing/lookup";
import type { SwapReferencePrice } from "@/lib/report/pricing/price-series";
import type { DailySeries, Leg, PnlEvent } from "@/lib/report/pricing/types";

export type SwapReference = SwapReferencePrice;

function isCash(mint: string): boolean {
  return mint === WSOL_MINT || STABLE_MINTS.has(mint);
}

function cashUsd(leg: Leg, day: string, sol: DailySeries | null): number | null {
  if (STABLE_MINTS.has(leg.mint)) return leg.amount;
  const price = solUsd(sol, day);
  if (price.kind === "unpriced") return null;
  return leg.amount * price.usd;
}

/**
 * Spec 3.3 step 1, second branch: the wallet's own swaps give a USD price per token (cash leg value over token
 * amount) for series that have no current price, which is every dead token. Swaps with no SOL or stable leg, or
 * with an unpriced SOL day, give nothing.
 */
export function swapReferencesByMint(events: readonly PnlEvent[], sol: DailySeries | null): Map<string, SwapReference[]> {
  const byMint = new Map<string, SwapReference[]>();
  for (const e of events) {
    if (e.kind !== "swap") continue;
    const cashLeg = [e.legIn, e.legOut].find((leg) => isCash(leg.mint));
    const tokenLeg = [e.legIn, e.legOut].find((leg) => !isCash(leg.mint));
    if (cashLeg === undefined || tokenLeg === undefined || !(tokenLeg.amount > 0)) continue;
    const value = cashUsd(cashLeg, dayOfUnix(e.blockTime), sol);
    if (value === null || !(value > 0)) continue;
    const list = byMint.get(tokenLeg.mint) ?? [];
    list.push({ timestamp: e.blockTime, usd: value / tokenLeg.amount });
    byMint.set(tokenLeg.mint, list);
  }
  return byMint;
}
