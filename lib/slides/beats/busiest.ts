/** BUSIEST: the busiest day in full (docs/design/story-arc.md section 5 pool). Pure; null means skip. */
import { formatCount, formatMoney } from "@/lib/content/format";
import type { ReportExtras } from "@/lib/report/extras-schema";
import { BUSIEST_MIN_SWAPS, labelIn, longDay, utcHour, windowNote } from "./shared";

export interface BusiestBeat {
  readonly setup: string;
  /** "94 trades". */
  readonly hero: string;
  readonly sentence: string;
  readonly date: string;
  readonly swaps: number;
  /** Null when the day has no priced volume: a $0 would be an invented number. */
  readonly volumeUsd: number | null;
  /** Always UTC ("05:00 UTC"), never the wallet's local time. */
  readonly hourLabel: string;
  readonly topToken: string | null;
  readonly window: string | null;
}

export function buildBusiest(extras: ReportExtras | undefined): BusiestBeat | null {
  const day = extras?.busiest;
  if (extras === undefined || day === undefined) return null;
  if (day.swaps < BUSIEST_MIN_SWAPS) return null;

  const hourLabel = utcHour(day.busiestHourUtc);
  const volumeUsd = day.volumeUsd > 0 ? day.volumeUsd : null;
  const moved = volumeUsd === null ? "" : `, about ${formatMoney(volumeUsd)} moved`;
  return {
    setup: "The busiest day.",
    hero: `${formatCount(day.swaps)} trades`,
    sentence: `${longDay(day.date)}: ${formatCount(day.swaps)} trades${moved}, at its peak around ${hourLabel}.`,
    date: day.date,
    swaps: day.swaps,
    volumeUsd,
    hourLabel,
    // The day's own leader only: `topToken` in older reports is the year's top by dollars (lib/report/consistency.ts).
    topToken: day.dayTopToken === undefined ? null : labelIn(extras, day.dayTopToken),
    window: windowNote(extras),
  };
}
