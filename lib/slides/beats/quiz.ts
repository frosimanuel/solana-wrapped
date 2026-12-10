/**
 * QUIZ: one guess before the receipt (docs/design/story-arc.md). Pure and deterministic: the answer position is a hash of
 * the address, so a reload never reshuffles it. The answer is always a real number from this wallet; the wrong chips are
 * round buckets (Q1) or the wallet's own tokens and months (Q2, Q3). No statistic about other wallets, ever.
 */
import { formatCount } from "@/lib/content/format";
import type { ReportExtras, TokenRef } from "@/lib/report/extras-schema";
import { mostTradedToken } from "@/lib/report/consistency";
import { HERO_MAX_CHARS, hash32, labelIn, tokenPool, windowNote } from "./shared";

export type QuizKind = "trades" | "top-token" | "busiest-month";

export interface QuizChip {
  readonly label: string;
  readonly isAnswer: boolean;
  /** Q1 only: the bucket holds counts from `min` up to but not including `max` (absent max means no upper bound). */
  readonly min?: number;
  readonly max?: number;
}

export interface QuizBeat {
  readonly kind: QuizKind;
  readonly setup: string;
  readonly question: string;
  readonly chips: readonly QuizChip[];
  readonly answerIndex: number;
  readonly answerLabel: string;
  readonly rightLine: string;
  readonly wrongLine: string;
}

export interface QuizInput {
  readonly address: string;
  readonly tradeCount: number;
  readonly extras: ReportExtras | undefined;
  /** Report tokens kept outside the extras (the dead ones), so chip labels are judged over the whole report (R4-07). */
  readonly more?: readonly TokenRef[];
}

const SETUP = "Before the receipt: take a guess.";
export const TOP_TOKEN_QUESTION = "Which token did you trade most often?";
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"] as const;

function finish(kind: QuizKind, question: string, chips: readonly QuizChip[], answerIndex: number): QuizBeat {
  const answerLabel = chips[answerIndex]?.label ?? "";
  return { kind, setup: SETUP, question, chips, answerIndex, answerLabel, rightLine: "Right on.", wrongLine: `Not quite. It was ${answerLabel}.` };
}

/** 2, 3, 5, 10, 20, 30, 50, 100, ... up past `limit`. */
function ladder(limit: number): number[] {
  const edges: number[] = [];
  let decade = 1;
  while (edges.length === 0 || (edges[edges.length - 1] ?? 0) <= limit * 10) {
    for (const m of [1, 2, 3, 5]) {
      const edge = m * decade;
      if (edge >= 2) edges.push(edge);
    }
    decade *= 10;
  }
  return edges;
}

function rangeLabel(from: number, toExclusive: number): string {
  if (toExclusive - 1 === from) return formatCount(from);
  return `${formatCount(from)} to ${formatCount(toExclusive - 1)}`;
}

/** "Under 2" next to a "2" chip reads oddly (review 5, 5wnt): under 2 trades is just 1. */
function lowestLabel(e0: number): string {
  return e0 === 2 ? formatCount(1) : `Under ${formatCount(e0)}`;
}

function buildTrades(input: QuizInput): QuizBeat | null {
  const value = input.tradeCount;
  if (value < 2) return null;
  const edges = ladder(value);
  const atOrBelow = edges.filter((e) => e <= value).length;
  const answerIndex = Math.min(hash32(input.address) % 4, atOrBelow);
  // The first edge of the four chips: the answer chip is `answerIndex` steps in.
  const start = atOrBelow - 1 - answerIndex + 1;
  const [e0, e1, e2] = [edges[start], edges[start + 1], edges[start + 2]];
  if (e0 === undefined || e1 === undefined || e2 === undefined) return null;

  const chips: QuizChip[] = [
    { label: lowestLabel(e0), isAnswer: answerIndex === 0, min: 0, max: e0 },
    { label: rangeLabel(e0, e1), isAnswer: answerIndex === 1, min: e0, max: e1 },
    { label: rangeLabel(e1, e2), isAnswer: answerIndex === 2, min: e1, max: e2 },
    { label: `${formatCount(e2)} or more`, isAnswer: answerIndex === 3, min: e2 },
  ];
  const window = input.extras === undefined ? null : windowNote(input.extras);
  const question = window === null ? "How many trades did you make this year?" : `How many trades did you make from ${window}?`;
  const done = finish("trades", question, chips, answerIndex);
  return { ...done, answerLabel: formatCount(value), wrongLine: `Not quite. It was ${formatCount(value)}.` };
}

