import type { WalletEvent } from "@/lib/events/types";
import { LAMPORTS_PER_SOL } from "@/lib/events/types";
import type { Counterfactuals, SellCounterfactual } from "@/lib/report/pricing";
import type { RegretSeries } from "@/lib/report/extras-schema";
import { dayOfUnix, diffDays } from "@/lib/report/pricing/dates";
import { closeUsd, solUsd } from "@/lib/report/pricing/lookup";
import type { DailySeries, Ledger, Mint } from "@/lib/report/pricing/types";
import { dollarMints, holdSolResultUsd } from "./sol-hold";
import { computeTotals } from "@/lib/report/totals";
import type { ActivityEvent, Totals } from "@/lib/report/totals/types";
import { computeWaveFacts, type WaveFacts } from "./wave-extras";

/** Compact, JSON-safe result of the price stage. Everything later stages need; no Maps, no raw candles. */
export interface TokenFacts {
  readonly mint: Mint;
  readonly usdTraded: number;
  readonly firstTradeDay: string;
}

export interface WinLoss {
  readonly mint: Mint;
  readonly usd: number;
  readonly multiple: number;
  /** The latest buy on or before the sale; null when the ledger holds no earlier buy (airdrop, earlier year). */
  readonly boughtAt: string | null;
  readonly soldAt: string;
  readonly holdDays: number;
}

export interface CounterfactualRow {
  readonly kind: "missed" | "dodged";
  readonly mint: Mint;
  readonly soldAt: string;
  readonly peakAt: string | null;
  readonly daysBetween: number | null;
  readonly multiple: number | null;
  readonly missedUsd: number | null;
  readonly priced: boolean;
  /** Dodged rows only. */
  readonly salePriceUsd?: number;
  readonly lowAt?: string | null;
  readonly diedAt?: string | null;
  readonly dropPct?: number | null;
  readonly savedUsd?: number;
}

export interface GraveyardRow {
  readonly mint: Mint;
  readonly status: string;
  readonly diedOn: string | null;
  readonly firstTradedAt: string;
}

export interface PricingSummary {
  readonly asOf: string;
  readonly totals: Totals;
  readonly pnl: { readonly totalUsd: number; readonly realizedUsd: number; readonly unrealizedUsd: number; readonly boughtUsd: number };
  readonly win: WinLoss | null;
  readonly loss: WinLoss | null;
  readonly counterfactuals: readonly CounterfactualRow[];
  readonly headline: { readonly mint: Mint; readonly soldAt: string; readonly peakMultiple: number } | null;
  readonly graveyard: readonly GraveyardRow[];
  /** The lead counterfactual's daily closes (regret chart); the symbol is a placeholder that assemble replaces. */
  readonly regretSeries?: RegretSeries;
  readonly tokens: readonly TokenFacts[];
  readonly topToken: Mint | null;
  readonly busiestVolumeUsd: number;
  readonly airdrops: { readonly count: number; readonly valueUsd: number; readonly best: { readonly mint: Mint; readonly usd: number } | null };
  readonly fees: { readonly sol: number; readonly usd: number; readonly failedCount: number };
  /** fromUsd/toUsd: first event day to the last daily point (the slide's SOL move). holdUsd: per-buy hold result (D-021). */
  readonly sol: { readonly fromUsd: number; readonly toUsd: number; readonly holdUsd: number } | null;
  /** Wave C facts (D1). Optional so summaries persisted before Wave C still load. */
  readonly wave?: WaveFacts;
  readonly counts: {
    readonly unpricedSwaps: number;
    readonly noBasis: number;
    readonly unpricedHoldings: number;
    readonly noPriceHistory: number;
    readonly feesUnknown: boolean;
  };
}

export interface SummarizeInput {
  readonly events: readonly WalletEvent[];
  readonly ledger: Ledger;
  readonly counterfactuals: Counterfactuals;
  readonly sol: DailySeries | null;
  readonly series: ReadonlyMap<Mint, DailySeries>;
  readonly graveyard: readonly GraveyardRow[];
  readonly asOf: Date;
}

function isoDay(unix: number): string {
  return dayOfUnix(unix);
}

function lamportsToSol(lamports: number): number {
  return Number(BigInt(Math.round(lamports))) / Number(LAMPORTS_PER_SOL);
}

function swapUsdBySignature(ledger: Ledger): Map<string, number> {
  const out = new Map<string, number>();
  for (const s of ledger.sells) out.set(s.signature, s.proceedsUsd);
  for (const b of ledger.buys) if (!out.has(b.signature)) out.set(b.signature, b.costUsd);
  return out;
}

