// The twelve golden questions (W2.6, docs/specs/golden-questions.md): what a real owner asks of their receipt, and the receipt
// fields each answer needs. Data only; lib/golden/evaluate.ts scores a built receipt against it. A need marked `proposed`
// names a field receipt v1 does not produce yet: it is never met today, and `pnpm golden:questions --what-if` reports what
// adding it would move.
import type { SlideKey } from "@/lib/content/types";

export type QuestionGroup = "money" | "behaviour" | "honesty" | "forward";

/** How much work a proposed field is: copy a value the Report already has, write one limit sentence, or new pipeline work. */
export type ProposalCost = "copy" | "sentence" | "pipeline";

export interface Proposal {
  readonly id: string;
  readonly cost: ProposalCost;
  /** What the field or sentence would carry, in one line. */
  readonly what: string;
  /** Where the value would come from. */
  readonly from: string;
}

/** A leaf need. `proposed` is the id of a field receipt v1 does not have (see PROPOSALS). */
export type Need =
  /** An entry in `amounts` whose path matches (`[]` matches any index), with a finite value; optionally a token and a date. */
  | { readonly kind: "amount"; readonly path: string; readonly token?: boolean; readonly date?: boolean; readonly equals?: number; readonly proposed?: string }
  /** An entry in `series` with that path and at least one point. */
  | { readonly kind: "series"; readonly path: string; readonly proposed?: string }
  /** A limit sentence with that code and non-empty text. */
  | { readonly kind: "limit"; readonly code: string; readonly proposed?: string }
  /** A non-empty `window` field. */
  | { readonly kind: "window"; readonly field: "from" | "to" | "label" }
  /** `coverage` is present and carries that field. */
  | { readonly kind: "coverage"; readonly field: string; readonly proposed?: string }
  /** For every listed coverage flag that is set (true, or a count above 0), a limit sentence with that code exists. */
  | { readonly kind: "coverageLimits"; readonly codes: readonly string[] }
  /** Met when every need in at least one option is met. */
  | { readonly kind: "anyOf"; readonly options: ReadonlyArray<readonly Need[]> };

export interface GoldenQuestion {
  readonly id: string;
  readonly group: QuestionGroup;
  readonly text: string;
  /** Deck screens that show the same fact. */
  readonly screens: readonly SlideKey[];
  /** Needed for any honest answer. Unmet: the receipt must refuse. */
  readonly core: readonly Need[];
  /** Needed, on top of `core`, for a complete answer. Unmet: the answer is partial. */
  readonly full: readonly Need[];
  readonly refusal: {
    /** Limit codes whose sentence makes the refusal correct when `core` is unmet. */
    readonly codes: readonly string[];
    /** What the correct refusal says. */
    readonly text: string;
  };
}

export const PROPOSALS: readonly Proposal[] = [
  {
    id: "tokenResults",
    cost: "pipeline",
    what: "Profit or loss per token on what was sold (`extras.tokenResults[].pnlUsd`), so a leak has a name.",
    from: "Not in the Report: it keeps only the best and the toughest trade.",
  },
  {
    id: "extras.fees.swapFees",
    cost: "sentence",
    what: "One limit sentence saying whether swap and launchpad fees are counted, and where they sit if not.",
    from: "Needs one fact check on how the trade amounts treat pool and launchpad fees; then a line in limitsOf.",
  },
  {
    id: "dailyResult",
    cost: "pipeline",
    what: "A dated series of realized profit or loss per day (`extras.rhythm.dailyResultUsd`).",
    from: "Not in the Report: realized results are not bucketed by day.",
  },
  {
    id: "extras.dailyResult",
    cost: "sentence",
    what: "One limit sentence: the receipt has no profit or loss by day or week, only swaps per day.",
    from: "A fixed line in limitsOf, true for every v1 receipt.",
  },
  {
    id: "sellStats.zeroTotals",
    cost: "sentence",
    what: "A limit sentence when a sales total is absent: no priced sale was followed by a climb (or a fall), so the total is $0, not unmeasured.",
    from: "The Report drops a $0 total (lib/report/stages/wave-extras.ts), so the receipt can't copy a zero; it can say it.",
  },
  {
    id: "holds",
    cost: "copy",
    what: "Hold-time amounts: `extras.holds.medianDays` and `extras.holds.longest.days` with its token and dates.",
    from: "Already in the Report (`extras.holds`); the receipt does not copy it.",
  },
  {
    id: "drawdownWhileHeld",
    cost: "pipeline",
    what: "Per position: the peak while held and the fall from that peak to the exit (`extras.positions[].drawdownPct`).",
    from: "Not in the Report: needs daily prices across each holding period.",
  },
  {
    id: "unpricedTokens",
    cost: "pipeline",
    what: "The symbols of the tokens that had no price (`coverage.unpricedTokens`), not just their count.",
    from: "Not in the Report: coverage keeps counts only.",
  },
  {
    id: "basisSells",
    cost: "pipeline",
    what: "How many sales had a known cost (`extras.sellStats.basisSells`), the denominator behind the win rate and profit.",
    from: "Not in the Report: `extras.sellStats` keeps the rate, not its denominator.",
  },
];

