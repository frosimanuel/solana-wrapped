/** SOLYEAR: what SOL did, and (when honest) what holding it would have done next to you. Pure; null means skip. */
import { formatMoney } from "@/lib/content/format";
import type { ReportExtras } from "@/lib/report/extras-schema";
import { hasSolStakes, isRecentCut, longDay, shortDay, signedMoney, windowNote } from "./shared";

export interface SolYearComparison {
  readonly plainSol: string;
  readonly you: string;
  readonly sentence: string;
}

export interface SolYearBeat {
  readonly setup: string;
  /** "DOWN 33%", "UP 50%" or "FLAT". */
  readonly hero: string;
  readonly sentence: string;
  readonly extremesLine: string | null;
  /** SOL's own price line. Never the wallet's. Null without a baked year. */
  readonly line: { readonly points: readonly (readonly [string, number])[]; readonly label: string } | null;
  readonly comparison: SolYearComparison | null;
  readonly window: string | null;
}

const FLAT_UNDER_PCT = 1;

function heroOf(from: number, to: number): string {
  const move = ((to - from) / from) * 100;
  if (!Number.isFinite(move) || Math.abs(move) < FLAT_UNDER_PCT) return "FLAT";
  const pct = Math.round(Math.abs(move));
  return move < 0 ? `DOWN ${pct}%` : `UP ${pct}%`;
}

export function buildSolYear(extras: ReportExtras | undefined): SolYearBeat | null {
  if (extras === undefined) return null;
  const end = extras.coverage.truncatedAt;
  const isWhole = end === undefined;
  // SOL's line always starts January 1 (consistency rule 3); a newest-first cut ends it on the report day.
  const window = isRecentCut(extras) && end !== undefined ? `January 1 to ${longDay(end)}` : windowNote(extras);
  const story = extras.solStory;
  // solToUsd is the price at bake time: it only matches the story when the window was not cut.
  let comparison: SolYearComparison | null = null;
  if (story !== undefined && isWhole && hasSolStakes(story)) {
    const plainSol = signedMoney(story.holdSolResultUsd);
    const you = signedMoney(story.yourResultUsd);
    comparison = { plainSol, you, sentence: `If you had just held SOL: ${plainSol}. You: ${you}.` };
  }

  const year = extras.solYear;
  if (year !== undefined) {
    return {
      setup: "Meanwhile, SOL, Solana's own token.",
      hero: heroOf(year.first.usd, year.last.usd),
      sentence: `SOL went from ${formatMoney(year.first.usd)} on ${shortDay(year.first.date)} to ${formatMoney(year.last.usd)} on ${shortDay(year.last.date)}.`,
      extremesLine: `High: ${formatMoney(year.high.usd)} on ${shortDay(year.high.date)}. Low: ${formatMoney(year.low.usd)} on ${shortDay(year.low.date)}.`,
      line: { points: year.points, label: "SOL's price, not your chart. Daily closes, drawn weekly." },
      comparison,
      window,
    };
  }

  if (story === undefined || !isWhole) return null;
  return {
    setup: "Meanwhile, SOL, Solana's own token.",
    hero: heroOf(story.solFromUsd, story.solToUsd),
    sentence: `SOL went from ${formatMoney(story.solFromUsd)} to ${formatMoney(story.solToUsd)} while you were trading.`,
    extremesLine: null,
    line: null,
    comparison,
    window,
  };
}