function toActivity(events: readonly WalletEvent[], usd: ReadonlyMap<string, number>): ActivityEvent[] {
  const out: ActivityEvent[] = [];
  for (const e of events) {
    const feeSol = lamportsToSol(e.feeLamports);
    const base = { id: e.signature, timestamp: e.blockTime, feeSol, tipSol: 0 };
    if (e.failed) {
      out.push({ ...base, kind: "failed", tokenIn: null, tokenOut: null, usdValue: null });
    } else if (e.kind === "swap") {
      if (e.circular) continue;
      out.push({ ...base, kind: "swap", tokenIn: e.tokenIn?.mint ?? null, tokenOut: e.tokenOut?.mint ?? null, usdValue: usd.get(e.signature) ?? null });
    } else if (e.kind === "airdrop") {
      out.push({ ...base, kind: "airdrop", tokenIn: null, tokenOut: e.asset.mint, usdValue: null });
    } else {
      out.push({ ...base, kind: "transfer", tokenIn: null, tokenOut: null, usdValue: null });
    }
  }
  return out;
}

export function winLoss(ledger: Ledger, mint: Mint | null, side: "win" | "loss"): WinLoss | null {
  if (mint === null) return null;
  const evidence = side === "win" ? ledger.biggest.winEvidence : ledger.biggest.lossEvidence;
  if (evidence.length === 0) return null;
  const token = ledger.perToken.get(mint);
  if (token === undefined) return null;
  const proceeds = evidence.reduce((s, r) => s + r.proceedsUsd, 0);
  const basis = evidence.reduce((s, r) => s + r.basisUsd, 0);
  const pnl = proceeds - basis;
  const isRightSide = side === "win" ? pnl > 0 : pnl < 0;
  if (!isRightSide || basis <= 0 || proceeds <= 0) return null;
  const lastSell = evidence.map((r) => r.blockTime).sort((a, b) => b - a)[0] as number;
  // The buy that this sale closes is the latest one on or before it; a sale with no earlier buy has no buy date.
  const buyTimes = ledger.buys.filter((b) => b.mint === mint && b.blockTime <= lastSell).map((b) => b.blockTime);
  const latestBuy = buyTimes.length === 0 ? undefined : Math.max(...buyTimes);
  const boughtAt = latestBuy === undefined ? null : isoDay(latestBuy);
  const soldAt = isoDay(lastSell);
  const holdDays = boughtAt === null ? 0 : Math.max(0, diffDays(boughtAt, soldAt));
  return { mint, usd: Math.abs(pnl), multiple: proceeds / basis, boughtAt, soldAt, holdDays };
}

/** Percent fall from the sale price to the window's lowest close; null when there is no candle to measure. */
function dropPctOf(s: SellCounterfactual): number | null {
  if (s.lowUsd === null || !(s.sellPriceUsd > 0)) return null;
  return Math.min(100, Math.max(0, (1 - s.lowUsd / s.sellPriceUsd) * 100));
}

function laterDay(a: string, b: string): string {
  return a >= b ? a : b;
}

/**
 * A dodged sale's death date is the graveyard's for the same token, and never before the sale itself: the wallet's own
 * sale proves the token traded that day (lib/report/consistency.ts rule 2).
 */
function diedAtOf(s: SellCounterfactual, graveDiedOn: string | undefined): string | null {
  if (!s.deadAtEnd) return null;
  const candleDeath = graveDiedOn ?? s.deathDay;
  return candleDeath === null ? s.day : laterDay(candleDeath, s.day);
}

function dodgedRow(s: SellCounterfactual, graveDiedOn: string | undefined): CounterfactualRow {
  return {
    kind: "dodged",
    mint: s.mint,
    soldAt: s.day,
    peakAt: null,
    daysBetween: null,
    multiple: null,
    missedUsd: null,
    priced: true,
    salePriceUsd: s.sellPriceUsd,
    lowAt: s.lowDay,
    diedAt: diedAtOf(s, graveDiedOn),
    dropPct: dropPctOf(s),
    savedUsd: s.savedUsd,
  };
}

