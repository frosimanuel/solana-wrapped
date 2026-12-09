/** SOLMOMENTS: SOL's high, low and worst day, each next to whether you traded that day. Pure; null means skip. */
import { formatMoney } from "@/lib/content/format";
import type { ReportExtras } from "@/lib/report/extras-schema";
import { longDay, windowNote } from "./shared";

export interface SolMoment {
  readonly kind: "high" | "low" | "worst";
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

  const highTraded = tradedOn(year.high.date);
  const lowTraded = tradedOn(year.low.date);
  const moments: SolMoment[] = [
    { kind: "high", line: `SOL's high: ${formatMoney(year.high.usd)} on ${longDay(year.high.date)}.${suffix(highTraded)}`, traded: highTraded },
    { kind: "low", line: `SOL's low: ${formatMoney(year.low.usd)} on ${longDay(year.low.date)}.${suffix(lowTraded)}`, traded: lowTraded },
  ];

  let hero = formatMoney(year.high.usd);
  if (year.worstDay.pct < 0) {
    const worstTraded = tradedOn(year.worstDay.date);
    const pct = Math.round(Math.abs(year.worstDay.pct));
    moments.push({ kind: "worst", line: `SOL's worst day: ${longDay(year.worstDay.date)}, down ${pct}%.${suffix(worstTraded)}`, traded: worstTraded });
    hero = `-${pct}%`;
  }
  return { setup: "SOL had some days.", hero, moments, window: windowNote(extras) };
}
