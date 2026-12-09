/**
 * DOA: how soon each dead token stopped trading after your first trade of it (never the token's whole life: the count
 * starts at your first trade, lib/report/consistency.ts rule 2). Pure; null means skip.
 */
import { formatDuration } from "@/lib/content/format";
import { labelTokens, nameList, plural, windowOf } from "./shared";
import type { GraveyardInput } from "./survivors";

export interface DoaBeat {
  readonly setup: string;
  /** The shortest span, in days: "3 DAYS", or "SAME DAY" when it stopped trading the day you first traded it. */
  readonly hero: string;
  readonly sentence: string;
  /** "3 of the 6 tokens we checked have stopped trading." or null when the denominator is unknown. */
  readonly context: string | null;
  readonly window: string | null;
}

/** "the day you first traded it" or "3 days after your first trade". */
export function deadAfterText(days: number): string {
  if (days === 0) return "the day you first traded it";
  return `${formatDuration(days)} after your first trade`;
}

export function buildDoa(input: GraveyardInput): DoaBeat | null {
  const { dead, checkedCount, extras } = input;
  if (dead === null) return null;
  const lives = new Map((extras?.graveyardDetails ?? []).map((d) => [d.mint, d.livedDays]));
  // Order follows graveyardDetails (the life data), so ties are named in a stable order.
  const deadByMint = new Map(dead.map((t) => [t.mint, t]));
  const known = (extras?.graveyardDetails ?? []).flatMap((d) => {
    const t = deadByMint.get(d.mint);
    return t === undefined ? [] : [t];
  });
  if (known.length < 2) return null;

  const labels = labelTokens(known.map((t) => ({ symbol: t.symbol, mint: t.mint })));
  const rows = known.map((t, i) => ({ label: labels[i] ?? t.symbol, days: lives.get(t.mint) ?? 0 }));
  const min = Math.min(...rows.map((r) => r.days));
  const max = Math.max(...rows.map((r) => r.days));

  let sentence: string;
  if (min === max) {
    sentence = `All ${rows.length} stopped trading the day you first traded them.`;
    if (min > 0) sentence = `All ${rows.length} stopped trading ${formatDuration(min)} after your first trade.`;
  } else {
    const shortest = nameList(rows.filter((r) => r.days === min).map((r) => r.label));
    const longest = nameList(rows.filter((r) => r.days === max).map((r) => r.label));
    sentence = `Quickest: ${shortest}, dead ${deadAfterText(min)}. Slowest: ${longest}, dead ${deadAfterText(max)}.`;
  }

  const context = checkedCount === null ? null : `${dead.length} of the ${checkedCount} tokens we checked have stopped trading.`;
  return {
    setup: Math.round(min) === 0 ? "Dead on arrival." : "Gone fast.",
    hero: Math.round(min) === 0 ? "SAME DAY" : plural(min, "DAY", "DAYS"),
    sentence,
    context,
    window: windowOf(extras),
  };
}
