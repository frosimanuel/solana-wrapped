/**
 * DOA: how soon each dead token stopped trading after your first trade of it (never the token's whole life: the count
 * starts at your first trade, lib/report/consistency.ts rule 2). Pure; null means skip.
 */
import { formatDuration } from "@/lib/content/format";
import { makeLabeler } from "@/lib/content/token-label";
import { HERO_MAX_CHARS, labelPool, nameList, plural, windowOf } from "./shared";
import type { GraveyardInput } from "./survivors";

export interface DoaBeat {
  readonly setup: string;
  /** The shortest span, in days: "3 DAYS", or "SAME DAY" when it had no $100 day after the day you first traded it. */
  readonly hero: string;
  readonly sentence: string;
  /** "3 of the 6 tokens we checked have stopped trading." or null when the denominator is unknown. */
  readonly context: string | null;
  readonly window: string | null;
}

/** "quiet from the day you first traded it" (R5-03: no $100 day after it) or "dead 3 days after your first trade". */
export function deadAfterText(days: number): string {
  if (days === 0) return "quiet from the day you first traded it";
  return `dead ${formatDuration(days)} after your first trade`;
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

  // R4-07: judged over the whole report (the extras and every dead token), so a name reads the same on every screen.
  const label = makeLabeler(labelPool(extras, dead.map((t) => ({ symbol: t.symbol, mint: t.mint }))));
  const rows = known.map((t) => ({ label: label(t, HERO_MAX_CHARS), days: lives.get(t.mint) ?? 0 }));
  const min = Math.min(...rows.map((r) => r.days));
  const max = Math.max(...rows.map((r) => r.days));

  let sentence: string;
  if (min === max) {
    sentence = `All ${rows.length} had no $100 day after the day you first traded them.`;
    if (min > 0) sentence = `All ${rows.length} stopped trading ${formatDuration(min)} after your first trade.`;
  } else {
    const shortest = nameList(rows.filter((r) => r.days === min).map((r) => r.label));
    const longest = nameList(rows.filter((r) => r.days === max).map((r) => r.label));
    sentence = `Quickest: ${shortest}, ${deadAfterText(min)}. Slowest: ${longest}, ${deadAfterText(max)}.`;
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
