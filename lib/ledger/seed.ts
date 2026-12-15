import { dayOfUnix } from "@/lib/report/pricing/dates";
import { solUsd } from "@/lib/report/pricing/lookup";
import type { DailySeries, Ledger as PricingLedger, Mint } from "@/lib/report/pricing/types";
import { holdSolResultUsd } from "@/lib/report/stages/sol-hold";
import { LEDGER_SCHEMA_VERSION, type LedgerDailyRow, type LedgerSeed, type LedgerSeedPosition, type PositionStatus } from "./types";

/** One successful wallet event, reduced to what the ledger needs. */
export interface SeedEvent {
  readonly blockTime: number;
  readonly mints: readonly Mint[];
  readonly isSwap: boolean;
}

export interface SeedInput {
  readonly ledger: Pick<PricingLedger, "perToken" | "buys" | "sells">;
  /** Successful events only (failed transactions moved nothing). */
  readonly events: readonly SeedEvent[];
  readonly graveyard: readonly { readonly mint: Mint; readonly status: string; readonly diedOn: string | null }[];
  readonly sol: DailySeries | null;
  readonly asOfDay: string;
  /** Mints that behave like a dollar (sol-hold.ts dollarMints), left out of the SOL comparison as the report does. */
  readonly dollars: ReadonlySet<Mint>;
}

function endOfDayUnix(day: string): number {
  return Date.parse(`${day}T23:59:59Z`) / 1000;
}

function statusOf(heldQty: number, dust: boolean, deathDate: string | null): PositionStatus {
  if (deathDate !== null) return "dead";
  const isHeld = heldQty > 0 && !dust;
  return isHeld ? "held" : "closed";
}

function pnlOf(realizedUsd: number, unrealizedUsd: number | null, heldQty: number): number | null {
  if (unrealizedUsd !== null) return realizedUsd + unrealizedUsd;
  return heldQty > 0 ? null : realizedUsd;
}

function sumBy<T>(rows: readonly T[], pick: (row: T) => number): number {
  return rows.reduce((s, r) => s + pick(r), 0);
}

function seedPositions(input: SeedInput): LedgerSeedPosition[] {
  const { ledger, events } = input;
  const deaths = new Map<Mint, string>();
  for (const g of input.graveyard) if (g.status === "dead" && g.diedOn !== null) deaths.set(g.mint, g.diedOn);

  const swaps = new Map<Mint, number>();
  const first = new Map<Mint, number>();
  const last = new Map<Mint, number>();
  for (const e of events) {
    for (const mint of new Set(e.mints)) {
      if (e.isSwap) swaps.set(mint, (swaps.get(mint) ?? 0) + 1);
      if (e.blockTime < (first.get(mint) ?? Number.POSITIVE_INFINITY)) first.set(mint, e.blockTime);
      if (e.blockTime > (last.get(mint) ?? Number.NEGATIVE_INFINITY)) last.set(mint, e.blockTime);
    }
  }

  const out: LedgerSeedPosition[] = [];
  for (const t of ledger.perToken.values()) {
    const buys = ledger.buys.filter((b) => b.mint === t.mint);
    const sells = ledger.sells.filter((s) => s.mint === t.mint);
    const firstAt = first.get(t.mint);
    const lastAt = last.get(t.mint);
    const deathDate = deaths.get(t.mint) ?? null;
    out.push({
      mint: t.mint,
      boughtQty: sumBy(buys, (b) => b.qty),
      boughtUsd: sumBy(buys, (b) => b.costUsd),
      buys: buys.length,
      soldQty: sumBy(sells, (s) => s.qty),
      soldUsd: sumBy(sells, (s) => s.proceedsUsd),
      sells: sells.length,
      swaps: swaps.get(t.mint) ?? 0,
      volumeUsd: t.tradedUsd,
      avgCostUsd: t.qty > 0 ? t.avgCostUsd : null,
      heldQty: t.qty,
      holdingValueUsd: t.holdingValueUsd,
      realizedUsd: t.realizedUsd,
      unrealizedUsd: t.unrealizedUsd,
      pnlUsd: pnlOf(t.realizedUsd, t.unrealizedUsd, t.qty),
      firstActivity: firstAt === undefined ? null : dayOfUnix(firstAt),
      lastActivity: lastAt === undefined ? null : dayOfUnix(lastAt),
      deathDate,
      status: statusOf(t.qty, t.dust, deathDate),
    });
  }
  return out;
}

/**
 * One row per day the wallet swapped, plus the as-of day, so the last row's SOL comparison is the report's own number.
 * holdSolResultUsd reuses the D-021 per-buy function over the buys and sells up to the end of that day.
 */
function seedDailyRows(input: SeedInput): LedgerDailyRow[] {
  const { ledger, sol, asOfDay } = input;
  const swapsByDay = new Map<string, number>();
  for (const e of input.events) {
    if (!e.isSwap) continue;
    const day = dayOfUnix(e.blockTime);
    swapsByDay.set(day, (swapsByDay.get(day) ?? 0) + 1);
  }
  const days = [...new Set([...swapsByDay.keys(), asOfDay])].filter((d) => d <= asOfDay).sort();
  return days.map((day) => {
    const end = endOfDayUnix(day);
    const buysToDate = ledger.buys.filter((b) => b.blockTime <= end);
    const sellsToDate = ledger.sells.filter((s) => s.blockTime <= end);
    const price = solUsd(sol, day);
    return {
      date: day,
      swaps: swapsByDay.get(day) ?? 0,
      boughtUsd: sumBy(buysToDate.filter((b) => dayOfUnix(b.blockTime) === day), (b) => b.costUsd),
      soldUsd: sumBy(sellsToDate.filter((s) => dayOfUnix(s.blockTime) === day), (s) => s.proceedsUsd),
      solUsd: price.kind === "unpriced" ? null : price.usd,
      holdSolResultUsd: sol === null ? null : holdSolResultUsd(buysToDate, sellsToDate, sol, day, input.dollars),
    };
  });
}

/** Pure. Built inside the price stage while the pricing ledger is still in memory; zero provider calls. */
export function buildLedgerSeed(input: SeedInput): LedgerSeed {
  return { schemaVersion: LEDGER_SCHEMA_VERSION, positions: seedPositions(input), dailyRows: seedDailyRows(input) };
}
