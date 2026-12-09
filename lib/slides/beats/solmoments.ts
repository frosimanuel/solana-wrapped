/** SOLMOMENTS: SOL's worst day next to whether you traded that day. High and low live on SolYear. Pure; null means skip. */
import type { ReportExtras } from "@/lib/report/extras-schema";
import { longDay, windowNote } from "./shared";

export interface SolMoment {
  readonly kind: "worst";
  readonly line: string;
  /** Null when we cannot say: no day list, or the day is before the data window. */
  readonly traded: boolean | null;
}

export interface SolMomentsBeat {
  readonly setup: string;
  readonly hero: string;
  readonly moments: readonly SolMoment[];
  readonly window: string | null;
}

export function buildSolMoments(extras: ReportExtras | undefined): SolMomentsBeat | null {
  const year = extras?.solYear;
  if (extras === undefined || year === undefined) return null;
  if (year.high.usd === year.low.usd) return null;

  const activeDays = extras.rhythm?.activeDays;
  const windowStart = extras.coverage.windowStart;
  // A day before the wallet's first trade says nothing about the wallet: no clause (R4a, a newcomer's three "did not").
  const firstTradeDay = activeDays === undefined ? undefined : activeDays.map((d) => d.date).sort()[0];
  const tradedOn = (date: string): boolean | null => {
    if (activeDays === undefined) return null;
    if (windowStart !== undefined && date < windowStart) return null;
    if (firstTradeDay !== undefined && date < firstTradeDay) return null;
    return activeDays.some((d) => d.date === date);
  };
  const suffix = (traded: boolean | null): string => {
    if (traded === null) return "";
    return traded ? " You traded that day." : " You did not trade that day.";
  };

  // SolYear already shows the high and the low: this screen keeps only what is new, the worst day and whether you traded.
  if (!(year.worstDay.pct < 0)) return null;
  const worstTraded = tradedOn(year.worstDay.date);
  const pct = Math.round(Math.abs(year.worstDay.pct));
  // The hero carries the percent, so the line says only the day.
  const moments: SolMoment[] = [{ kind: "worst", line: `SOL's worst day: ${longDay(year.worstDay.date)}.${suffix(worstTraded)}`, traded: worstTraded }];
  const hero = `-${pct}%`;
  return { setup: "SOL had some days.", hero, moments, window: windowNote(extras) };
}
