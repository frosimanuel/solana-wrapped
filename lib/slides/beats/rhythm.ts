/** RHYTHM: active days over a calendar of real days (docs/design/story-arc.md 3.5). Pure; null means skip. */
import { formatCount, formatDuration, formatMoney } from "@/lib/content/format";
import type { ReportExtras } from "@/lib/report/extras-schema";
import { BUSIEST_MIN_SWAPS, friendlyUtcHour, longDay, plural, windowNote } from "./shared";

export interface RhythmBeat {
  readonly setup: string;
  /** The count of active days, as text. */
  readonly hero: string;
  readonly sentence: string;
  /** One dot per real active day: the dot strip is exactly this list. */
  readonly dots: readonly { readonly date: string; readonly swaps: number }[];
  readonly streakLine: string | null;
  readonly breakLine: string | null;
  readonly window: string | null;
}

export interface RhythmOptions {
  /** True when the same deck shows the busiest-day screen: the busiest day is its fact, so this sentence leaves it out. */
  readonly busiestShown?: boolean;
  /** Real UTC days in the calendar window (first day to last, both counted); lets the sentence say "N of M days". */
  readonly windowDays?: number;
}

/** Under this many days a quiet stretch is not news. */
const BREAK_MIN_DAYS = 2;

/**
 * The rhythm sentence when the busiest day has its own screen (R1-07): only what the rhythm itself shows, from the
 * report's day list and quiet stretch. "N of M days" only when the window is known and holds every active day.
 */
function rhythmOnlySentence(activeDays: number, windowDays: number | undefined, quietDays: number | undefined): string {
  const hasWindow = windowDays !== undefined && windowDays >= activeDays;
  const isEveryDay = hasWindow && windowDays === activeDays;
  if (isEveryDay) return `You traded on all ${activeDays} days, not one day off.`;
  const base = hasWindow ? `You traded on ${activeDays} of ${windowDays} days.` : `You traded on ${activeDays} days.`;
  const hasQuiet = quietDays !== undefined && quietDays >= BREAK_MIN_DAYS;
  return hasQuiet ? `${base} Your longest break was ${formatDuration(quietDays)}.` : base;
}

export function buildRhythm(extras: ReportExtras | undefined, options: RhythmOptions = {}): RhythmBeat | null {
  const rhythm = extras?.rhythm;
  if (extras === undefined || rhythm === undefined) return null;
  const dots = rhythm.activeDays;
  if (dots.length < 2) return null;

  let sentence = `You traded on ${dots.length} days.`;
  const busiest = extras.busiest;
  if (options.busiestShown === true) {
    sentence = rhythmOnlySentence(dots.length, options.windowDays, rhythm.longestBreak?.days);
  } else if (busiest !== undefined && busiest.swaps >= BUSIEST_MIN_SWAPS) {
    const moved = busiest.volumeUsd > 0 ? `, about ${formatMoney(busiest.volumeUsd)} moved` : "";
    // R4-06: the hero already says how many days; the line starts at the busiest one.
    sentence = `Your busiest was ${longDay(busiest.date)}: ${formatCount(busiest.swaps)} trades${moved}, at its peak around ${friendlyUtcHour(busiest.busiestHourUtc)}.`;
  } else {
    const top = dots.reduce((best, d) => (d.swaps > best.swaps ? d : best), dots[0] ?? { date: "", swaps: 0 });
    // A day tied with another is not the busiest (review 5: "Your busiest was January 9: 1 trades" on two 1-trade days).
    const isUniqueTop = top.swaps > 0 && dots.filter((d) => d.swaps === top.swaps).length === 1;
    if (isUniqueTop) sentence = `Your busiest was ${longDay(top.date)}: ${plural(top.swaps, "trade", "trades")}.`;
  }

  const streak = rhythm.longestStreak;
  const quiet = rhythm.longestBreak;
  return {
    setup: "Here is when you traded.",
    hero: String(dots.length),
    sentence,
    dots,
    streakLine: streak !== undefined && streak.days >= 2 ? `Longest streak: ${formatDuration(streak.days)} in a row, ${longDay(streak.from)} to ${longDay(streak.to)}.` : null,
    breakLine: quiet === undefined ? null : `Longest quiet stretch: ${formatDuration(quiet.days)}, ${longDay(quiet.from)} to ${longDay(quiet.to)}.`,
    window: windowNote(extras),
  };
}
