import { cardModelForReport } from "@/lib/card/slide-model";
import { formatCount, formatMoney, formatMultiple } from "@/lib/content/format";
import { reconcileReport } from "@/lib/report/consistency";
import type { Report } from "@/lib/report/types";
import { shortAddress, toSlideViewModel } from "@/lib/slides/view-model";

/**
 * "You vs a friend": two finished reports, played as rounds. Pure over the reports' own render-time metrics, so every
 * number on the versus screens is one the wallet's own deck already shows, with the same provenance (Helius for activity,
 * CoinGecko for every dollar figure). Nothing here fetches, prices or estimates.
 */

export type Side = "a" | "b";
export type RoundWinner = Side | "tie";
export type DataSource = "helius" | "coingecko";

export const ROUND_IDS = ["trades", "active-days", "volume", "year-result", "vs-sol", "best-trade", "graveyard", "left-on-table"] as const;
export type RoundId = (typeof ROUND_IDS)[number];

export interface RoundSide {
  /** The raw figure, or null when the report has none (a missing best trade counts as no winning trade). */
  readonly value: number | null;
  /** The figure as the deck would print it. */
  readonly text: string;
}

export interface VersusRound {
  readonly id: RoundId;
  readonly title: string;
  readonly a: RoundSide;
  readonly b: RoundSide;
  readonly winner: RoundWinner;
  /** One plain sentence about the round, naming the winner by their handle. */
  readonly line: string;
  /** The joke title the round's winner takes home; null on a tie. */
  readonly award: string | null;
  /** A roast title for the other side, where the round has one; null on a tie. */
  readonly roast: string | null;
  /** Where the figure comes from. Every dollar figure is priced with CoinGecko. */
  readonly sources: readonly DataSource[];
}

export interface VersusPlayer {
  readonly address: string;
  readonly handle: string;
  /** The persona title the wallet's own card leads with, or null. */
  readonly persona: string | null;
}

export interface VersusResult {
  readonly a: VersusPlayer;
  readonly b: VersusPlayer;
  readonly rounds: readonly VersusRound[];
  readonly score: { readonly a: number; readonly b: number };
  readonly winner: RoundWinner;
  /** The closing line for the verdict screen. */
  readonly verdict: string;
}

type Better = "higher" | "lower";
/** What a missing metric means: "zero" reads it as nothing (no winning trade), "skip" makes the round unanswerable. */
type Missing = "zero" | "skip";

interface RoundDef {
  readonly id: RoundId;
  readonly title: string;
  readonly metric: string;
  readonly better: Better;
  readonly missing: Missing;
  readonly sources: readonly DataSource[];
  readonly format: (value: number | null) => string;
  /** The sentence for a decided round; `w` is the winner's handle, `l` the other one's, `wv` the winner's value. */
  readonly won: (w: string, l: string, wv: number) => string;
  readonly tied: string;
  readonly award: string;
  readonly roast?: string;
  /** When set, the roast is handed out only if this holds for the other side's value (a roast must be true of them). */
  readonly roastIf?: (loserValue: number) => boolean;
}

function lostMoney(value: number): boolean {
  return Math.round(value) < 0;
}

function signedMoney(value: number | null): string {
  if (value === null) return "No data";
  if (value === 0) return "$0";
  return `${value > 0 ? "+" : "-"}${formatMoney(value)}`;
}

function plainMoney(value: number | null): string {
  if (value === null) return "No data";
  if (value === 0) return "$0";
  return formatMoney(value);
}

function count(value: number | null, unit: string): string {
  if (value === null) return "No data";
  const n = formatCount(value);
  return `${n} ${unit}${Math.round(value) === 1 ? "" : "s"}`;
}