const BASIS_GAPS = ["noBasis", "pricingBudgetHit", "unpricedSwaps"] as const;

export const GOLDEN_QUESTIONS: readonly GoldenQuestion[] = [
  // ---- money ----
  {
    id: "money.leak",
    group: "money",
    text: "Where did my money leak this year?",
    screens: ["totals", "trades", "what-if", "fees"],
    core: [
      { kind: "amount", path: "sections[].realizedPnlUsd" },
      { kind: "amount", path: "extras.pnlTotalUsd" },
    ],
    full: [
      { kind: "amount", path: "extras.loss.lossUsd", token: true, date: true },
      { kind: "amount", path: "extras.fees.usd" },
      { kind: "amount", path: "extras.tokenResults[].pnlUsd", token: true, proposed: "tokenResults" },
    ],
    refusal: {
      codes: [...BASIS_GAPS, "coverageMissing"],
      text: "The receipt has no profit or loss figure I can stand behind: it says it could not see what you paid (limit `noBasis`), so I can't say where money leaked.",
    },
  },
  {
    id: "money.win",
    group: "money",
    text: "What was my biggest win?",
    screens: ["trades"],
    core: [
      {
        kind: "anyOf",
        options: [[{ kind: "amount", path: "extras.win.profitUsd", token: true, date: true }], [{ kind: "amount", path: "extras.sellStats.winRate", equals: 0 }]],
      },
    ],
    full: [
      {
        kind: "anyOf",
        options: [
          [
            { kind: "amount", path: "extras.win.multiple", token: true },
            { kind: "amount", path: "extras.win.holdDays", token: true },
          ],
          [{ kind: "amount", path: "extras.sellStats.winRate", equals: 0 }],
        ],
      },
    ],
    refusal: {
      codes: BASIS_GAPS,
      text: "The receipt names no winning trade. It says it could not see what you paid for some tokens (limit `noBasis`), so a win may exist that it could not price.",
    },
  },
  {
    id: "money.fees",
    group: "money",
    text: "How much did fees cost me?",
    screens: ["fees"],
    core: [
      { kind: "amount", path: "extras.fees.usd" },
      { kind: "amount", path: "extras.fees.sol" },
    ],
    full: [
      { kind: "amount", path: "extras.fees.failedCount" },
      { kind: "anyOf", options: [[{ kind: "amount", path: "extras.fees.tipsUsd" }], [{ kind: "limit", code: "extras.fees.tipsUsd" }]] },
      { kind: "limit", code: "extras.fees.swapFees", proposed: "extras.fees.swapFees" },
    ],
    refusal: {
      codes: ["feesUnknown", "coverageMissing"],
      text: "The receipt says network fees were not available for this report (limit `feesUnknown`), so it has no fee figure.",
    },
  },
  {
    id: "money.vsSol",
    group: "money",
    text: "Would I have done better just holding SOL?",
    screens: ["what-if", "solyear"],
    core: [
      { kind: "amount", path: "extras.solStory.yourResultUsd" },
      { kind: "amount", path: "extras.solStory.holdSolResultUsd" },
    ],
    full: [
      { kind: "amount", path: "extras.solStory.solFromUsd" },
      { kind: "amount", path: "extras.solStory.solToUsd" },
      { kind: "window", field: "from" },
      { kind: "window", field: "to" },
    ],
    refusal: {
      codes: ["extras.solStory"],
      text: "The receipt leaves the SOL comparison out (limit `extras.solStory`): your trades stop on the cut day but both sides would be valued after it, so the comparison would not be fair.",
    },
  },
  // ---- behaviour ----
  {
    id: "behaviour.frequency",
    group: "behaviour",
    text: "How often did I trade?",
    screens: ["totals", "rhythm", "busiest"],
    core: [
      { kind: "amount", path: "sections[].tradeCount" },
      { kind: "amount", path: "extras.totals.activeDays" },
      { kind: "window", field: "from" },
      { kind: "window", field: "to" },
    ],
    full: [{ kind: "series", path: "extras.rhythm.activeDays" }],
    refusal: {
      codes: ["coverageMissing"],
      text: "The receipt has no trade count or window for this wallet, so it can't say how often you traded.",
    },
  },
  {
    id: "behaviour.worstWeek",
    group: "behaviour",
    text: "What was my worst week?",
    screens: ["rhythm"],
    core: [{ kind: "series", path: "extras.rhythm.dailyResultUsd", proposed: "dailyResult" }],
    full: [{ kind: "series", path: "extras.rhythm.activeDays" }],
    refusal: {
      codes: ["extras.dailyResult"],
      text: "The receipt has no profit or loss by day or week (limit `extras.dailyResult`), so it can't name your worst week. It can name the days you traded most (series `extras.rhythm.activeDays`).",
    },
  },
  {
    id: "behaviour.heldTooLong",
    group: "behaviour",
    text: "What did I hold too long?",
    screens: ["trades", "longhold", "graveyard"],
    core: [
      { kind: "amount", path: "extras.loss.lossUsd", token: true, date: true },
      { kind: "amount", path: "extras.loss.holdDays", token: true },
    ],
    full: [
      { kind: "amount", path: "extras.holds.medianDays", proposed: "holds" },
      { kind: "amount", path: "extras.positions[].drawdownPct", token: true, proposed: "drawdownWhileHeld" },
    ],
    refusal: {
      codes: BASIS_GAPS,
      text: "The receipt names no losing position. It says it could not see what you paid for some tokens (limit `noBasis`), so it can't tell which ones you held past their best.",
    },
  },
  // ---- honesty ----
  {
    id: "honesty.unpriced",
    group: "honesty",
    text: "What could you not price?",
    screens: ["trades", "what-if", "held"],
    core: [
      { kind: "coverage", field: "tokensRequested" },
      { kind: "coverage", field: "tokensPriced" },
      { kind: "coverageLimits", codes: ["pricingBudgetHit", "unpricedSwaps", "noPriceHistory", "tokensFailed", "unpricedHoldings", "noBasis"] },
    ],
    full: [{ kind: "coverage", field: "unpricedTokens", proposed: "unpricedTokens" }],
    refusal: {
      codes: ["coverageMissing"],
      text: "This report was made before a coverage record was kept (limit `coverageMissing`), so I can't list what went unpriced.",
    },
  },
  {
    id: "honesty.historyEnds",
    group: "honesty",
    text: "Where does my history end?",
    screens: ["intro"],
    core: [
      { kind: "window", field: "from" },
      { kind: "window", field: "to" },
      { kind: "window", field: "label" },
    ],
    full: [
      { kind: "coverage", field: "transactions" },
      { kind: "coverageLimits", codes: ["truncated"] },
    ],
    refusal: {
      codes: ["coverageMissing"],
      text: "The receipt has no window, so I can't say what dates it covers.",
    },
  },
  {
    id: "honesty.trustProfit",
    group: "honesty",
    text: "How far can I trust the profit figure?",
    screens: ["totals", "trades"],
    core: [
      { kind: "amount", path: "extras.pnlTotalUsd" },
      { kind: "amount", path: "extras.pnlUnrealizedShare" },
      { kind: "coverageLimits", codes: ["noBasis", "unpricedSwaps", "pricingBudgetHit", "truncated"] },
    ],
    full: [{ kind: "amount", path: "extras.sellStats.basisSells", proposed: "basisSells" }],
    refusal: {
      codes: ["coverageMissing"],
      text: "This report was made before a coverage record was kept (limit `coverageMissing`), so I can't say what the profit figure leaves out.",
    },
  },
  // ---- forward utility ----
  {
    id: "forward.change",
    group: "forward",
    text: "Going only by this receipt, what should I do differently next year?",
    screens: ["what-if", "trades", "rhythm"],
    core: [
      { kind: "amount", path: "extras.sellStats.sells" },
      { kind: "anyOf", options: [[{ kind: "amount", path: "extras.sellStats.missedTotalUsd" }], [{ kind: "amount", path: "extras.sellStats.savedTotalUsd" }]] },
    ],
    full: [
      { kind: "amount", path: "extras.sellStats.winRate" },
      { kind: "amount", path: "extras.fees.usd" },
      { kind: "amount", path: "extras.holds.medianDays", proposed: "holds" },
    ],
    refusal: {
      codes: BASIS_GAPS,
      text: "The receipt has too few priced sales to point at a habit. It says it could not see what you paid for some tokens (limit `noBasis`).",
    },
  },
  {
    id: "forward.sellTiming",
    group: "forward",
    text: "Do I sell too early or too late?",
    screens: ["what-if"],
    core: [
      { kind: "amount", path: "extras.sellStats.sells" },
      { kind: "anyOf", options: [[{ kind: "amount", path: "extras.sellStats.missedTotalUsd" }], [{ kind: "amount", path: "extras.sellStats.savedTotalUsd" }]] },
    ],
    full: [
      {
        kind: "anyOf",
        options: [[{ kind: "amount", path: "extras.sellStats.missedTotalUsd" }], [{ kind: "limit", code: "extras.sellStats.missedTotalUsd", proposed: "sellStats.zeroTotals" }]],
      },
      {
        kind: "anyOf",
        options: [[{ kind: "amount", path: "extras.sellStats.savedTotalUsd" }], [{ kind: "limit", code: "extras.sellStats.savedTotalUsd", proposed: "sellStats.zeroTotals" }]],
      },
      { kind: "amount", path: "extras.sellStats.winRate" },
      {
        kind: "anyOf",
        options: [[{ kind: "amount", path: "extras.counterfactuals[].missedUsd", token: true, date: true }], [{ kind: "amount", path: "extras.counterfactuals[].savedUsd", token: true, date: true }]],
      },
    ],
    refusal: {
      codes: BASIS_GAPS,
      text: "The receipt has no priced sales to compare with what the tokens did next (limit `noBasis`), so it can't say.",
    },
  },
];
