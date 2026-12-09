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
  /** Says the dollars are of the tokens we priced, when pricing was cut. Null otherwise. */
  readonly pricedNote: string | null;
  readonly window: string | null;
}

export function buildTop5(extras: ReportExtras | undefined): Top5Beat | null {
  const list = extras?.topTokens;
  if (extras === undefined || list === undefined || list.length < 3) return null;

  const count = list.length >= 5 ? 5 : 3;
  const rows: Top5Row[] = list.slice(0, count).map((t, i) => {
    const row = { rank: i + 1, label: labelIn(extras, t.token), swaps: t.swaps };
    return t.volumeUsd === undefined ? row : { ...row, volumeUsd: t.volumeUsd };
  });
  const first = rows[0];
  if (first === undefined) return null;

  let sentence = `Number one: ${first.label}, ${formatCount(first.swaps)} trades.`;
  const tied = rows.slice(1).filter((r) => r.swaps === first.swaps).map((r) => r.label);
  if (tied.length > 0) sentence += ` ${nameList(tied)} matched it.`;

  const priced = extras.coverage.pricedTopTokens;
  const pricedNote = priced === undefined ? null : `Trade counts cover every token; dollar volume is of the tokens we priced (the top ${priced}).`;
  return {
    setup: "The tokens you traded most often.",
    hero: first.label,
    sentence,
    rows,
    countdown: [...rows].reverse(),
    pricedNote,
    window: windowNote(extras),
  };
}
