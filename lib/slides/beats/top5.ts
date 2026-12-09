/** TOP5: the five most-traded tokens, counted down. Pure; null means skip. */
import { formatCount } from "@/lib/content/format";
import type { ReportExtras } from "@/lib/report/extras-schema";
import { labelIn, nameList, windowNote } from "./shared";

export interface Top5Row {
  readonly rank: number;
  readonly label: string;
  readonly swaps: number;
  readonly volumeUsd?: number;
}

export interface Top5Beat {
  readonly setup: string;
  /** Number one's name, within the token chip length. */
  readonly hero: string;
  readonly sentence: string;
  /** Rank order, 1 first. */
  readonly rows: readonly Top5Row[];
  /** The same rows, from the last place up to number one: the order the beat reveals them. */
  readonly countdown: readonly Top5Row[];
  /**
   * R2-08: when number one holds more than TOP5_ONE_TOKEN_SHARE of all trades the list is one token and some crumbs, so
   * the screen says that in one line ("775 of your 791 trades were GRAND.") and `rows` keeps number one only. Null otherwise.
   */
  readonly oneTokenLine: string | null;
  /** Says the dollars are of the tokens we priced, when pricing was cut. Null otherwise. */
  readonly pricedNote: string | null;
  readonly window: string | null;
}

/** Number one above this share of every trade makes the top five one line (R2-08: 4DaB, GRAND 775 of 791). */
export const TOP5_ONE_TOKEN_SHARE = 0.8;

/** `tradeCount`: the receipt's trade count, the denominator of the one-token line. Without it the list is never folded. */
export function buildTop5(extras: ReportExtras | undefined, tradeCount?: number): Top5Beat | null {
  const list = extras?.topTokens;
  if (extras === undefined || list === undefined || list.length < 3) return null;

  const count = list.length >= 5 ? 5 : 3;
  // Ties on the count go to the token that moved more dollars, then to the report's own order (Array.sort is stable).
  const ranked = [...list].sort((a, b) => b.swaps - a.swaps || (b.volumeUsd ?? -1) - (a.volumeUsd ?? -1));
  const rows: Top5Row[] = ranked.slice(0, count).map((t, i) => {
    const row = { rank: i + 1, label: labelIn(extras, t.token), swaps: t.swaps };
    return t.volumeUsd === undefined ? row : { ...row, volumeUsd: t.volumeUsd };
  });
  const first = rows[0];
  if (first === undefined) return null;

  let sentence = `Number one: ${first.label}, ${formatCount(first.swaps)} trades.`;
  const tied = rows.slice(1).filter((r) => r.swaps === first.swaps).map((r) => r.label);
  if (tied.length > 0) sentence += ` ${nameList(tied)} matched it.`;

  const isOneToken = tradeCount !== undefined && tradeCount > 0 && first.swaps / tradeCount > TOP5_ONE_TOKEN_SHARE;
  if (isOneToken) {
    const oneTokenLine = `${formatCount(first.swaps)} of your ${formatCount(tradeCount)} trades were ${first.label}.`;
    return {
      setup: "One token, almost every trade.",
      hero: first.label,
      sentence: oneTokenLine,
      rows: [first],
      countdown: [first],
      oneTokenLine,
      pricedNote: null,
      window: windowNote(extras),
    };
  }

  const priced = extras.coverage.pricedTopTokens;
  const pricedNote = priced === undefined ? null : `Trade counts cover every token; dollar volume is of the tokens we priced (the top ${priced}).`;
  return {
    setup: "The tokens you traded most often.",
    hero: first.label,
    sentence,
    rows,
    countdown: [...rows].reverse(),
    oneTokenLine: null,
    pricedNote,
    window: windowNote(extras),
  };
}
