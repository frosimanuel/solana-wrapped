/**
 * Which receipt field each figure in a captured answer (fixtures/ask/*.json) came from. Written by hand after the capture on
 * 2026-12-15 and checked by tests/lib/ask/figures.test.ts against the receipt the repo builds today, so a change to a baked
 * report or to the receipt builder that moves one of these numbers fails the suite instead of leaving a stale answer on the
 * page. `text` is the exact substring of the answer; the /ask page links it when `cited` is true (the answer named the field).
 *
 * Kinds:
 * - `amount`: a receipt `amounts[]` row. `field: "date"` checks the row's date instead of its value.
 * - `limit`: a number in one of the receipt's limit sentences (`limits[].code`).
 * - `autopsy`: a fact from the public token-deaths dataset (public/data/token-deaths.v1.json), which the same MCP server
 *   serves through `get_autopsy`. Not linked: it is not a receipt field.
 *
 * Figures an answer derived by arithmetic from receipt figures (a difference, a rounding) are not listed here; the fixtures
 * README (fixtures/ask/README.md) lists each with its formula.
 */

export type AskFigure =
  | {
      readonly kind: "amount";
      readonly text: string;
      readonly path: string;
      readonly field?: "value" | "date";
      readonly cited: boolean;
    }
  | { readonly kind: "limit"; readonly text: string; readonly code: string }
  | {
      readonly kind: "autopsy";
      readonly text: string;
      readonly mint: string;
      readonly field: "firstSeenDay" | "lastTradingDay";
    };

type FigureTable = Readonly<Record<string, Readonly<Record<string, readonly AskFigure[]>>>>;

function cited(text: string, path: string, field: "value" | "date" = "value"): AskFigure {
  return { kind: "amount", text, path, field, cited: true };
}

function uncited(text: string, path: string): AskFigure {
  return { kind: "amount", text, path, field: "value", cited: false };
}

function limit(text: string, code: string): AskFigure {
  return { kind: "limit", text, code };
}

const MIHAO = "5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ";
const ZCAT = "6rq8QHA89oeaPix1jUP7raHJ9HwNejUVCzwdwmpqcMhe";

