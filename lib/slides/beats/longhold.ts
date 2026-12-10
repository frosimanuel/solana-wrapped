/** LONGHOLD: the longest hold, first buy to last sale. Pure; null means skip. */
import { formatDuration, formatMultiple } from "@/lib/content/format";
import type { ReportExtras, TokenRef } from "@/lib/report/extras-schema";
import { HERO_MAX_CHARS, labelIn, longDay, windowOf } from "./shared";

export interface LongHoldBeat {
  readonly setup: string;
  readonly hero: string;
  readonly sentence: string;
  readonly typicalLine: string | null;
  readonly fastestLine: string | null;
  readonly window: string | null;
}

/** `more`: report tokens kept outside the extras (the dead ones), so labels are judged over the whole report (R4-07). */
export function buildLongHold(extras: ReportExtras | undefined, more: readonly TokenRef[] = []): LongHoldBeat | null {
  const holds = extras?.holds;
  if (extras === undefined || holds === undefined) return null;
  const longest = holds.longest;
  // Under a day is BESTWORST's story, not a long hold.
  if (longest.days <= 0) return null;

  const token = labelIn(extras, longest.token, HERO_MAX_CHARS, more);
  const typicalLine = holds.medianDays === undefined ? null : `A typical hold was ${formatDuration(holds.medianDays)}.`;
  let fastestLine: string | null = null;
  const fastest = holds.fastest;
  if (fastest !== undefined) {
    const when = fastest.days === 0 ? "less than a day" : formatDuration(fastest.days);
    fastestLine = `Fastest: ${labelIn(extras, fastest.token, HERO_MAX_CHARS, more)}, ${formatMultiple(fastest.multiple)} in ${when}.`;
  }
  return {
    setup: "You held on.",
    hero: formatDuration(longest.days).toUpperCase(),
    sentence: `You held ${token} for ${formatDuration(longest.days)}, from your first buy on ${longDay(longest.from)} to your last sale on ${longDay(longest.to)}.`,
    typicalLine,
    fastestLine,
    window: windowOf(extras),
  };
}
