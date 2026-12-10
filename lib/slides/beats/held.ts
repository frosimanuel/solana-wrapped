/** HELD: what is still in the wallet now. Pure; null means skip. $0 rows are never shown as value. */
import { formatMoney } from "@/lib/content/format";
import type { ReportExtras, TokenRef } from "@/lib/report/extras-schema";
import { HERO_MAX_CHARS, labelIn, plural, windowNote } from "./shared";

export interface HeldRow {
  readonly label: string;
  readonly valueUsd: number;
}

export interface HeldBeat {
  readonly setup: string;
  readonly hero: string;
  readonly rows: readonly HeldRow[];
  readonly sentence: string;
  /** True when the balance snapshot was cut, so the rows are the top of a longer list. */
  readonly truncated: boolean;
  readonly window: string | null;
}

/** `more`: report tokens kept outside the extras (the dead ones), so labels are judged over the whole report (R4-07). */
export function buildHeld(extras: ReportExtras | undefined, more: readonly TokenRef[] = []): HeldBeat | null {
  const holdings = extras?.holdings;
  if (extras === undefined || holdings === undefined) return null;
  const priced = holdings.top.filter((r) => r.valueUsd > 0).sort((a, b) => b.valueUsd - a.valueUsd);
  if (priced.length === 0) return null;

  const rows = priced.map((r) => ({ label: labelIn(extras, r.token, HERO_MAX_CHARS, more), valueUsd: r.valueUsd }));

  let sentence: string;
  let total = holdings.totalValueUsd;
  if (holdings.truncated) {
    // Only the visible rows are known: say so, and total those.
    total = rows.reduce((sum, r) => sum + r.valueUsd, 0);
    sentence = `We could only see part of the wallet. The top five we could see are worth about ${formatMoney(total)}.`;
  } else {
    sentence = `You are still holding ${plural(holdings.count, "token", "tokens")}, worth about ${formatMoney(total)}.`;
  }
  return {
    setup: "And what is left?",
    hero: formatMoney(total),
    rows,
    sentence,
    truncated: holdings.truncated,
    window: windowNote(extras),
  };
}