const ROUNDS: readonly RoundDef[] = [
  {
    id: "trades",
    title: "Who traded more",
    metric: "totals.swaps",
    better: "higher",
    missing: "zero",
    sources: ["helius"],
    format: (v) => count(v, "swap"),
    won: (w) => `${w} hit the swap button more often.`,
    tied: "Same number of swaps. Suspicious.",
    award: "Button Masher",
  },
  {
    id: "active-days",
    title: "Who showed up more",
    metric: "totals.activeDays",
    better: "higher",
    missing: "zero",
    sources: ["helius"],
    format: (v) => count(v, "active day"),
    won: (w) => `${w} was on-chain on more days this year.`,
    tied: "Same number of active days.",
    award: "Never Logs Off",
    roast: "Weekend Tourist",
  },
  {
    id: "volume",
    title: "Who moved more money",
    metric: "totals.volumeUsd",
    better: "higher",
    missing: "zero",
    sources: ["helius", "coingecko"],
    format: plainMoney,
    won: (w) => `${w} pushed more dollars through swaps.`,
    tied: "Same swap volume, to the dollar.",
    award: "Whale Energy",
  },
  {
    id: "year-result",
    title: "Who made more",
    metric: "pnl.totalUsd",
    better: "higher",
    missing: "skip",
    sources: ["helius", "coingecko"],
    format: signedMoney,
    won: (w, l) => `${w} ended the year ahead of ${l}.`,
    tied: "Dead even on the year's result.",
    award: "Bag Secured",
    roast: "Exit Liquidity",
    roastIf: lostMoney,
  },
  {
    id: "vs-sol",
    title: "Who beat just holding SOL",
    metric: "pnl.vsSolUsd",
    better: "higher",
    missing: "skip",
    sources: ["helius", "coingecko"],
    format: signedMoney,
    won: (w) => `Against simply holding SOL, ${w} did better.`,
    tied: "Both did exactly as well as holding SOL.",
    award: "Beat the Index",
    roast: "Should Have Held SOL",
    roastIf: lostMoney,
  },
  {
    id: "best-trade",
    title: "Best single trade",
    metric: "win.multiple",
    better: "higher",
    missing: "zero",
    sources: ["helius", "coingecko"],
    format: (v) => (v === null || v <= 0 ? "No winning trade" : formatMultiple(v)),
    won: (w) => `${w} caught the bigger move.`,
    tied: "Same best trade multiple.",
    award: "Sniper",
  },
  {
    id: "graveyard",
    title: "Smaller graveyard",
    metric: "graveyard.deadCount",
    better: "lower",
    missing: "skip",
    sources: ["helius", "coingecko"],
    format: (v) => count(v, "dead token"),
    won: (w) => `${w} buried fewer tokens.`,
    tied: "Same number of tokens in the ground.",
    award: "Clean Hands",
    roast: "Graveyard Keeper",
  },
  {
    id: "left-on-table",
    title: "Less left on the table",
    metric: "counterfactual.missedUsd",
    better: "lower",
    missing: "zero",
    sources: ["helius", "coingecko"],
    format: plainMoney,
    won: (w, _l, wv) => (Math.round(wv) === 0 ? `${w} left nothing on the table.` : `${w} sold too early for less.`),
    tied: "Neither left more on the table than the other.",
    award: "Diamond Timing",
    roast: "Biggest Fumble",
  },
];

