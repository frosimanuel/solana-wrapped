/** FEES: failed attempts and network fees. Pure; null means skip. */
import { formatMoney } from "@/lib/content/format";
import type { ReportExtras } from "@/lib/report/extras-schema";
import { plural, windowOf } from "./shared";

export interface FeesBeat {
  readonly setup: string;
  readonly hero: string;
  readonly sentence: string;
  readonly window: string | null;
}

export function buildFees(extras: ReportExtras | undefined): FeesBeat | null {
  const fees = extras?.fees;
  if (fees === undefined) return null;
  const hasFailed = fees.failedCount > 0;
  const hasFees = fees.usd > 0;
  if (!hasFailed && !hasFees) return null;

  const failed = `${plural(fees.failedCount, "failed attempt", "failed attempts")}`;
  const money = formatMoney(fees.usd);
  let sentence: string;
  if (hasFailed && hasFees) {
    sentence = `${failed}, ${money} in fees.`;
  } else if (hasFailed) {
    sentence = `${failed}.`;
  } else {
    sentence = `${money} in network fees.`;
  }
  return {
    setup: "The cost of trying.",
    hero: hasFailed ? String(fees.failedCount) : money,
    sentence,
    window: windowOf(extras),
  };
}