export function summarize(input: SummarizeInput): PricingSummary {
  const { events, ledger, counterfactuals, sol, series } = input;
  const usd = swapUsdBySignature(ledger);
  const activity = toActivity(events, usd);
  const asOfDay = input.asOf.toISOString().slice(0, 10);
  const totals = computeTotals(activity, { asOf: asOfDay });

  const busiestDate = totals.busiestDay?.date ?? null;
  const busiestVolumeUsd = activity
    .filter((a) => a.kind === "swap" && busiestDate !== null && isoDay(a.timestamp) === busiestDate)
    .reduce((s, a) => s + (a.usdValue ?? 0), 0);

  const tokens: TokenFacts[] = [];
  for (const [mint, t] of ledger.perToken) {
    const first = events.find((e) => e.kind === "swap" && (e.tokenOut?.mint === mint || e.tokenIn?.mint === mint));
    tokens.push({ mint, usdTraded: t.tradedUsd, firstTradeDay: isoDay(first === undefined ? events[0]?.blockTime ?? 0 : first.blockTime) });
  }
  tokens.sort((a, b) => b.usdTraded - a.usdTraded || (a.mint < b.mint ? -1 : 1));

  const graveDeaths = new Map<string, string>();
  for (const g of input.graveyard) if (g.status === "dead" && g.diedOn !== null) graveDeaths.set(g.mint, g.diedOn);
  const cfRows: CounterfactualRow[] = [];
  for (const s of counterfactuals.sells) {
    if (s.outcome === "dodged") {
      cfRows.push(dodgedRow(s, graveDeaths.get(s.mint)));
      continue;
    }
    if (s.outcome !== "missed" || s.minor) continue;
    cfRows.push({
      kind: "missed",
      mint: s.mint,
      soldAt: s.day,
      peakAt: s.peakDay,
      daysBetween: s.daysToPeak,
      multiple: s.ratio,
      missedUsd: s.missedUsd,
      priced: true,
    });
  }
  const unpricedMints = new Set<string>();
  for (const n of counterfactuals.notQualified) {
    if (n.kind === "sell" && n.reason === "no-price-history" && !unpricedMints.has(n.mint)) {
      unpricedMints.add(n.mint);
      const sell = ledger.sells.find((s) => s.signature === n.signature);
      const soldAt = sell === undefined ? asOfDay : isoDay(sell.blockTime);
      cfRows.push({ kind: "missed", mint: n.mint, soldAt, peakAt: null, daysBetween: null, multiple: null, missedUsd: null, priced: false });
    }
  }

  const head = counterfactuals.headline;
  const headline =
    head !== null && head.kind === "missed" && head.item.ratio !== null
      ? { mint: head.item.mint, soldAt: head.item.day, peakMultiple: head.item.ratio }
      : null;

  const airdropEvents = events.filter((e) => e.kind === "airdrop" && !e.failed);
  let airdropValue = 0;
  let best: { mint: Mint; usd: number } | null = null;
  for (const e of airdropEvents) {
    if (e.kind !== "airdrop") continue;
    const lookup = closeUsd(series.get(e.asset.mint), isoDay(e.blockTime), sol);
    if (lookup.kind === "unpriced") continue;
    const value = lookup.usd * Number(e.asset.amount);
    airdropValue += value;
    if (best === null || value > best.usd) best = { mint: e.asset.mint, usd: value };
  }

  let feesUsd = 0;
  for (const e of events) {
    if (e.feeLamports <= 0) continue;
    const lookup = solUsd(sol, isoDay(e.blockTime));
    if (lookup.kind !== "unpriced") feesUsd += lamportsToSol(e.feeLamports) * lookup.usd;
  }

  const solPoints = sol === null ? [] : [...sol.candles.values()].sort((a, b) => (a.day < b.day ? -1 : 1));
  const firstEventDay = events[0] === undefined ? null : isoDay(events[0].blockTime);
  const fromLookup = firstEventDay === null ? null : solUsd(sol, firstEventDay);
  const lastPoint = solPoints[solPoints.length - 1];
  const hasSol = fromLookup !== null && fromLookup.kind !== "unpriced" && lastPoint !== undefined;
  const solInfo = hasSol ? { fromUsd: fromLookup.usd, toUsd: lastPoint.close, holdUsd: holdSolResultUsd(ledger.buys, ledger.sells, sol, asOfDay, dollarMints(input.series)) } : null;

  const boughtUsd = ledger.buys.reduce((s, b) => s + b.costUsd, 0);

  return {
    asOf: input.asOf.toISOString(),
    totals,
    pnl: {
      totalUsd: ledger.totals.totalPnlUsd,
      realizedUsd: ledger.totals.realizedUsd,
      unrealizedUsd: ledger.totals.unrealizedUsd,
      boughtUsd,
    },
    win: winLoss(ledger, ledger.biggest.winToken, "win"),
    loss: winLoss(ledger, ledger.biggest.lossToken, "loss"),
    counterfactuals: cfRows,
    headline,
    graveyard: input.graveyard,
    tokens,
    topToken: tokens[0]?.mint ?? null,
    busiestVolumeUsd,
    airdrops: { count: totals.airdropsCount, valueUsd: airdropValue, best },
    fees: { sol: totals.feesSol, usd: feesUsd, failedCount: events.filter((e) => e.failed && e.feeLamports > 0).length },
    sol: solInfo,
    wave: computeWaveFacts({
      events,
      ledger,
      totals,
      sol,
      missedTotalUsd: cfRows.reduce((t, r) => t + (r.kind === "missed" && r.priced ? r.missedUsd ?? 0 : 0), 0),
      savedTotalUsd: cfRows.reduce((t, r) => t + (r.kind === "dodged" ? r.savedUsd ?? 0 : 0), 0),
    }),
    counts: {
      unpricedSwaps: ledger.coverage.counts.unpricedSwaps,
      noBasis: ledger.coverage.counts.noBasis,
      unpricedHoldings: ledger.coverage.counts.unpricedHoldings,
      noPriceHistory: ledger.coverage.counts.noPriceHistory,
      feesUnknown: ledger.coverage.feesUnknown,
    },
  };
}