function metricOf(report: Report, key: string): number | null {
  const value = report.metrics?.[key];
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function resolve(raw: number | null, missing: Missing): number | null {
  if (raw !== null) return raw;
  return missing === "zero" ? 0 : null;
}

/** Figures compared at the precision the screen prints, so two values that read the same never pick a winner. */
function comparable(def: RoundDef, value: number): number {
  if (def.id === "best-trade") return Math.round(value * 10) / 10;
  return Math.round(value);
}

function decide(def: RoundDef, a: number, b: number): RoundWinner {
  const ca = comparable(def, a);
  const cb = comparable(def, b);
  if (ca === cb) return "tie";
  const aAhead = def.better === "higher" ? ca > cb : ca < cb;
  return aAhead ? "a" : "b";
}

/** The value printed: a missing count reads as 0, a missing best trade keeps its own "No winning trade" wording. */
function shown(def: RoundDef, raw: number | null): number | null {
  if (raw !== null || def.id === "best-trade") return raw;
  return def.missing === "zero" ? 0 : null;
}

function lineFor(def: RoundDef, winner: RoundWinner, a: VersusPlayer, b: VersusPlayer, va: number, vb: number): string {
  if (winner === "tie") return def.tied;
  if (winner === "a") return def.won(a.handle, b.handle, va);
  return def.won(b.handle, a.handle, vb);
}

function playRound(def: RoundDef, ra: Report, rb: Report, a: VersusPlayer, b: VersusPlayer): VersusRound | null {
  const rawA = metricOf(ra, def.metric);
  const rawB = metricOf(rb, def.metric);
  const va = resolve(rawA, def.missing);
  const vb = resolve(rawB, def.missing);
  if (va === null || vb === null) return null;
  const winner = decide(def, va, vb);
  const line = lineFor(def, winner, a, b, va, vb);
  const loserValue = winner === "a" ? vb : va;
  const roasted = winner !== "tie" && def.roast !== undefined && (def.roastIf === undefined || def.roastIf(loserValue));
  return {
    id: def.id,
    title: def.title,
    a: { value: rawA, text: def.format(shown(def, rawA)) },
    b: { value: rawB, text: def.format(shown(def, rawB)) },
    winner,
    line,
    award: winner === "tie" ? null : def.award,
    roast: roasted ? (def.roast ?? null) : null,
    sources: def.sources,
  };
}

function playerOf(report: Report): VersusPlayer {
  let persona: string | null = null;
  try {
    persona = cardModelForReport(report).archetype;
  } catch {
    persona = null;
  }
  return { address: report.address, handle: shortAddress(report.address), persona };
}

function verdictLine(winner: RoundWinner, a: VersusPlayer, b: VersusPlayer, score: { readonly a: number; readonly b: number }): string {
  if (winner === "tie") return `${score.a} rounds each. Call it a draw and split the gas.`;
  const w = winner === "a" ? a : b;
  const won = winner === "a" ? score.a : score.b;
  const lost = winner === "a" ? score.b : score.a;
  return `${w.handle} takes it, ${won} rounds to ${lost}.`;
}

/**
 * The report as the wallet's own deck tells it: reconciled (lib/report/consistency.ts, as the deck, the receipt, the
 * books and the share card read it), with the metrics the deck computes at render time (`toSlideViewModel`) in place of
 * the ones stored at bake time. A stored report baked before a consistency rule still carries the old figures (mihao's
 * baked `graveyard.deadCount` 4 and `pnl.vsSolUsd` on a cut report, where the deck says 3 dead and shows no SOL
 * comparison), so the stored metrics are never read here.
 */
export function versusReport(report: Report): Report {
  const reconciled = reconcileReport(report);
  return { ...reconciled, metrics: { ...toSlideViewModel(reconciled).metrics } };
}

/**
 * Plays every round both reports' metrics can answer, in ROUND_IDS order, and scores them. Reads `report.metrics` as
 * given: callers with a stored or fresh report use `compareReports`, which reads the deck's own figures.
 */
export function compareFigures(ra: Report, rb: Report): VersusResult {
  const a = playerOf(ra);
  const b = playerOf(rb);
  const rounds = ROUNDS.map((def) => playRound(def, ra, rb, a, b)).filter((r): r is VersusRound => r !== null);
  const score = {
    a: rounds.filter((r) => r.winner === "a").length,
    b: rounds.filter((r) => r.winner === "b").length,
  };
  let winner: RoundWinner = "tie";
  if (score.a > score.b) winner = "a";
  if (score.b > score.a) winner = "b";
  return { a, b, rounds, score, winner, verdict: verdictLine(winner, a, b, score) };
}

/** Plays two wallets' reports as their own decks tell them (`versusReport`): no figure the deck does not show. */
export function compareReports(ra: Report, rb: Report): VersusResult {
  return compareFigures(versusReport(ra), versusReport(rb));
}

/** The shareable path of a versus page. */
export function versusPath(a: string, b: string): string {
  return `/vs/${encodeURIComponent(a)}/${encodeURIComponent(b)}`;
}
