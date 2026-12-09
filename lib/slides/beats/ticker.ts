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

/**
 * Facts an earlier screen of the same deck already shows (D-070, R1-07): the small print leaves them out, so it only
 * says what no other screen said. `receipt`: the receipt's Fees and Failed rows are on screen. `busiest`: the
 * busiest-day screen is in the deck.
 */
export interface TickerShownElsewhere {
  readonly receipt?: boolean;
  readonly busiest?: boolean;
}

/** `perpsTxCount`: the wallet's Jupiter Perps transactions (report coverage); a line only above zero. */
export function buildTicker(extras: ReportExtras | undefined, perpsTxCount = 0, shown: TickerShownElsewhere = {}): TickerBeat | null {
  if (extras === undefined) return null;
  const facts: string[] = [];

  const fees = extras.fees;
  const isReceiptShown = shown.receipt === true;
  if (!isReceiptShown && fees !== undefined && fees.usd > 0) facts.push(`${formatMoney(fees.usd)} in network fees.`);
  if (!isReceiptShown && fees !== undefined && fees.failedCount > 0) facts.push(`${plural(fees.failedCount, "failed attempt", "failed attempts")}.`);

  const airdrops = extras.airdrops;
  if (airdrops !== undefined && airdrops.count > 0) {
    const noun = airdrops.count === 1 ? "free token landed" : "free tokens landed";
    // A $0 value is never shown: free tokens are only valued when a price exists, and a value under a cent would read
    // "worth about $0.00" (review 5, 4DaB).
    const worth = airdrops.valueUsd >= MIN_SHOWN_USD ? `, worth about ${formatMoney(airdrops.valueUsd)}` : "";
    facts.push(`${airdrops.count} ${noun} in your wallet${worth}.`);
  }

  const busiest = extras.busiest;
  if (shown.busiest !== true && busiest !== undefined && busiest.swaps >= BUSIEST_MIN_SWAPS) facts.push(`${formatCount(busiest.swaps)} trades in one day.`);

  if (perpsTxCount > 0) facts.push(perpsLine(perpsTxCount));

  if (facts.length < 2) return null;
  return { setup: "And the small print.", facts: facts.slice(0, MAX_FACTS), window: windowNote(extras) };
}
