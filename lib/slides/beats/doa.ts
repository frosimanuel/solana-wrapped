/** DOA: how long the dead tokens lived after you first traded them. Pure; null means skip. */
import { formatDuration } from "@/lib/content/format";
import { labelTokens, nameList, plural, windowOf } from "./shared";
import type { GraveyardInput } from "./survivors";

export interface DoaBeat {
  readonly setup: string;
  /** The shortest life, in days: "3 DAYS", or "UNDER A DAY" when it was gone the day you first traded it. */
  readonly hero: string;
  readonly sentence: string;
  /** "3 of the 6 tokens we checked have stopped trading." or null when the denominator is unknown. */
  readonly context: string | null;
  readonly window: string | null;
}

function lifeText(days: number): string {
  if (days === 0) return "less than a day";
  return formatDuration(days);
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
    sentence = `All ${rows.length} were gone the day you first traded them.`;
    if (min > 0) sentence = `All ${rows.length} lasted ${formatDuration(min)} after you first traded them.`;
  } else {
    const shortest = nameList(rows.filter((r) => r.days === min).map((r) => r.label));
    const longest = nameList(rows.filter((r) => r.days === max).map((r) => r.label));
    sentence = `Shortest life: ${shortest}, ${lifeText(min)}. Longest: ${longest}, ${lifeText(max)}.`;
  }

  const context = checkedCount === null ? null : `${dead.length} of the ${checkedCount} tokens we checked have stopped trading.`;
  return {
    setup: "Dead on arrival.",
    hero: Math.round(min) === 0 ? "UNDER A DAY" : plural(min, "DAY", "DAYS"),
    sentence,
    context,
    window: windowOf(extras),
  };
}
