import { reconcileReport } from "@/lib/report/consistency";
import type { Report } from "@/lib/report/types";
import {
  LEDGER_COST_BASIS_METHOD,
  LEDGER_SCHEMA_VERSION,
  type Ledger,
  type LedgerDailyRow,
  type LedgerPosition,
  type LedgerSeed,
} from "./types";

export interface BuildLedgerOptions {
  /** The price stage's per-token rows (LEDGER_V1=1 runs only). Absent: the ledger is built from the Report alone. */
  readonly seed?: LedgerSeed;
  /** Mint to display name, as the metrics stage resolved them. Report names win; then these; then the short mint. */
  readonly symbols?: Readonly<Record<string, string>>;
}

const PROVENANCE = {
  trades: "Helius getTransactionsForAddress + parsed-events; moving-average cost basis per token, priced swaps only",
  prices: "CoinGecko onchain token OHLCV (day, USD) and coins/solana/market_chart/range for SOL/USD",
  deathDates: "CoinGecko onchain OHLCV day candles: last day with trading volume above the graveyard threshold",
} as const;

function shortMint(mint: string): string {
  return `${mint.slice(0, 4)}…${mint.slice(-4)}`;
}

/** Every display name the Report itself carries, by mint. */
function reportSymbols(report: Report): Map<string, string> {
  const out = new Map<string, string>();
  const add = (mint: string | undefined, symbol: string | undefined): void => {
    if (mint === undefined || symbol === undefined || symbol === "" || out.has(mint)) return;
    out.set(mint, symbol);
  };
  const e = report.extras;
  for (const s of report.sections) if (s.kind === "graveyard") for (const t of s.tokens) add(t.mint, t.symbol);
  for (const t of e?.topTokens ?? []) add(t.token.mint, t.token.symbol);
  add(e?.totals.topToken?.mint, e?.totals.topToken?.symbol);
  add(e?.firstSwap?.token.mint, e?.firstSwap?.token.symbol);
  add(e?.lastSwap?.token.mint, e?.lastSwap?.token.symbol);
  add(e?.win?.token.mint, e?.win?.token.symbol);
  add(e?.loss?.token.mint, e?.loss?.token.symbol);
  add(e?.moves?.biggestBuy?.token.mint, e?.moves?.biggestBuy?.token.symbol);
  add(e?.moves?.biggestSale?.token.mint, e?.moves?.biggestSale?.token.symbol);
  add(e?.holds?.longest.token.mint, e?.holds?.longest.token.symbol);
  for (const h of e?.holdings?.top ?? []) add(h.token.mint, h.token.symbol);
  return out;
}

function deathDates(report: Report): Map<string, string> {
  const out = new Map<string, string>();
  for (const s of report.sections) if (s.kind === "graveyard") for (const t of s.tokens) out.set(t.mint, t.deathDate);
  return out;
}

function emptyPosition(mint: string, symbol: string): LedgerPosition {
  return {
    mint,
    symbol,
    source: "report",
    boughtQty: null,
    boughtUsd: null,
    buys: null,
    soldQty: null,
    soldUsd: null,
    sells: null,
    swaps: null,
    volumeUsd: null,
    avgCostUsd: null,
    heldQty: null,
    holdingValueUsd: null,
    realizedUsd: null,
    unrealizedUsd: null,
    pnlUsd: null,
    firstActivity: null,
    lastActivity: null,
    deathDate: null,
    status: "unknown",
  };
}

/**
 * Report-only positions: the tokens the Report names, with only the fields it states for them. Top tokens give swaps and
 * volume; the graveyard gives the death date and the wallet's first touch; the year's first and last swap give one
 * token's first and last activity. Win, loss and biggest moves are single sales, not the token's totals, so they are
 * not used as a token's PnL.
 */
function reportPositions(report: Report, name: (mint: string) => string): LedgerPosition[] {
  const rows = new Map<string, LedgerPosition>();
  const upsert = (mint: string, patch: Partial<LedgerPosition>): void => {
    const current = rows.get(mint) ?? emptyPosition(mint, name(mint));
    rows.set(mint, { ...current, ...patch });
  };
  const e = report.extras;
  for (const t of e?.topTokens ?? []) {
    if (t.token.mint === undefined) continue;
    upsert(t.token.mint, { swaps: t.swaps, volumeUsd: t.volumeUsd ?? null });
  }
  const deaths = deathDates(report);
  for (const g of e?.graveyardDetails ?? []) upsert(g.mint, { firstActivity: g.firstTradedAt });
  for (const [mint, deathDate] of deaths) upsert(mint, { deathDate, status: "dead" });
  if (e?.firstSwap?.token.mint !== undefined) {
    const mint = e.firstSwap.token.mint;
    upsert(mint, { firstActivity: rows.get(mint)?.firstActivity ?? e.firstSwap.date });
  }
  if (e?.lastSwap?.token.mint !== undefined) upsert(e.lastSwap.token.mint, { lastActivity: e.lastSwap.date });
  return [...rows.values()];
}

/** Report-only daily rows: the year's active days with their swap counts, and SOL/USD where the report holds that day. */
function reportDailyRows(report: Report): LedgerDailyRow[] {
  const e = report.extras;
  const solByDay = new Map<string, number>(e?.solYear?.points ?? []);
  return (e?.rhythm?.activeDays ?? []).map((d) => ({
    date: d.date,
    swaps: d.swaps,
    boughtUsd: null,
    soldUsd: null,
    solUsd: solByDay.get(d.date) ?? null,
    holdSolResultUsd: null,
  }));
}

function byActivity(a: LedgerPosition, b: LedgerPosition): number {
  const volume = (b.volumeUsd ?? -1) - (a.volumeUsd ?? -1);
  if (volume !== 0) return volume;
  return a.mint < b.mint ? -1 : 1;
}

/**
 * Pure: a Report (plus, when the pipeline kept one, the price stage's seed) to a Ledger. No clock, no cache, no
 * provider. lastSyncedAt is the report's generatedAt, the moment the underlying data was pulled.
 */
export function buildLedger(reportArg: Report, options: BuildLedgerOptions = {}): Ledger {
  // One report, one story (lib/report/consistency.ts): the books read the reconciled report, as the deck
  // (lib/slides/view-model.ts), the receipt (lib/receipt/build.ts) and the share card do. A token the wallet traded after
  // its candle death date is not in the graveyard here either.
  const report = reconcileReport(reportArg);
  const names = reportSymbols(report);
  const name = (mint: string): string => names.get(mint) ?? options.symbols?.[mint] ?? shortMint(mint);
  const { seed } = options;
  const positions =
    seed === undefined
      ? reportPositions(report, name)
      : seed.positions.map((p): LedgerPosition => ({ ...p, symbol: name(p.mint), source: "pricing-ledger" }));
  const story = report.extras?.solStory;
  return {
    schemaVersion: LEDGER_SCHEMA_VERSION,
    address: report.address,
    year: report.year,
    lastSyncedAt: report.generatedAt,
    source: seed === undefined ? "report" : "pricing-ledger",
    costBasisMethod: LEDGER_COST_BASIS_METHOD,
    positions: [...positions].sort(byActivity),
    dailyRows: seed === undefined ? reportDailyRows(report) : [...seed.dailyRows],
    solHold:
      story === undefined
        ? null
        : { yourResultUsd: story.yourResultUsd, holdSolResultUsd: story.holdSolResultUsd, solFromUsd: story.solFromUsd, solToUsd: story.solToUsd },
    coverage: report.coverage ?? null,
    provenance: PROVENANCE,
  };
}