function sameToken(a: TokenRef, b: TokenRef): boolean {
  return a.mint === b.mint && a.symbol === b.symbol;
}

function buildTopToken(input: QuizInput): QuizBeat | null {
  const extras = input.extras;
  // The answer is the Top five's leader by swaps (lib/report/consistency.ts rule 1), never the top by dollars.
  const ranked = extras?.topTokens;
  const answer = ranked === undefined ? extras?.totals.topToken : mostTradedToken(ranked);
  if (extras === undefined || answer === undefined) return null;
  // D-063: a tie on swap count gives two right answers, so the question is skipped and the quiz moves on to the next kind.
  if (ranked !== undefined && ranked.length >= 2 && ranked[0]?.swaps === ranked[1]?.swaps) return null;

  const decoys = tokenPool(extras).filter((t) => !sameToken(t, answer)).slice(0, 3);
  if (decoys.length < 1) return null;
  const size = decoys.length + 1;
  const answerIndex = hash32(input.address) % size;
  const ordered: TokenRef[] = [...decoys];
  ordered.splice(answerIndex, 0, answer);
  const chips = ordered.map((t, i) => ({ label: labelIn(extras, t, HERO_MAX_CHARS, input.more ?? []), isAnswer: i === answerIndex }));
  // "Most often" is the swap count: the same ranking as the Top five and the receipt (lib/report/consistency.ts).
  return finish("top-token", TOP_TOKEN_QUESTION, chips, answerIndex);
}

function monthIndex(month: string): number {
  return Number(month.slice(5, 7)) - 1;
}

function buildBusiestMonth(input: QuizInput): QuizBeat | null {
  const monthly = input.extras?.rhythm?.monthly;
  if (input.extras === undefined || monthly === undefined || monthly.length < 3) return null;
  const sorted = [...monthly].sort((a, b) => b.swaps - a.swaps);
  const top = sorted[0];
  if (top === undefined || sorted[1]?.swaps === top.swaps) return null;

  // Decoys: the wallet's other active months, then calendar months inside the data window (never before it was cut).
  const windowStart = input.extras.coverage.windowStart;
  const truncatedAt = input.extras.coverage.truncatedAt;
  const lower = windowStart === undefined ? 0 : Number(windowStart.slice(5, 7)) - 1;
  const upper = truncatedAt === undefined ? 11 : Number(truncatedAt.slice(5, 7)) - 1;
  const answerMonth = monthIndex(top.month);
  const own = monthly.map((m) => monthIndex(m.month)).filter((m) => m !== answerMonth);
  const extra: number[] = [];
  for (let m = lower; m <= upper; m++) {
    if (m !== answerMonth && !own.includes(m)) extra.push(m);
  }
  const decoys = [...own, ...extra].slice(0, 3).sort((a, b) => a - b);
  if (decoys.length < 3) return null;

  const answerIndex = hash32(input.address) % 4;
  const ordered: number[] = [...decoys];
  ordered.splice(answerIndex, 0, answerMonth);
  const chips = ordered.map((m, i) => ({ label: MONTHS[m] ?? "", isAnswer: i === answerIndex }));
  return finish("busiest-month", "Which month was busiest?", chips, answerIndex);
}

/** The first kind in `order` that can be built from this wallet's data, or null when none can. */
export function buildQuiz(input: QuizInput, order: readonly QuizKind[]): QuizBeat | null {
  for (const kind of order) {
    let beat: QuizBeat | null = null;
    if (kind === "trades") beat = buildTrades(input);
    if (kind === "top-token") beat = buildTopToken(input);
    if (kind === "busiest-month") beat = buildBusiestMonth(input);
    if (beat !== null) return beat;
  }
  return null;
}
