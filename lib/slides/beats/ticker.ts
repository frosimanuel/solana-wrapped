/** TICKER: the small print as short facts. Each fact is computed or left out; fewer than two skips the beat. */
import { formatCount, formatMoney } from "@/lib/content/format";
import type { ReportExtras } from "@/lib/report/extras-schema";
import { perpsLine } from "@/lib/slides/copy";
import { BUSIEST_MIN_SWAPS, plural, windowNote } from "./shared";

export interface TickerBeat {
  readonly setup: string;
  readonly facts: readonly string[];
  readonly window: string | null;
}

const MAX_FACTS = 5;
const MIN_SHOWN_USD = 0.01;

/** `perpsTxCount`: the wallet's Jupiter Perps transactions (report coverage); a line only above zero. */
export function buildTicker(extras: ReportExtras | undefined, perpsTxCount = 0): TickerBeat | null {
  if (extras === undefined) return null;
  const facts: string[] = [];

  const fees = extras.fees;
  if (fees !== undefined && fees.usd > 0) facts.push(`${formatMoney(fees.usd)} in network fees.`);
  if (fees !== undefined && fees.failedCount > 0) facts.push(`${plural(fees.failedCount, "failed attempt", "failed attempts")}.`);

  const airdrops = extras.airdrops;
  if (airdrops !== undefined && airdrops.count > 0) {
    const noun = airdrops.count === 1 ? "free token landed" : "free tokens landed";
    // A $0 value is never shown: free tokens are only valued when a price exists, and a value under a cent would read
    // "worth about $0.00" (review 5, 4DaB).
    const worth = airdrops.valueUsd >= MIN_SHOWN_USD ? `, worth about ${formatMoney(airdrops.valueUsd)}` : "";
    facts.push(`${airdrops.count} ${noun} in your wallet${worth}.`);
  }

  const busiest = extras.busiest;
  if (busiest !== undefined && busiest.swaps >= BUSIEST_MIN_SWAPS) facts.push(`${formatCount(busiest.swaps)} trades in one day.`);

  if (perpsTxCount > 0) facts.push(perpsLine(perpsTxCount));

  if (facts.length < 2) return null;
  return { setup: "And the small print.", facts: facts.slice(0, MAX_FACTS), window: windowNote(extras) };
}
