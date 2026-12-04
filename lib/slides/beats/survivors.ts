/** SURVIVORS: every token we checked still trades (shown instead of DOA when nothing died). Pure; null means skip. */
import type { ReportExtras } from "@/lib/report/extras-schema";
import { windowOf } from "./shared";

export interface SurvivorsBeat {
  readonly setup: string;
  /** "ALL 6". */
  readonly hero: string;
  readonly sentence: string;
  readonly window: string | null;
}

export interface GraveyardInput {
  /** Dead tokens from the graveyard section; null when the report has no graveyard section. */
  readonly dead: readonly { readonly mint: string; readonly symbol: string; readonly deathDate: string }[] | null;
  /** The graveyard's own denominator (the tokens it checked); null when unknown. */
  readonly checkedCount: number | null;
  readonly extras: ReportExtras | undefined;
}

export function buildSurvivors(input: GraveyardInput): SurvivorsBeat | null {
  const { dead, checkedCount, extras } = input;
  if (dead === null || dead.length > 0) return null;
  if (checkedCount === null || checkedCount <= 0) return null;

  const total = extras?.totals.tokenCount;
  const wasCapped = total !== undefined && checkedCount < total;
  let sentence: string;
  if (checkedCount === 1) {
    sentence = "The 1 token we checked is still trading.";
  } else if (wasCapped) {
    sentence = `All ${checkedCount} tokens we checked, the ones you traded most, are still trading.`;
  } else {
    sentence = `All ${checkedCount} tokens we checked are still trading.`;
  }
  return {
    setup: "STILL STANDING.",
    hero: checkedCount === 1 ? "1 TOKEN" : `ALL ${checkedCount}`,
    sentence,
    window: windowOf(extras),
  };
}