export const ASK_FIGURES: FigureTable = {
  [MIHAO]: {
    money: [
      cited("640 trades", "sections[0].tradeCount"),
      cited("133 tokens", "extras.totals.tokenCount"),
      cited("$68,315.48", "extras.totals.volumeUsd"),
      cited("$5,779.34", "sections[0].realizedPnlUsd"),
      cited("$4,552.10", "extras.pnlTotalUsd"),
      cited("43.6%", "extras.sellStats.winRate"),
      cited("$5,666.07", "extras.win.profitUsd"),
      cited("13.87x", "extras.win.multiple"),
      cited("held 9 days", "extras.win.holdDays"),
      cited("$1,751.96", "extras.loss.lossUsd"),
      cited("$32,526.12", "extras.sellStats.missedTotalUsd"),
      cited("$9,671.54", "extras.counterfactuals[41].missedUsd"),
      cited("$12,843.56", "extras.sellStats.savedTotalUsd"),
      cited("$4.16", "extras.fees.usd"),
      cited("94 swaps", "extras.busiest.swaps"),
      cited("$10,628.55", "extras.busiest.volumeUsd"),
      uncited("13 failed transactions", "extras.fees.failedCount"),
      uncited("$3,872.92", "extras.counterfactuals[7].savedUsd"),
      uncited("98.85%", "extras.counterfactuals[7].dropPct"),
      uncited("$3,299.08", "extras.counterfactuals[2].savedUsd"),
      limit("5,000 transactions", "truncated"),
      limit("60 of 161 tokens", "pricingBudgetHit"),
      limit("282 trades", "noBasis"),
      limit("97 tokens", "noPriceHistory"),
      limit("12 tokens you still hold", "unpricedHoldings"),
    ],
    "costliest-sale": [
      cited("$1,751.96", "extras.loss.lossUsd"),
      cited("Days held: 0", "extras.loss.holdDays"),
      cited("$3,872.92", "extras.counterfactuals[7].savedUsd"),
      cited("98.85%", "extras.counterfactuals[7].dropPct"),
      cited("$154.99", "extras.counterfactuals[8].savedUsd"),
      cited("96.48%", "extras.counterfactuals[8].dropPct"),
      cited("$9,671.54", "extras.counterfactuals[41].missedUsd"),
      cited("12.20×", "extras.counterfactuals[41].multiple"),
      cited("5 days", "extras.counterfactuals[41].daysBetween"),
      cited("$6,834.79", "extras.counterfactuals[35].missedUsd"),
      cited("$3,688.64", "extras.counterfactuals[33].missedUsd"),
      cited("$5,666.07", "extras.win.profitUsd"),
      cited("13.87×", "extras.win.multiple"),
      limit("60 of 161 tokens", "pricingBudgetHit"),
      limit("97 cases", "noPriceHistory"),
      limit("282 cases", "noBasis"),
      limit("5,000 transactions", "truncated"),
    ],
    "dead-tokens": [
      cited("2026-11-04", "extras.graveyardDetails[2].livedDays", "date"),
      cited("2 days", "extras.graveyardDetails[2].livedDays"),
      cited("2026-10-01", "extras.graveyardDetails[0].livedDays", "date"),
      cited("149 days", "extras.graveyardDetails[0].livedDays"),
      cited("2026-09-10", "extras.graveyardDetails[1].livedDays", "date"),
      cited("190 days", "extras.graveyardDetails[1].livedDays"),
      cited("2026-03-05", "extras.counterfactuals[0].savedUsd", "date"),
      cited("97.55%", "extras.counterfactuals[0].dropPct"),
      cited("$206.49", "extras.counterfactuals[0].savedUsd"),
      cited("$266.04", "extras.counterfactuals[23].savedUsd"),
      cited("$45.91", "extras.counterfactuals[24].savedUsd"),
      cited("133 tokens", "extras.totals.tokenCount"),
      { kind: "autopsy", text: "2026-11-02 for MANDO", mint: "FAqiaGmrSdx2Z5qZmSRUkbyYCF2dFCUTfYVwP4Mypump", field: "firstSeenDay" },
      { kind: "autopsy", text: "2026-05-05 for CHIMP", mint: "4XTaitDjvAAvHM1F8ZiiiWq3mCDdvQ7RfbKQ1wdVpump", field: "firstSeenDay" },
      { kind: "autopsy", text: "2026-03-04 for PLTR", mint: "2yfYzpFxvVUHmke4dgxereN24V4BNwEPjnRscs6dpump", field: "firstSeenDay" },
      limit("5,000 transactions", "truncated"),
    ],
  },
  [ZCAT]: {
    money: [
      cited("$176,130.06", "extras.pnlTotalUsd"),
      cited("$175,870.79", "sections[0].realizedPnlUsd"),
      cited("$14,019.01", "extras.solStory.holdSolResultUsd"),
      cited("$124.52", "extras.solStory.solFromUsd"),
      cited("$55.85", "extras.solStory.solToUsd"),
      cited("2,677 trades", "sections[0].tradeCount"),
      cited("729 tokens", "extras.totals.tokenCount"),
      cited("195 days", "extras.totals.activeDays"),
      cited("$1,335,102.74", "extras.totals.volumeUsd"),
      cited("30.8%", "extras.sellStats.winRate"),
      cited("$184,337.10", "extras.win.profitUsd"),
      cited("166.76x", "extras.win.multiple"),
      cited("$14,407.08", "extras.loss.lossUsd"),
      cited("$11.16", "extras.fees.usd"),
      cited("0.1115 SOL", "extras.fees.sol"),
      cited("0 days", "extras.holds.medianDays"),
      cited("$1,120,609.26", "extras.sellStats.missedTotalUsd"),
      cited("$887,042.67", "extras.counterfactuals[11].missedUsd"),
      cited("$75,401.71", "extras.sellStats.savedTotalUsd"),
      limit("60 of 840 tokens", "pricingBudgetHit"),
      limit("4,849 cases", "noBasis"),
      limit("1 Jupiter perps transaction", "perpsTxCount"),
    ],
    "costliest-sale": [
      cited("$14,407.08", "extras.loss.lossUsd"),
      cited("2026-12-14", "extras.loss.lossUsd", "date"),
      cited("$887,042.67", "extras.counterfactuals[11].missedUsd"),
      cited("2026-08-31", "extras.counterfactuals[11].missedUsd", "date"),
      cited("1,066.81×", "extras.counterfactuals[11].multiple"),
      cited("6 days", "extras.counterfactuals[11].daysBetween"),
      cited("$1,120,609.26", "extras.sellStats.missedTotalUsd"),
      limit("60 of 840 tokens", "pricingBudgetHit"),
      limit("4,849 cases", "noBasis"),
      limit("1 perps transaction", "perpsTxCount"),
    ],
    "dead-tokens": [
      cited("2026-10-08", "extras.graveyardDetails[0].livedDays", "date"),
      cited("30 days", "extras.graveyardDetails[0].livedDays"),
      cited("2026-11-06", "extras.graveyardDetails[1].livedDays", "date"),
      cited("55 days", "extras.graveyardDetails[1].livedDays"),
      cited("729 tokens", "extras.totals.tokenCount"),
      limit("60 of 840 tokens", "pricingBudgetHit"),
      limit("778 times", "noPriceHistory"),
    ],
  },
};

/** The figures of one transcript; empty for a wallet or question nobody annotated. */
export function figuresFor(address: string, transcriptId: string): readonly AskFigure[] {
  return ASK_FIGURES[address]?.[transcriptId] ?? [];
}

/**
 * Where `text` starts in `haystack` as a whole figure: not inside a longer number ("0 days" never matches inside "30 days",
 * "$14,407" never inside "$14,407.08"). -1 when absent.
 */
export function findFigure(haystack: string, text: string, from = 0): number {
  let at = haystack.indexOf(text, from);
  while (at !== -1) {
    const before = haystack[at - 1] ?? "";
    const after = haystack[at + text.length] ?? "";
    const startsClean = !/[\d.,]/.test(before) || !/^[\d$]/.test(text);
    const endsClean = !/\d/.test(after) && !(after === "." && /\d/.test(haystack[at + text.length + 1] ?? ""));
    if (startsClean && endsClean) return at;
    at = haystack.indexOf(text, at + 1);
  }
  return -1;
}
