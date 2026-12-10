/** DAY1: the date of the first trade of the year (docs/design/story-arc.md 3.4). Pure; null means skip. */
import type { ReportExtras, TokenRef } from "@/lib/report/extras-schema";
import { BEAT_YEAR, HERO_MAX_CHARS, daysBetween, labelIn, plural, shortDay, windowNote } from "./shared";

export interface Day1Beat {
  readonly setup: string;
  /** "OCT 6". */
  readonly hero: string;
  readonly sentence: string;
  readonly date: string;
  readonly token: string;
  /** "January 1 to November 13" when the history was cut, else null. */
  readonly window: string | null;
}

/** `more`: report tokens kept outside the extras (the dead ones), so labels are judged over the whole report (R4-07). */
export function buildDay1(extras: ReportExtras | undefined, more: readonly TokenRef[] = []): Day1Beat | null {
  const first = extras?.firstSwap;
  if (extras === undefined || first === undefined) return null;
  if (Number(first.date.slice(0, 4)) !== BEAT_YEAR) return null;
  const windowStart = extras.coverage.windowStart;
  // A first swap earlier than the data window is inconsistent: say nothing rather than guess.
  if (windowStart !== undefined && first.date < windowStart) return null;

  const token = labelIn(extras, first.token, HERO_MAX_CHARS, more);
  // A report cut at the transaction cap covers a stretch, not the year (review 5).
  const span = extras.coverage.truncatedAt === undefined ? "year" : "stretch";
  // The kicker already says "your first trade of the year" (R4-06): the sentence only adds the token.
  let sentence = span === "year" ? `It was ${token}.` : `Your first trade of the ${span} was ${token}.`;
  const last = extras.lastSwap;
  if (last !== undefined) {
    const gap = daysBetween(first.date, last.date);
    if (gap === 0) sentence += " You made all of your trades that day.";
    if (gap > 0) sentence += ` Your last trade came ${plural(gap, "day", "days")} later.`;
  }
  return {
    setup: "Your first trade came on...",
    hero: shortDay(first.date).toUpperCase(),
    sentence,
    date: first.date,
    token,
    window: windowNote(extras),
  };
}
