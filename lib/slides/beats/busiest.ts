/** BUSIEST: the busiest day in full (docs/design/story-arc.md section 5 pool). Pure; null means skip. */
import { formatCount, formatMoney } from "@/lib/content/format";
import type { ReportExtras, TokenRef } from "@/lib/report/extras-schema";
import { BUSIEST_MIN_SWAPS, HERO_MAX_CHARS, friendlyUtcHour, labelIn, windowNote } from "./shared";

export interface BusiestBeat {
  readonly setup: string;
  /** "94 trades". */
  readonly hero: string;
  /**
   * R2-14: what the hero and the date line do not say: the dollars moved that day. The date, the count and the peak hour
   * are already on screen, so the sentence never repeats them. Empty when the day has no priced volume.
   */
  readonly sentence: string;
  readonly date: string;
  readonly swaps: number;
  /** Null when the day has no priced volume: a $0 would be an invented number. */
  readonly volumeUsd: number | null;
  /** Always UTC, said as people say it ("around 5 am UTC"), never the wallet's local time. */
  readonly hourLabel: string;
  readonly topToken: string | null;
  readonly window: string | null;
}

/** `more`: report tokens kept outside the extras (the dead ones), so labels are judged over the whole report (R4-07). */
export function buildBusiest(extras: ReportExtras | undefined, more: readonly TokenRef[] = []): BusiestBeat | null {
  const day = extras?.busiest;
  if (extras === undefined || day === undefined) return null;
  if (day.swaps < BUSIEST_MIN_SWAPS) return null;

  const hourLabel = `around ${friendlyUtcHour(day.busiestHourUtc)}`;
  const volumeUsd = day.volumeUsd > 0 ? day.volumeUsd : null;
  return {
    setup: "The busiest day.",
    hero: `${formatCount(day.swaps)} trades`,
    sentence: volumeUsd === null ? "" : `About ${formatMoney(volumeUsd)} moved that day.`,
    date: day.date,
    swaps: day.swaps,
    volumeUsd,
    hourLabel,
    // The day's own leader only: `topToken` in older reports is the year's top by dollars (lib/report/consistency.ts).
    topToken: day.dayTopToken === undefined ? null : labelIn(extras, day.dayTopToken, HERO_MAX_CHARS, more),
    window: windowNote(extras),
  };
}
