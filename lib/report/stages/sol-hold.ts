import { STABLE_MINTS } from "@/lib/report/pricing/constants";
import { solUsd } from "@/lib/report/pricing/lookup";
import { dayOfUnix } from "@/lib/report/pricing/dates";
import type { BuyRecord, DailySeries, Mint, SellRecord } from "@/lib/report/pricing/types";

/** A token counts as a dollar when every daily USD close we hold for it is within this share of $1. */
export const DOLLAR_BAND = 0.05;
/** Fewer daily closes than this prove nothing about a peg: a new token near $1 for a week is not a stablecoin. */
export const DOLLAR_MIN_CLOSES = 14;

/**
 * Mints that behave like a dollar: USDC and USDT, plus any token whose daily USD series (at least DOLLAR_MIN_CLOSES
 * closes) never leaves $1 +/- DOLLAR_BAND. Built from the series the pricing step already fetched; no extra call.
 */
export function dollarMints(series: ReadonlyMap<Mint, DailySeries>): ReadonlySet<Mint> {
  const out = new Set<Mint>(STABLE_MINTS);
  for (const [mint, s] of series) {
    if (s.denomination !== "usd") continue;
    const closes = [...s.candles.values()].map((c) => c.close);
    const isLongEnough = closes.length >= DOLLAR_MIN_CLOSES;
    const isPegged = closes.every((c) => Math.abs(c - 1) <= DOLLAR_BAND);
    if (isLongEnough && isPegged) out.add(mint);
  }
  return out;
}

/** A buy of one dollar paid with another dollar (USDC to USX, eUSX to USX): moving between stablecoins, not a bet. */
export function isDollarConversion(b: BuyRecord, dollars: ReadonlySet<Mint>): boolean {
  return b.paidMint !== undefined && dollars.has(b.paidMint) && dollars.has(b.mint);
}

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
 *
 * R3: a buy that only moved between two dollars (`dollars`, see dollarMints) is left out. Nobody chose between SOL and
 * a stablecoin swap; pricing it against SOL turned a stablecoin routine into "+$2,627 ahead of holding SOL".
 */
export function holdSolResultUsd(
  buys: readonly BuyRecord[],
  sells: readonly SellRecord[],
  sol: DailySeries | null,
  asOfDay: string,
  dollars: ReadonlySet<Mint> = STABLE_MINTS,
): number {
  if (sol === null) return 0;
  const lotsByMint = new Map<string, Lot[]>();
  for (const b of [...buys].sort(byTime)) {
    if (!(b.qty > 0) || !(b.costUsd > 0)) continue;
    if (isDollarConversion(b, dollars)) continue;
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
