import { makeLabeler, type TokenLabeler } from "@/lib/content/token-label";
import { formatCount, formatDate, formatDateShort, formatDropPct, formatDuration, formatMoney, formatMultiple, truncateDisplay } from "@/lib/content/format";
import { bestMoment, selectDeck } from "@/lib/content/select";
import { TEMPLATES } from "@/lib/content/templates.generated";
import { formatSolGap, formatSolMoney, isSolTie, roundSolFigures, type SolDisplay } from "@/lib/content/sol-figures";
import type { FieldScope, PunchlineContext, PunchlineFields, SelectedPunchline, SlideKey } from "@/lib/content/types";
import type { Provenance, Report } from "@/lib/report/types";
import { buyDateOf, reconcileReport, SOL_YEAR_START } from "@/lib/report/consistency";
import { caveatsFor } from "@/lib/report/percentile/provenance";
import { heldMintsOf, pickArchetype, type Archetype } from "@/lib/slides/archetype";
import { CARD_PRIVACY_NOTE, CUT_COPY, INTRO_CTA_GUESS, QUIZ_LEAD_DRAWER, FEES_NOT_COUNTED, HERO_TAGS, NO_SWAP_COPY, topTokenLabelFor, INTRO_CUT, INTRO_HOOKS, RECEIPT_FAILED_LABEL, INTRO_TEASERS, LOSS_AMOUNT_LABEL, perpsLine, PROFIT_LABELS, SETUP_LINES, SOL_NOT_YOURS, SOL_COMPARISON_LABEL, rankText, RESULT_LABEL, resultLabelThrough, SLIDE_COPY, SOL_PROVENANCE_LINE, TOP_PHRASE_MAX, WHAT_IF_PRICES, WHAT_IF_PRICES_WITH_SOL, WHAT_IF_SOURCE, whatIfMissedSource, whatIfWindowTruncated } from "@/lib/slides/copy";
import { baseScreens, countedScreens, DECK_FLOOR, pickShape, planDeck, quizKindFor, type DeckFacts, type DeckShape } from "@/lib/slides/deck-shape";
import type { SlideExtras, TokenRef } from "@/lib/slides/extras";
import { buildBusiest } from "@/lib/slides/beats/busiest";
import { buildDay1 } from "@/lib/slides/beats/day1";
import { buildDoa, deadAfterText } from "@/lib/slides/beats/doa";
import { buildFees } from "@/lib/slides/beats/fees";
import { buildHeld } from "@/lib/slides/beats/held";
import { buildNfts } from "@/lib/slides/beats/nfts";
import { buildLongHold } from "@/lib/slides/beats/longhold";
import { buildQuiz, SETUP_BEFORE_FINDING, type QuizBeat, type QuizKind, type QuizLeadSale } from "@/lib/slides/beats/quiz";
import { buildRhythm } from "@/lib/slides/beats/rhythm";
import { hasSolStakes, labelPool, longDay, shortDay } from "@/lib/slides/beats/shared";
import { buildSolMoments } from "@/lib/slides/beats/solmoments";
import { buildSolYear } from "@/lib/slides/beats/solyear";
import { buildSurvivors } from "@/lib/slides/beats/survivors";
import { buildTicker } from "@/lib/slides/beats/ticker";
import { buildTop5 } from "@/lib/slides/beats/top5";
import { buildUtility, type UtilityBeat, type UtilityInput } from "@/lib/slides/beats/utility";
import { assignFields, type DeckField } from "@/lib/slides/field-order";
import type { SlideMetrics } from "@/lib/slides/metrics";

const PERIOD_YEAR = 2026;
const YEAR_END = Date.UTC(PERIOD_YEAR, 11, 31, 23, 59, 59);
const TOKEN_CHIP_MAX = 12;
const MAX_TOMBSTONES = 5;
/** Graveyard rule: only the most traded tokens are judged (screens.md decision 7). */
const GRAVEYARD_TOKEN_CAP = 25;
/** Under this many swaps a rank is not fair (screens.md slide 6). */
const MIN_SWAPS_FOR_RANK = 5;
/** "Top N%" is only said out loud at this rank or better; below it the same number is said the other way round. */
/** A busiest day under this many trades did not "stand out". */
const BUSIEST_MIN_SWAPS = 3;
const THIN_ACTIVE_DAYS = 10;
const FAILED_LINE_MIN = 10;
const FREE_TOKENS_LINE_MIN_USD = 10;
const MAX_WHAT_IF_ITEMS = 3;
/** A missed sale under this multiple is not worth a hero on slide 1 or the card (same line as the share image, D-027). */
const MISSED_HERO_MIN_MULTIPLE = 2;
/** The best trade leads slide 1 only from here: a 1x crumb is no story (R3: "KMNO carried your year" on a $0.20 trade). */
const INTRO_WIN_MIN_MULTIPLE = 2;
const INTRO_WIN_MIN_USD = 20;
/** A dodged sale leads slide 1 only when it saved at least this much. */
const INTRO_DODGED_MIN_USD = 20;
/** R2-08: a toughest trade alone (no win) smaller than this drops the trades screen when the deck floor holds. */
export const TRADES_LONE_LOSS_MIN_USD = 50;
/** The receipt leads with the volume from here; under it the trade count leads (section 8). */
const TOTALS_VOLUME_HERO_MIN_USD = 1000;

export interface TokenView {
  /** Display symbol, already truncated. */
  readonly symbol: string;
  readonly mint?: string;
  readonly logoUrl?: string;
}

export interface DrawerEntry {
  readonly source: "coingecko" | "helius";
  readonly endpoint: string;
  readonly method?: string;
  readonly window?: string;
}

export interface ProvenanceView {
  /** The two-sentence "How we computed this" text from slides-copy.md. */
  readonly summary: string;
  readonly entries: readonly DrawerEntry[];
  /** Plain-language limits of the data on this slide, shown under the sources. */
  readonly notes?: readonly string[];
}

/** How `hero.countTo` becomes `hero.text`. `heroFormatter` is the one place that knows, so the count lands byte-equal on `text`. */
export type HeroFormat =
  | { readonly kind: "count" }
  | { readonly kind: "money" }
  | { readonly kind: "multiple" }
  /** A fall: `-78%`. The value is the percent. */
  | { readonly kind: "drop" }
  /** A loss in dollars: `-$102`. The value is the unsigned loss. */
  | { readonly kind: "loss" }
  /** `N of M`: the value is N, `total` is M. */
  | { readonly kind: "of"; readonly total: number }
  /** Nothing to count: show `text` as is. */
  | { readonly kind: "fixed" };

/** The big number of a screen, structured so no screen parses numbers out of a sentence. */
export interface Hero {
  /** The final display string, formatted with the D-043 formatters. */
  readonly text: string;
  /** `text.length`: feeds `heroFit`. */
  readonly chars: number;
  /** The engine value the count runs to, or null when the hero does not count. `heroFormatter(hero)(countTo) === text`. */
  readonly countTo: number | null;
  readonly format: HeroFormat;
  /** Small caption saying what the number is. */
  readonly tag: string;
  /** Word that follows the number when it needs one, e.g. `trades`. */
  readonly unit?: string;
}

/** The `format` for `useCountTo`: `useCountTo({ target: hero.countTo, format: heroFormatter(hero), ... })`. */
export function heroFormatter(hero: Hero): (value: number) => string {
  const f = hero.format;
  switch (f.kind) {
    case "count":
      return formatCount;
    case "money":
      return formatMoney;
    case "multiple":
      return formatMultiple;
    case "drop":
      return (value: number): string => `-${formatDropPct(value)}`;
    case "loss":
      return (value: number): string => `-${formatMoney(value)}`;
    case "of":
      return (value: number): string => `${Math.round(value)} of ${f.total}`;
    case "fixed":
      return (): string => hero.text;
  }
}

function makeHero(text: string, countTo: number | null, format: HeroFormat, tag: string, unit?: string): Hero {
  const base = { text, chars: text.length, countTo, format, tag };
  return unit === undefined ? base : { ...base, unit };
}

export interface IntroHook {
  readonly before: string;
  readonly after: string;
  readonly cta: string;
}

export interface ProfitLabel {
  readonly label: string;
  readonly method: string;
}

export interface Common<K extends SlideKey> {
  readonly key: K;
  readonly label: string;
  readonly headline: string;
  readonly subline: string;
  /** The one plain provenance line shown on the slide itself (endpoint in words, method, window). */
  readonly source: string;
  readonly provenance: ProvenanceView;
  readonly punchlines: readonly SelectedPunchline[];
  /** Non-null when the slide has no data: show this sentence instead of numbers. */
  readonly emptyText: string | null;
  /** The short line above the hero (wrapped-direction.md section 8). */
  readonly setup: string;
  /** The screen's big number, or null when it has none. */
  readonly hero: Hero | null;
  /** The thin variant of section 8 applies to this wallet. */
  readonly thin: boolean;
}

export type IntroSlide = Common<"intro"> & {
  /** `teaser` is the hook line: "14 trades, 6 tokens, and 3 of them didn't make it." */
  readonly data: {
    readonly shortAddress: string;
    readonly period: string;
    readonly teaser: string;
    /** The token the hook is about (the missed sale), or null when the hook is the plain trade count. RS1 draws it as a chip. */
    readonly token: TokenView | null;
    /** The teaser sentence cut around the token symbol, so the screen never parses copy: `before + symbol + after + " " + cta`. */
    readonly hook: IntroHook | null;
  } | null;
};

export type TotalsSlide = Common<"totals"> & {
  readonly data: {
    /** The one sentence this slide says. */
    readonly hero: string;
    /** Trade count as a string, for the big number. */
    readonly tradeCount: string;
    /** Bare figures: "3", "6", "$915". The unit lives in the row label, never in the value. */
    readonly activeDays: string;
    /** Null when zero: a wallet whose one trade priced nothing (review 5, a perps wallet) never reads "Tokens 0, Volume $0.00". */
    readonly tokens: string | null;
    readonly volume: string | null;
    readonly topToken: TokenView | null;
    /** The receipt label of `topToken`: "Most swaps" (the Top five's leader), or "Only token" for a one-token year. */
    readonly topTokenLabel: string;
    /** "Busiest day: December 1, 11 trades", only when a day stood out. */
    readonly busiestLine: string | null;
    /** Optional single lines: free tokens worth $10 or more, 10 or more failed transactions. */
    readonly extraLines: readonly string[];
    /** Receipt fees row: `$0.35`, or "not counted" when unknown. Never `$0`. */
    readonly feesText: string;
    /** Receipt failed-transactions row; null when unknown or zero. */
    readonly failedText: string | null;
    /**
     * A year with no swaps: the receipt lists what we did read (transactions, fees, failed) and totals "Swaps 0", instead
     * of the trade rows. Absent on every wallet that swapped.
     */
    readonly noSwapReceipt?: { readonly rows: readonly { readonly label: string; readonly value: string }[]; readonly total: { readonly label: string; readonly value: string } };
    /**
     * "You also traded perps on Jupiter: N transactions.", shown under the receipt when the small print is not in the
     * deck to carry it (a no-swap deck never has one). Said once per deck: absent whenever the ticker says it.
     */
    readonly perpsLine?: string;
  } | null;
};

export interface TradeHalf {
  readonly token: TokenView;
  /** Unsigned, `$313`. */
  readonly amount: string;
  /** "3.6x, bought and sold October 6". */
  readonly detail: string;
  /** The short buy and sell line of the end frame, no multiple and no hold length: "bought January 5, sold January 13". */
  readonly when: string;
  readonly multiple: string | null;
  readonly realized: boolean;
  /** The token is in the graveyard: the tombstone mark. */
  readonly dead: boolean;
  /** Names the amount: "Profit on this trade" or "Loss on this trade". */
  readonly amountLabel: string;
  /** Win: the multiple. Loss: the loss, `-$102`. */
  readonly hero: Hero | null;
}

export type TradesSlide = Common<"trades"> & {
  readonly data: { readonly win: TradeHalf | null; readonly loss: TradeHalf | null } | null;
};

export interface Tombstone {
  readonly token: TokenView;
  readonly firstTraded: string | null;
  readonly lastActive: string;
  /**
   * "quiet from the day you first traded it" or "dead 4 days after your first trade": counted from the wallet's first trade
   * to the death date, never the token's whole life (lib/report/consistency.ts rule 2).
   */
  readonly lived: string | null;
  /** The short form for a stone ("Quiet after your trade", "Dead after 4 days"): the screen never edits `lived`. */
  readonly livedShort: string;
  /** Stopped trading the day the wallet first traded it: list rows (past the stones) say `livedShort` too, so the screen agrees with the dead-on-arrival screen. */
  readonly diedOnDayOne: boolean;
}

export type GraveyardSlide = Common<"graveyard"> & {
  readonly data: {
    /** "3 of 6", "12 of 25", or "All 12 still trading". */
    readonly hero: string;
    readonly heroNote: string;
    readonly allAlive: boolean;
    /** "2 of them were gone the same day you bought in." */
    readonly sameDayLine: string | null;
    /** "You got out of TARD 3.6x up. It stopped trading that same day." */
    readonly crossRefs: readonly string[];
    readonly tombstones: readonly Tombstone[];
    readonly moreCount: number;
  } | null;
};

export interface WhatIfItem {
  readonly kind: "missed" | "dodged";
  readonly token: TokenView;
  readonly priced: boolean;
  readonly soldOn: string;
  /** Missed: the same token was also sold on other days, so this row is one part of a split sale (D-037). */
  readonly isPartOfSplit: boolean;
  /** Missed: "4 days" between the sale and the peak. */
  readonly daysBefore: string | null;
  readonly peakOn: string | null;
  readonly rise: string | null;
  readonly leftOnTable: string | null;
  /**
   * Missed: what the sale brought in, `$1,224`. Not stored in the report; it follows exactly from two stored fields, since
   * `missedUsd` = qty x (peak - sale price) and `multiple` = peak / sale price, so qty x sale price = missedUsd / (multiple - 1).
   */
  readonly soldFor: string | null;
  /** Dodged: "71%" fall after the sale, or the date it stopped trading. */
  readonly drop: string | null;
  readonly diedOn: string | null;
  readonly saved: string | null;
}

export interface SolCard {
  /** "You came out $303 ahead of just holding SOL." Never leans on the SOL move: that covers a longer window than the comparison. */
  readonly hero: string;
  /** Row labels that say which window each number covers (the held-SOL label carries its own explanation, there is no room for a note). */
  readonly rangeLabel: string;
  readonly yoursLabel: string;
  readonly holdLabel: string;
  readonly solRange: string;
  readonly solChange: string;
  readonly yours: string;
  readonly ifSol: string;
  readonly difference: string;
  /** `+$269` or `-$269` (zero shows `$0`): the last row of the compact SOL section. */
  readonly differenceSigned: string;
  /** Small uppercase label of the compact section. */
  readonly sectionLabel: string;
  /** The SOL price path as one plain meta line, kept out of the rows so every row fits on one line at 375px. */
  readonly priceLine: string;
  /** The amount of `difference` alone, `$238.29`: the display figure when the slide has no counterfactual items. */
  readonly differenceAmount: string;
  /** The words of `difference` after the amount, `behind holding SOL`. */
  readonly differenceCaption: string;
  readonly ahead: boolean;
  /** The two results are within the tie band and the same direction. */
  readonly tie: boolean;
  /** D-018: shown with the card wherever the SOL comparison appears. */
  readonly provenanceLine: string;
  /** Names which profit figure `yours` is. */
  readonly resultLabel: string;
  /**
   * R2-02: what "Your result" counts, in one plain sentence with its two parts ("-$221 on what you sold, -$898 on what you
   * still hold at today's prices"). Without it a -$1,119 result read as a contradiction of a -$18 toughest trade. The two
   * parts add up to `yours` exactly. Null on an old report with no realized figure.
   */
  readonly resultNote: string | null;
}

export type WhatIfSlide = Common<"what-if"> & {
  readonly data: {
    readonly hero: string;
    readonly kind: "missed" | "dodged" | null;
    readonly items: readonly WhatIfItem[];
    /** The held-SOL numbers. The slide draws them only when there is no sale (`items` empty); otherwise SOL's year does. */
    readonly sol: SolCard | null;
  } | null;
};

export interface PercentileBar {
  readonly key: "trades" | "volume" | "profit" | "tokens";
  readonly label: string;
  readonly topPct: number;
  readonly text: string;
  readonly note: string | null;
}

export type PercentileSlide = Common<"percentile"> & {
  readonly data: {
    /** "Top 12%" at 25% or better, else "Ahead of 35%". */
    readonly heroRank: string;
    readonly heroNote: string;
    readonly topPct: number;
    readonly metricLabel: string;
    readonly bars: readonly PercentileBar[];
    /** "Ranked against 300 Solana wallets we sampled on December 2 from CoinGecko pool trades." */
    readonly sampleLine: string;
  } | null;
};

export interface CardChip {
  readonly key: "trades" | "dead" | "rank" | "topToken";
  readonly text: string;
}

export type CardSlide = Common<"card"> & {
  readonly data: {
    readonly moment: string;
    readonly chips: readonly CardChip[];
    readonly shortAddress: string;
    /** "2026 so far", or "January 1 to November 13" when the report was cut short: the same period as slides 1 to 6. */
    readonly period: string;
    /** The labelled result: the number must say what it is. */
    readonly result: { readonly label: string; readonly value: string; readonly isGain: boolean } | null;
    /** D-049: the card title and the line Method shows for it. */
    readonly archetype: Archetype;
  } | null;
};

// ---------------------------------------------------------------------------------------------------------------------
// Wave C screens (docs/plans/wave-c.md 2.2). One view type per new key: the screen lanes read these, the beat builders
// (lib/slides/beats/*) produce them. Every string is final copy: a screen draws it and computes nothing.
// A slot whose data is absent is not built at all (no `data: null` placeholder in the deck): the builder returns null.
// ---------------------------------------------------------------------------------------------------------------------

/** A short "from -> to" run of days, already formatted ("March 1 to March 30"). */
export interface DayRun {
  readonly days: number;
  readonly from: string;
  readonly to: string;
}

export interface QuizData {
  /** Q1 asks about the biggest hold or sale, Q2 about the most-traded token. */
  readonly kind: "q1" | "q2";
  /** Which question the beat built: what the lead sale cost or saved, trades count, most-traded token or busiest month. */
  readonly topic?: QuizKind;
  readonly question: string;
  /** Three or four options, decoys from the wallet's own tokens, the same order for the same address. */
  readonly options: readonly string[];
  readonly correctIndex: number;
  readonly answer: string;
  readonly rightLine: string;
  readonly wrongLine: string;
}
export type QuizSlide = Common<"quiz"> & { readonly data: QuizData | null };

export interface Day1Data {
  /** "January 4" */
  readonly dateLabel: string;
  readonly token: TokenView;
  readonly sentence: string;
  /** True when the window starts after January 1: the sentence says "first swap we can see". */
  readonly windowStartsLate: boolean;
}
export type Day1Slide = Common<"day1"> & { readonly data: Day1Data | null };

export interface BusiestData {
  readonly dateLabel: string;
  readonly swaps: number;
  /** "14:00 UTC", always with the zone. Null when the hour is unknown. */
  readonly hourLabel: string | null;
  readonly token: TokenView | null;
  readonly sentence: string;
}
export type BusiestSlide = Common<"busiest"> & { readonly data: BusiestData | null };

export interface RhythmData {
  readonly activeDays: number;
  readonly streak: DayRun | null;
  readonly longestBreak: DayRun | null;
  readonly months: readonly { readonly month: string; readonly swaps: number }[];
  readonly busiestMonth: string | null;
  readonly sentence: string;
  /** One entry per real active day (ISO dates): the dot calendar lights exactly these. */
  readonly days: readonly { readonly date: string; readonly swaps: number }[];
  /** The calendar span as ISO dates: January 1 (or the first day of the data) to the last day of the window. */
  readonly windowStart: string;
  readonly windowEnd: string;
}
export type RhythmSlide = Common<"rhythm"> & { readonly data: RhythmData | null };

export interface Top5Row {
  readonly rank: number;
  readonly token: TokenView;
  readonly swaps: number;
  /** Formatted money, only for priced tokens. */
  readonly volume: string | null;
}
export interface Top5Data {
  /** Three to five rows. Under three tokens the slot is skipped. */
  readonly rows: readonly Top5Row[];
  /** "Top five" or "Top five we could see" when the list was cut. */
  readonly basis: string;
  /** R2-08: one token held most trades; the screen shows number one and this line instead of the list. Null otherwise. */
  readonly oneTokenLine: string | null;
}
export type Top5Slide = Common<"top5"> & { readonly data: Top5Data | null };

export interface HeldRow {
  readonly token: TokenView;
  readonly value: string;
}
export interface HeldData {
  readonly rows: readonly HeldRow[];
  readonly total: string;
  readonly count: number;
  readonly truncated: boolean;
  /** "Top five we could see" when truncated, else "Your top holdings". */
  readonly basis: string;
}
export type HeldSlide = Common<"held"> & { readonly data: HeldData | null };

export interface NftsData {
  /** NFTs held now, not burned. */
  readonly count: number;
  /** Of `count`, how many are compressed. Drawer only. */
  readonly compressed: number;
  /** Distinct verified collections. */
  readonly collections: number;
  /** The verified collection with the most NFTs here (2 or more, named), or null. */
  readonly topCollection: { readonly name: string; readonly count: number } | null;
  /** "December 14": the day the count was read. */
  readonly asOfLabel: string;
}
/** The NFT screen: `data` is null only when its slot is empty; a wallet under NFTS_MIN_HELD never gets the view at all. */
export type NftsSlide = Common<"nfts"> & { readonly data: NftsData | null };

export interface TickerData {
  /** Two or more one-line facts, each naming where it comes from. */
  readonly facts: readonly string[];
}
export type TickerSlide = Common<"ticker"> & { readonly data: TickerData | null };

export interface FeesData {
  readonly paid: string;
  readonly failedCount: number;
  readonly sentence: string;
}
export type FeesSlide = Common<"fees"> & { readonly data: FeesData | null };

/** Phase 5. Always skipped in Phase 1. */
export interface NarrData {
  readonly lines: readonly string[];
  /** One citation per line: the slide and the number it was written from. */
  readonly citations: readonly string[];
}
export type NarrSlide = Common<"narr"> & { readonly data: NarrData | null };

export interface SolYearData {
  readonly from: string;
  readonly to: string;
  /** "SOL fell 33%" in words. */
  readonly changeLine: string;
  readonly isUp: boolean;
  readonly high: string;
  readonly low: string;
  readonly points: readonly (readonly [string, number])[];
  /** Always "This is SOL's price, not your chart." */
  readonly honestyLine: string;
  /**
   * The held-SOL comparison, only when the deck has no What if slide that shows it: What if (the counterfactual
   * screen) owns it, so the same three rows are never said twice.
   */
  readonly comparison: SolCard | null;
}
export type SolYearSlide = Common<"solyear"> & { readonly data: SolYearData | null };

/** Phase 5. Always skipped in Phase 1. */
export interface WhenData {
  readonly hours: readonly { readonly hourUtc: number; readonly swaps: number }[];
  readonly weekdays: readonly { readonly weekday: string; readonly swaps: number }[];
  readonly sentence: string;
}
export type WhenSlide = Common<"when"> & { readonly data: WhenData | null };

export interface SolMomentsData {
  readonly worstDay: { readonly dateLabel: string; readonly pct: string; readonly traded: boolean | null };
  readonly honestyLine: string;
}
export type SolMomentsSlide = Common<"solmoments"> & { readonly data: SolMomentsData | null };

export interface BestWorstSecondary {
  readonly note: string;
}

export interface LongHoldData {
  readonly token: TokenView;
  readonly days: number;
  readonly from: string;
  readonly to: string;
  readonly medianDays: number | null;
  readonly sentence: string;
}
export type LongHoldSlide = Common<"longhold"> & { readonly data: LongHoldData | null };

export interface DoaData {
  readonly token: TokenView;
  readonly lived: string;
  readonly sentence: string;
}
export type DoaSlide = Common<"doa"> & { readonly data: DoaData | null };

export interface SurvivorsData {
  readonly tokens: readonly TokenView[];
  readonly count: number;
  readonly sentence: string;
}
export type SurvivorsSlide = Common<"survivors"> & { readonly data: SurvivorsData | null };

export interface PersonaData {
  readonly archetype: Archetype;
  /** The rule that matched, in a sentence ("You traded 12 times a day on average."). */
  readonly why: string;
}
export type PersonaSlide = Common<"persona"> & { readonly data: PersonaData | null };

/** Wave 3 (deck-utility): the screen after the card, four doors with one line each from this report. Always has data. */
export type UtilitySlide = Common<"utility"> & { readonly data: UtilityBeat };

/** Keys added in Wave C, each with its own view type above. */
export type NewSlideKey = Exclude<SlideKey, "intro" | "totals" | "trades" | "graveyard" | "what-if" | "percentile" | "card">;

export type SlideView =
  | IntroSlide
  | QuizSlide
  | TotalsSlide
  | Day1Slide
  | BusiestSlide
  | RhythmSlide
  | Top5Slide
  | HeldSlide
  | NftsSlide
  | TickerSlide
  | FeesSlide
  | NarrSlide
  | SolYearSlide
  | WhenSlide
  | SolMomentsSlide
  | TradesSlide
  | LongHoldSlide
  | GraveyardSlide
  | DoaSlide
  | SurvivorsSlide
  | WhatIfSlide
  | PercentileSlide
  | PersonaSlide
  | CardSlide
  | UtilitySlide;

export interface Banners {
  readonly sharingOff: boolean;
  readonly pricedTopTokens: number | null;
  /** Formatted date ("September 1") or null. */
  readonly truncatedAt: string | null;
  /** The receipt's line when the history was cut, with the reason: "we stop reading a wallet at 5,000 transactions". */
  readonly truncatedLine: string | null;
}

export interface SlideViewModel {
  readonly address: string;
  readonly shortAddress: string;
  readonly period: string;
  readonly slides: readonly SlideView[];
  /** The deck shape the selector picked (docs/plans/wave-c.md 2.1). Picks screens only; the card title is `archetype`. */
  readonly shape: DeckShape;
  /** One field per slide, parallel to `slides`, after skips and the neighbor rule. Never a green field. */
  readonly fields: readonly DeckField[];
  readonly banners: Banners;
  readonly metrics: SlideMetrics;
  readonly bestMoment: SelectedPunchline | null;
  /** The three profit figures, each named (best trade, SOL comparison, whole-year result). */
  readonly profitLabels: typeof PROFIT_LABELS;
}

/** `Ab3d...x9Qz`: first 4, three dots, last 4. */
export function shortAddress(address: string): string {
  return `${address.slice(0, 4)}...${address.slice(-4)}`;
}

function periodLabel(generatedAt: string): string {
  const generated = Date.parse(generatedAt);
  const isYearOver = !Number.isNaN(generated) && generated > YEAR_END;
  return isYearOver ? `${PERIOD_YEAR}` : `${PERIOD_YEAR} so far`;
}

/** A token as a chip shows it: the report-wide label (R4-07/08, lib/content/token-label.ts) within the chip length. */
function token(ref: TokenRef, label: TokenLabeler): TokenView {
  return { symbol: label(ref, TOKEN_CHIP_MAX), mint: ref.mint, logoUrl: ref.logoUrl };
}

/**
 * R4-07: every token the report names (the extras and the graveyard section's dead tokens), the pool the labelling
 * rule judges "two mints, one ticker" over. The share payload uses the same pool, so the card says what the slides say.
 */
export function reportLabelPool(report: Report): TokenRef[] {
  return labelPool(report.extras, deadRefsOf(report));
}

function deadRefsOf(report: Report): TokenRef[] {
  return (sectionOf(report, "graveyard")?.tokens ?? []).map((t) => ({ symbol: t.symbol, mint: t.mint }));
}

/**
 * The Top five tag line. One token's screen (R2-08) is no "top five", and a three-row list says "Top three" so the tag
 * counts what the screen shows; a cut window names its end.
 */
function top5Basis(isOneToken: boolean, rowCount: number, truncatedAtShort: string | null): string {
  if (isOneToken && truncatedAtShort !== null) return `Most traded to ${truncatedAtShort}`;
  if (isOneToken) return "Most traded";
  const label = rowCount === 3 ? "Top three" : "Top five";
  return truncatedAtShort === null ? label : `${label} to ${truncatedAtShort}`;
}

function tradesSetup(hasWin: boolean, hasLoss: boolean): string {
  if (hasWin && hasLoss) return SETUP_LINES.tradesBoth;
  if (hasWin) return SETUP_LINES.tradesWinOnly;
  return SETUP_LINES.tradesLossOnly;
}

/** The setup line before the slide knows its data; trades and what-if refine it below. */
function defaultSetup(key: SlideKey): string {
  switch (key) {
    case "trades":
      return SETUP_LINES.tradesBoth;
    case "what-if":
      return SETUP_LINES.whatIf;
    default:
      return SETUP_LINES[key];
  }
}

/** "You traded on a single day in …" for one, "6 different days" for more: plain language for a count of one. */
export function cardActiveDaysMoment(days: number, period: string): string {
  if (days === 1) return `You traded on a single day in ${period}.`;
  return `You traded on ${formatCount(days)} different days in ${period}.`;
}

function plural(n: number, one: string, many: string): string {
  return `${formatCount(n)} ${n === 1 ? one : many}`;
}

function date(iso: string): string {
  return formatDate(iso, PERIOD_YEAR);
}

function dateShort(iso: string): string {
  return formatDateShort(iso, PERIOD_YEAR);
}

function dayOf(iso: string): string {
  return iso.slice(0, 10);
}

const BAR_LABELS = {
  trades: "number of trades",
  volume: "trading volume",
  profit: "profit",
  tokens: "tokens tried",
} as const;

function metricLabel(metric: string): string {
  const lower = metric.toLowerCase();
  if (lower === "trades" || lower === "volume" || lower === "profit" || lower === "tokens") return BAR_LABELS[lower];
  if (lower === "tokens traded") return BAR_LABELS.tokens;
  return lower;
}

function entriesFrom(...items: readonly (Provenance | undefined)[]): DrawerEntry[] {
  const out: DrawerEntry[] = [];
  for (const p of items) {
    if (p === undefined) continue;
    out.push({ source: p.source, endpoint: p.endpoint, method: p.method, window: p.window });
  }
  return out;
}

// Endpoint names used when a slide has no provenance in the Report yet. Both appear in docs/research.
function defaultEntries(windowText: string): readonly DrawerEntry[] {
  return [
    { source: "helius", endpoint: "getTransactionsForAddress", method: "Your swaps, one per transaction", window: windowText },
    { source: "coingecko", endpoint: "/onchain/networks/solana/tokens/{mint}/ohlcv/day", method: "Daily closing price on the day of each trade", window: windowText },
  ];
}

function sectionOf<K extends Report["sections"][number]["kind"]>(report: Report, kind: K): Extract<Report["sections"][number], { kind: K }> | undefined {
  return report.sections.find((s): s is Extract<Report["sections"][number], { kind: K }> => s.kind === kind);
}

function topPctFrom(percentile: number): number {
  return Math.max(1, Math.round(100 - percentile));
}

function signed(value: number): string {
  const sign = value >= 0 ? "+" : "-";
  return `${sign}${formatMoney(value)}`;
}

/** The report's real last day: the cut-off when the history was capped, else the day it ran, never later than December 31. */
function windowEndIso(generatedAt: string, truncatedAtIso: string | null): string {
  if (truncatedAtIso !== null) return truncatedAtIso;
  const generated = Date.parse(generatedAt);
  if (Number.isNaN(generated) || generated > YEAR_END) return new Date(YEAR_END).toISOString();
  return new Date(generated).toISOString();
}

/** The Method note for profit screens when some amounts had no purchase price: they are left out, and we say so. */
export function noBasisNoteFor(count: number): string | null {
  if (count <= 0) return null;
  const times = count === 1 ? "Once" : `${formatCount(count)} times`;
  return `${times} we could not see what you paid: the tokens arrived without a swap, or we had no price for them. Those amounts are left out of profit.`;
}

/** Says why a report stops early: the transaction cap. Without a count it still names the cut. */
export function truncatedLineFor(truncatedAt: string, transactions: number | null): string {
  if (transactions === null || transactions <= 0) return `Covers January 1 to ${truncatedAt} only: this wallet has more history than we read.`;
  return `Covers January 1 to ${truncatedAt}: we stop reading a wallet at ${formatCount(transactions)} transactions.`;
}

function windowLine(endLabel: string): string {
  return `Window: January 1 to ${endLabel}.`;
}

/** Rank is shown outside development only with a real sample (D-014). */
function isPlaceholderBlocked(placeholder: boolean): boolean {
  return placeholder && process.env.NODE_ENV === "production";
}

type BestCf = NonNullable<SlideExtras["counterfactuals"][number]>;

/** A sale we could price. Unpriced rows (no price history) are listed on the slide but prove nothing about timing. */
function isPricedCounterfactual(c: BestCf): boolean {
  return c.priced;
}

function pickCounterfactuals(extras: SlideExtras | undefined): { readonly kind: "missed" | "dodged" | null; readonly list: readonly BestCf[] } {
  const all = extras?.counterfactuals ?? [];
  const missed = all.filter((c) => c.kind === "missed" && c.priced && c.missedUsd !== undefined).sort((a, b) => (b.missedUsd ?? 0) - (a.missedUsd ?? 0));
  if (missed.length > 0) return { kind: "missed", list: missed };
  const dodged = all.filter((c) => c.kind === "dodged" && c.priced && c.savedUsd !== undefined).sort((a, b) => (b.savedUsd ?? 0) - (a.savedUsd ?? 0));
  if (dodged.length > 0) return { kind: "dodged", list: dodged };
  return { kind: null, list: [] };
}

/**
 * Rule 13 (punchlines.md): a counterfactual punchline names a sale ({token}) and is built from the best sale, the same
 * one the What if hero leads with (`pickCounterfactuals(...).list[0]`). Showing it under that hero says the sale a second
 * time, so it is dropped. The check reads the template (does it name a sale?) and the data (is the hero that sale?).
 */
function dropsRepeatedSale(line: SelectedPunchline, heroToken: string | undefined, saleToken: string | undefined): boolean {
  if (heroToken === undefined || heroToken !== saleToken) return false;
  if (line.pool !== "counterfactual") return false;
  const template = TEMPLATES.find((t) => t.id === line.id);
  return template !== undefined && template.text.includes("{token}");
}

/**
 * The trades hero's tag. The unit already says "trades", and WrappedHero drops a tag that repeats it; for one trade the
 * unit is "trade", which it does not match, so the tag drops the word itself (review 5: "1 trade / trades this year").
 */
function tradesTag(tradeCount: number, isCut: boolean): string {
  const tag = isCut ? CUT_COPY.totalsTrades : HERO_TAGS.totalsTrades;
  return tradeCount === 1 ? tag.replace(/^trades /, "") : tag;
}

/**
 * The SOL story, only for a report that was not cut at the transaction cap. In a cut report the sales after the cut are
 * unseen, so their lots count as still held and both sides of "If you had kept the SOL instead" run them to today (R2,
 * verified in lib/report/stages/sol-hold.ts). The solyear beat gates its own comparison the same way.
 */
function comparableSolStory(extras: SlideExtras | undefined): SlideExtras["solStory"] {
  if (extras?.coverage?.truncatedAt !== undefined) return undefined;
  const story = extras?.solStory;
  return story !== undefined && hasSolStakes(story) ? story : undefined;
}

function solChangePct(s: NonNullable<SlideExtras["solStory"]>): number {
  return Math.round(((s.solToUsd - s.solFromUsd) / s.solFromUsd) * 100);
}

const solMoney = formatSolMoney;

function solSigned(value: number, display: SolDisplay): string {
  const sign = value >= 0 ? "+" : "-";
  return `${sign}${solMoney(value, display)}`;
}

/**
 * R2-02: "Your result" is the pricing ledger's total (lib/report/stages/summarize.ts `pnl.totalUsd`): realized profit on
 * every sale plus what the tokens still held are up or down at today's price against what was paid. The note splits it
 * into those two parts, rounded like `yours` (whole dollars, or cents for small figures), the second taken as the
 * difference so the two always add up to the row above.
 */
export function solResultNote(yoursShown: number, realizedUsd: number | undefined, display: SolDisplay): string | null {
  if (realizedUsd === undefined || !Number.isFinite(realizedUsd)) return null;
  const noteDisplay: SolDisplay = display === "cents" ? "cents" : "full";
  const step = noteDisplay === "cents" ? 100 : 1;
  const realized = Math.round(realizedUsd * step) / step;
  const held = Math.round((yoursShown - realized) * step) / step;
  const isHeldZero = held === 0;
  const isSoldZero = realized === 0;
  if (isHeldZero && isSoldZero) return null;
  if (isHeldZero) return "Your result is what you made or lost on what you sold.";
  const heldPart = `${solSigned(held, noteDisplay)} on what you still hold, at today's prices against what you paid`;
  if (isSoldZero) return `Your result: ${heldPart}.`;
  return `Your result: ${solSigned(realized, noteDisplay)} on what you sold, ${heldPart}.`;
}

function solCard(s: NonNullable<SlideExtras["solStory"]>, realizedUsd?: number): SolCard {
  const figures = roundSolFigures(s.yourResultUsd, s.holdSolResultUsd);
  const diff = figures.diff;
  const gap = Math.abs(diff);
  const gapText = solMoney(gap, figures.display);
  const ahead = diff >= 0;
  const directionWords = ahead ? "ahead of" : "behind";
  const pct = solChangePct(s);
  const tie = isSolTie(s.yourResultUsd, s.holdSolResultUsd);
  let hero: string;
  if (tie) {
    const average = (s.yourResultUsd + s.holdSolResultUsd) / 2;
    const rounded = Math.round(Math.abs(average) / 10) * 10;
    hero = `You and SOL had the same year: both about ${formatMoney(rounded)} ${average >= 0 ? "up" : "down"}.`;
  } else if (ahead) {
    hero = `You came out ${gapText} ahead of just holding SOL.`;
  } else {
    hero = `Holding SOL instead would have beaten you by ${gapText}.`;
  }
  const changeText = pct >= 0 ? `+${pct}%` : `-${Math.abs(pct)}%`;
  return {
    hero,
    rangeLabel: "SOL since you started",
    yoursLabel: "Your result",
    holdLabel: "If you had kept the SOL instead",
    solRange: `${formatMoney(s.solFromUsd)} to ${formatMoney(s.solToUsd)}`,
    solChange: changeText,
    yours: solSigned(figures.yours, figures.display),
    ifSol: solSigned(figures.held, figures.display),
    difference: `${gapText} ${directionWords} holding SOL`,
    differenceSigned: diff === 0 ? solMoney(0, figures.display) : solSigned(diff, figures.display),
    sectionLabel: SOL_COMPARISON_LABEL,
    priceLine: `SOL went from ${formatMoney(s.solFromUsd)} to ${formatMoney(s.solToUsd)} (${changeText}) since you started.`,
    differenceAmount: gapText,
    differenceCaption: `${directionWords} holding SOL`,
    ahead,
    tie,
    provenanceLine: SOL_PROVENANCE_LINE,
    resultLabel: PROFIT_LABELS.solComparison.label,
    resultNote: solResultNote(figures.yours, realizedUsd, figures.display),
  };
}

function isSameToken(a: BestCf, b: BestCf): boolean {
  if (a.token.mint !== undefined || b.token.mint !== undefined) return a.token.mint === b.token.mint;
  return a.token.symbol === b.token.symbol;
}

/** The token was sold on more than one day: what the what-if row shows is one part of the position. */
function isSplitSale(c: BestCf, all: readonly BestCf[]): boolean {
  return all.some((other) => other.kind === "missed" && isSameToken(c, other) && dayOf(other.soldAt) !== dayOf(c.soldAt));
}

/**
 * The precision every dollar figure of the what-if slide, slide 1 and the card shares with the SOL rows
 * (`roundSolFigures`): cents, compact or whole dollars. Without a SOL story the usual compact format applies.
 */
function moneyDisplayFor(extras: SlideExtras | undefined): SolDisplay {
  const s = extras?.solStory;
  if (!s) return "compact";
  return roundSolFigures(s.yourResultUsd, s.holdSolResultUsd).display;
}

/** What a missed sale brought in: missedUsd / (multiple - 1), see `WhatIfItem.soldFor`. Null when either field is missing. */
function soldUsdOf(c: BestCf): number | null {
  if (c.missedUsd === undefined || c.multiple === undefined || c.multiple <= 1) return null;
  const usd = c.missedUsd / (c.multiple - 1);
  return Number.isFinite(usd) && usd > 0 ? usd : null;
}

function whatIfItem(c: BestCf, kind: "missed" | "dodged", all: readonly BestCf[], display: SolDisplay, label: TokenLabeler): WhatIfItem {
  const money = (value: number): string => formatSolMoney(value, display);
  const base = { kind, token: token(c.token, label), priced: c.priced, soldOn: date(c.soldAt), isPartOfSplit: kind === "missed" && isSplitSale(c, all) };
  if (kind === "missed") {
    const soldUsd = soldUsdOf(c);
    return {
      ...base,
      daysBefore: c.daysBetween !== undefined ? formatDuration(c.daysBetween) : null,
      peakOn: c.peakAt ? date(c.peakAt) : null,
      rise: c.multiple !== undefined ? formatMultiple(c.multiple) : null,
      leftOnTable: c.missedUsd !== undefined ? money(c.missedUsd) : null,
      soldFor: soldUsd === null ? null : money(soldUsd),
      drop: null,
      diedOn: null,
      saved: null,
    };
  }
  return {
    ...base,
    daysBefore: null,
    peakOn: null,
    rise: null,
    leftOnTable: null,
    soldFor: null,
    drop: c.dropPct !== undefined ? formatDropPct(c.dropPct) : null,
    diedOn: c.diedAt ? date(c.diedAt) : null,
    saved: c.savedUsd !== undefined ? money(c.savedUsd) : null,
  };
}

/** The timing clause shared by every missed-sale sentence: "5 days before it went 12x", "the same day it went 12x". */
export function missedWhen(item: WhatIfItem): string {
  if (item.rise === null) return item.daysBefore === null ? "before it climbed" : `${item.daysBefore} before it climbed`;
  const went = `it went ${item.rise}`;
  if (item.daysBefore === null) return `before ${went}`;
  if (item.daysBefore === "less than a day") return `the same day ${went}`;
  return `${item.daysBefore} before ${went}`;
}

/**
 * The missed sale in one sentence, for slide 1 and the card slide (D-037). A split sale says "the part ... you sold";
 * `withDate` adds the sale date where no what-if row sits beside it (the card).
 */
/** "quiet from ..." becomes "Quiet from ...": a sentence fragment used as a label. */
function capitalizeFirst(text: string): string {
  return text.length === 0 ? text : `${text[0]!.toUpperCase()}${text.slice(1)}`;
}

/** Days from the wallet's first trade to the death date (never the token's whole life), for the graveyard rows. */
function livedSince(days: number): string {
  if (days === 0) return "quiet from the day you first traded it";
  return `dead ${plural(days, "day", "days")} after your first trade`;
}

/** The stone's short form of `livedSince`; null (no first-trade date) is "Stopped trading". */
function livedShortFor(days: number | null): string {
  if (days === null) return "Stopped trading";
  if (days === 0) return "Quiet after your trade";
  return `Dead after ${plural(days, "day", "days")}`;
}

/** Card version of the missed sale: short enough to leave the result and Share above the fold at 375px. The date lives on slides 1 and 5. */
function missedCardSentence(item: WhatIfItem): string {
  const sym = item.token.symbol;
  const when = missedWhen(item);
  if (item.isPartOfSplit) return `You sold part of ${sym} ${when}.`;
  return `You sold ${sym} ${when}.`;
}

/** D-058: What if owns the multiple and the drop, so the persona line names the sale or trade without them. */
export function personaWhy(why: string): string {
  return why
    .replace(/it went \d[\d.,]*x\b/, "it jumped")
    .replace(/you made \d[\d.,]*x on (\S+) and/, "you caught $1 and")
    .replace(/\b(?:an? )?\d[\d.,]*x\b/g, "a big jump")
    .replace(/before it fell \d+%/, "before it fell");
}

/** R2-03: the What if sentence when its sale is the best trade's token: "Even your best trade kept running after one sale: you sold $864 of MIHAO ...". */
export function bestTradeWhatIfHero(hero: string, sale?: { readonly soldOn: string; readonly when: string; readonly tradeSoldOn: string | null }): string {
  let text = hero;
  // R4-02: the token was sold on several days and the best trade ends on another one: name this sale's day.
  const isOtherDay = sale !== undefined && sale.tradeSoldOn !== null && sale.tradeSoldOn !== sale.soldOn && !hero.includes(` on ${sale.soldOn}`);
  if (sale !== undefined && isOtherDay && hero.includes(sale.when)) text = hero.replace(sale.when, `on ${sale.soldOn}, ${sale.when}`);
  const lowered = text.startsWith("You ") ? `you ${text.slice(4)}` : text;
  // R5-02: the trades screen gives the trade's own multiple (buy to sell, e.g. 4.5x) and this is one sale of it followed
  // by a rise measured from that sale (3.6x). "One sale" and "rose another" keep the two from reading as a contradiction.
  const further = lowered.replace(/\bit went (\d[\d.,]*x)/, "it rose another $1");
  return `Even your best trade kept running after one sale: ${further}`;
}

function whatIfHero(first: WhatIfItem, kind: "missed" | "dodged"): string {
  const sym = first.token.symbol;
  if (kind === "missed") {
    const rise = first.rise ?? "more";
    // R1-06: the amount sold, when the report lets us say it ("You sold $1,224 of RALPH ..."); a split sale says which day.
    const what = first.soldFor === null ? sym : `${first.soldFor} of ${sym}`;
    if (first.isPartOfSplit) {
      const part = first.soldFor === null ? `part of ${sym}` : what;
      return `You sold ${part} on ${first.soldOn}, ${missedWhen(first)}.`;
    }
    if (first.daysBefore === null) return `You sold ${what} before it rose ${rise}.`;
    if (first.daysBefore === "less than a day") return `You sold ${what} the same day it went ${rise}.`;
    return `You sold ${what} ${first.daysBefore} before it went ${rise}.`;
  }
  if (first.drop !== null) return `You sold ${sym} before it fell ${first.drop}.`;
  // The sale itself proves the token traded that day, so a death on the sale day is "its last day", not "after".
  if (first.diedOn !== null && first.diedOn === first.soldOn) return `You sold ${sym} on its last real trading day.`;
  return `You sold ${sym} before it stopped trading.`;
}

function tradeHalf(
  kind: "win" | "loss",
  half: NonNullable<SlideExtras["win"]> | NonNullable<SlideExtras["loss"]>,
  deadMints: ReadonlySet<string>,
  label: TokenLabeler,
): TradeHalf {
  const amountUsd = "profitUsd" in half ? half.profitUsd : half.lossUsd;
  const multiple = "multiple" in half ? formatMultiple(half.multiple) : null;
  // Reports cached before the buy-date fix may carry a buy after the sale: drop that date (consistency.ts buyDateOf).
  const boughtIso = buyDateOf(half);
  const bought = boughtIso === undefined ? null : date(boughtIso);
  const sold = half.soldAt ? date(half.soldAt) : null;
  let when: string;
  let short: string;
  if (bought === null && sold === null) {
    when = "still holding";
    short = when;
  } else if (bought === null) {
    when = `sold ${sold}`;
    short = when;
  } else if (sold === null) {
    when = `bought ${bought}, still holding`;
    short = when;
  } else if (sold === bought) {
    when = `bought and sold ${bought}`;
    short = when;
  } else {
    short = `bought ${bought}, sold ${sold}`;
    when = `${short}, held ${formatDuration(half.holdDays)}`;
  }
  const detail = multiple === null ? when : `${multiple}, ${when}`;
  const isDead = half.token.mint !== undefined && deadMints.has(half.token.mint);
  void kind;
  let hero: Hero | null = null;
  let amountLabel = LOSS_AMOUNT_LABEL;
  if ("multiple" in half) {
    amountLabel = PROFIT_LABELS.bestTrade.label;
    hero = makeHero(formatMultiple(half.multiple), half.multiple, { kind: "multiple" }, half.realized ? HERO_TAGS.winRealized : HERO_TAGS.winOnPaper);
  } else {
    hero = makeHero(`-${formatMoney(amountUsd)}`, amountUsd, { kind: "loss" }, HERO_TAGS.loss);
  }
  return { token: token(half.token, label), amount: formatMoney(amountUsd), detail, when: short, multiple, realized: half.realized, dead: isDead, amountLabel, hero };
}

function crossRefLine(
  kind: "win" | "loss",
  half: NonNullable<SlideExtras["win"]> | NonNullable<SlideExtras["loss"]>,
  deathDate: string,
  label: TokenLabeler,
): string {
  const sym = label(half.token, TOKEN_CHIP_MAX);
  const isSameDay = half.soldAt !== undefined && dayOf(half.soldAt) === dayOf(deathDate);
  const stopped = isSameDay ? "It stopped trading that same day." : `It stopped trading on ${date(deathDate)}.`;
  if (kind === "win" && "multiple" in half) {
    if (half.soldAt === undefined) return `You are still holding ${sym}, ${formatMultiple(half.multiple)} up on paper. It stopped trading on ${date(deathDate)}.`;
    return `You got out of ${sym} ${formatMultiple(half.multiple)} up. ${stopped}`;
  }
  const lossUsd = "lossUsd" in half ? half.lossUsd : 0;
  if (half.soldAt === undefined) return `${sym} is down ${formatMoney(lossUsd)} on paper. It stopped trading on ${date(deathDate)}.`;
  return `${sym} cost you ${formatMoney(lossUsd)}. ${stopped}`;
}

interface TopPct {
  readonly value: number;
  readonly label: string;
  readonly tokensTopPct: number | null;
}

interface Derived {
  readonly metrics: SlideMetrics;
  readonly fields: PunchlineFields;
  readonly slideFields: Partial<Record<FieldScope, PunchlineFields>>;
}

/** `label`: the report-wide token label (R4-07); token fields carry it uncapped and the punchline formatter caps it. */
function derive(report: Report, extras: SlideExtras | undefined, topPct: TopPct | null, sampleSize: number, label: TokenLabeler): Derived {
  const m: Record<string, number | boolean> = {};
  const totals = sectionOf(report, "totals");
  const graveyard = sectionOf(report, "graveyard");
  const picked = pickCounterfactuals(extras);
  const bestCf = picked.list[0];
  if (totals) m["totals.swaps"] = totals.tradeCount;
  if (extras) {
    m["totals.volumeUsd"] = extras.totals.volumeUsd;
    m["totals.activeDays"] = extras.totals.activeDays;
    if (extras.busiest) m["busiest.swaps"] = extras.busiest.swaps;
    const pnl = extras.pnlTotalUsd ?? totals?.realizedPnlUsd;
    if (pnl !== undefined) m["pnl.totalUsd"] = pnl;
    if (extras.pnlUnrealizedShare !== undefined) m["pnl.unrealizedShare"] = extras.pnlUnrealizedShare;
    const vsSol = comparableSolStory(extras);
    if (vsSol) m["pnl.vsSolUsd"] = roundSolFigures(vsSol.yourResultUsd, vsSol.holdSolResultUsd).diff;
    if (extras.win) {
      m["win.usd"] = extras.win.profitUsd;
      m["win.multiple"] = extras.win.multiple;
      m["win.holdDays"] = extras.win.holdDays;
    }
    // Known once the totals are known: the loss analysis ran, it found a loss or it did not.
    m["loss.exists"] = extras.loss !== undefined;
    if (extras.loss) m["loss.usd"] = extras.loss.lossUsd;
    m["counterfactual.sellCount"] = extras.counterfactuals.filter(isPricedCounterfactual).length;
    if (picked.kind === "missed" && bestCf) {
      m["counterfactual.missedUsd"] = bestCf.missedUsd ?? 0;
      if (bestCf.daysBetween !== undefined) {
        m["counterfactual.daysEarly"] = bestCf.daysBetween;
        m["counterfactual.sellToPeakDays"] = bestCf.daysBetween;
      }
      if (bestCf.multiple !== undefined) {
        m["counterfactual.multiple"] = bestCf.multiple;
        m["counterfactual.sellMultipleOfPeak"] = 1 / bestCf.multiple;
      }
    } else {
      m["counterfactual.missedUsd"] = 0;
    }
    if (picked.kind === "dodged" && bestCf) {
      m["counterfactual.avoidedUsd"] = bestCf.savedUsd ?? 0;
      m["counterfactual.postSaleDropPct"] = bestCf.dropPct ?? 100;
    }
    if (extras.airdrops) {
      m["airdrops.count"] = extras.airdrops.count;
      m["airdrops.valueUsd"] = extras.airdrops.valueUsd;
    }
    if (extras.fees) {
      m["fees.usd"] = extras.fees.usd;
      m["fees.failedCount"] = extras.fees.failedCount;
      // D-018: tip detection is not implemented, so a 0 is "unknown", never a stat.
      if (extras.fees.tipsUsd > 0) m["fees.tipsUsd"] = extras.fees.tipsUsd;
    }
    if (extras.graveyardDetails.length > 0) {
      const lives = extras.graveyardDetails.map((d) => d.livedDays);
      m["graveyard.shortestLifeDays"] = Math.min(...lives);
      m["graveyard.longestLifeDays"] = Math.max(...lives);
    }
  }
  if (graveyard) {
    m["graveyard.deadCount"] = graveyard.tokens.length;
    if (extras) {
      const touched = Math.min(extras.totals.tokenCount, GRAVEYARD_TOKEN_CAP);
      m["graveyard.touched"] = touched;
      if (touched > 0) m["graveyard.deadShare"] = graveyard.tokens.length / touched;
    }
  }
  if (topPct) {
    m["percentile.bestTopPct"] = topPct.value;
    if (topPct.tokensTopPct !== null) m["percentile.tokens.topPct"] = topPct.tokensTopPct;
  }

  const fields: Record<string, number | string> = {};
  if (totals) fields.swaps = totals.tradeCount;
  if (extras) {
    fields.tokens = extras.totals.tokenCount;
    fields.volume = extras.totals.volumeUsd;
    fields.activeDays = extras.totals.activeDays;
    if (extras.totals.topToken) fields.topToken = label(extras.totals.topToken);
  }

  const slideFields: Partial<Record<FieldScope, PunchlineFields>> = {};
  if (extras?.busiest) {
    const busiest = {
      busiestDate: extras.busiest.date,
      busiestSwaps: extras.busiest.swaps,
      ...(extras.busiest.dayTopToken ? { topToken: label(extras.busiest.dayTopToken) } : {}),
    };
    slideFields["busiest-day"] = busiest;
    slideFields.totals = busiest;
  }
  if (extras?.win) {
    slideFields["biggest-win"] = {
      token: label(extras.win.token),
      profit: extras.win.profitUsd,
      multiple: extras.win.multiple,
      holdDays: extras.win.holdDays,
    };
  }
  if (extras?.loss) slideFields["biggest-loss"] = { token: label(extras.loss.token), loss: extras.loss.lossUsd };
  if (bestCf && picked.kind === "missed") {
    slideFields["what-if"] = {
      token: label(bestCf.token),
      saleDate: bestCf.soldAt,
      ...(bestCf.daysBetween !== undefined ? { daysEarly: bestCf.daysBetween, days: bestCf.daysBetween } : {}),
      ...(bestCf.multiple !== undefined ? { multiple: bestCf.multiple } : {}),
      ...(bestCf.missedUsd !== undefined ? { missed: formatSolMoney(bestCf.missedUsd, moneyDisplayFor(extras)) } : {}),
    };
  }
  if (bestCf && picked.kind === "dodged") {
    slideFields["what-if"] = {
      token: label(bestCf.token),
      saleDate: bestCf.soldAt,
      ...(bestCf.dropPct !== undefined ? { dropPct: bestCf.dropPct } : {}),
      ...(bestCf.savedUsd !== undefined ? { avoided: formatSolMoney(bestCf.savedUsd, moneyDisplayFor(extras)) } : {}),
    };
  }
  if (graveyard && graveyard.tokens[0]) {
    const first = graveyard.tokens[0];
    const lives = extras?.graveyardDetails.map((d) => d.livedDays) ?? [];
    slideFields.graveyard = {
      token: label(first),
      deathDate: first.deathDate,
      deadCount: graveyard.tokens.length,
      ...(lives.length > 0 ? { shortLife: Math.min(...lives), longLife: Math.max(...lives) } : {}),
    };
  }
  if (topPct) {
    slideFields.percentile = { topPct: topPct.value, metricLabel: topPct.label, sampleSize };
  }
  if (extras?.airdrops || extras?.fees) {
    slideFields["airdrops-and-fees"] = {
      ...(extras.airdrops ? { airdropCount: extras.airdrops.count, airdropValue: extras.airdrops.valueUsd } : {}),
      ...(extras.fees ? { fees: extras.fees.usd, feesSol: extras.fees.sol, failed: extras.fees.failedCount, ...(extras.fees.tipsUsd > 0 ? { tips: extras.fees.tipsUsd } : {}) } : {}),
    };
  }
  const fieldSol = comparableSolStory(extras);
  if (fieldSol) {
    slideFields["sol-story"] = { vsSol: formatSolGap(fieldSol.yourResultUsd, fieldSol.holdSolResultUsd) };
  }
  if (extras?.win) slideFields.card = { profit: extras.win.profitUsd };
  const pnlTotal = extras?.pnlTotalUsd ?? totals?.realizedPnlUsd;
  if (pnlTotal !== undefined) slideFields.pnl = { profit: Math.abs(pnlTotal), loss: Math.abs(pnlTotal) };
  return { metrics: m as SlideMetrics, fields, slideFields };
}

function totalsHero(tradeCount: number, activeDays: number | null): string {
  const trades = plural(tradeCount, "trade", "trades");
  if (activeDays === null || activeDays === 0) return trades;
  if (tradeCount <= 3) return trades;
  if (activeDays <= THIN_ACTIVE_DAYS) return `Your whole year on Solana happened in ${plural(activeDays, "day", "days")}.`;
  return `${trades} on ${plural(activeDays, "day", "days")}.`;
}

/**
 * Report (plus the not-yet-in-Report extras) to everything the deck renders. Pure: no clock, no network.
 * TODO(wiring lane): fold `SlideExtras` into the Report schema and drop the second parameter.
 */
/** A streak says something only when some active days fall outside it. */
function streakAddsNews(streak: DayRun | undefined, activeDays: number): boolean {
  return streak !== undefined && streak.days < activeDays;
}

const CUT_SUBLINES: Readonly<Partial<Record<SlideKey, string>>> = CUT_COPY.sublines;
const CUT_HEADLINES: Readonly<Partial<Record<SlideKey, string>>> = { totals: CUT_COPY.totalsHeadline, utility: CUT_COPY.utilityHeadline };

export function toSlideViewModel(reportArg: Report, extrasArg?: SlideExtras): SlideViewModel {
  // One report, one story (lib/report/consistency.ts): one "most traded", and no death before the wallet's own trade.
  const report = reconcileReport(extrasArg === undefined ? reportArg : { ...reportArg, extras: extrasArg });
  const extras: SlideExtras | undefined = report.extras;
  const period = periodLabel(report.generatedAt);
  const short = shortAddress(report.address);
  const totals = sectionOf(report, "totals");
  const graveyard = sectionOf(report, "graveyard");
  // R4-07/08: one labelling rule over the whole report, so one mint reads the same on every screen and on the card.
  const deadRefs = deadRefsOf(report);
  const label = makeLabeler(reportLabelPool(report));
  const cfSection = sectionOf(report, "counterfactual");
  const pctRaw = sectionOf(report, "percentile");
  const coverage = extras?.coverage;
  const truncatedAt = coverage?.truncatedAt ? date(coverage.truncatedAt) : null;
  const endIso = windowEndIso(report.generatedAt, coverage?.truncatedAt ? coverage.truncatedAt : null);
  const windowText = windowLine(date(endIso));
  const entryWindow = `Jan 1 to ${dateShort(endIso)}, UTC`;
  const fallbackEntries = defaultEntries(entryWindow);
  const whatIfWindowText = truncatedAt === null ? windowText : whatIfWindowTruncated(truncatedAt);
  const periodShown = truncatedAt === null ? period : `January 1 to ${truncatedAt}`;
  const truncatedAtShort = coverage?.truncatedAt ? dateShort(coverage.truncatedAt) : null;
  const cardPeriod = truncatedAtShort === null ? period : `Jan 1 to ${truncatedAtShort}`;

  const tradeCount = totals?.tradeCount ?? 0;
  const isZeroActivity = totals !== undefined && tradeCount === 0;
  // R3: a wallet with no swaps is not a blank year. What we read: transactions that moved this wallet's balances or that
  // it paid a fee for (spam dust and transactions that never touched it are not counted). Null on reports without coverage.
  const activityCount = report.coverage === undefined ? null : Math.max(0, report.coverage.transactions - report.coverage.droppedUntouched - report.coverage.droppedDust);
  const isNoSwapButActive = isZeroActivity && activityCount !== null && activityCount > 0;
  const isNoSwapAndStill = isZeroActivity && activityCount === 0;
  // Jupiter Perps transactions the wallet made; said once (ticker, else the line under the receipt). 0 on older reports.
  const perpsTxCount = report.coverage?.perpsTxCount ?? 0;
  const isRankHidden =
    pctRaw === undefined || pctRaw.hidden === true || isPlaceholderBlocked(pctRaw.placeholder === true) || tradeCount < MIN_SWAPS_FOR_RANK;
  const pctSection = isRankHidden ? undefined : pctRaw;

  // Percentile: best of the report's own metric and the extras' bars.
  const bars: PercentileBar[] = (extras?.percentileBars ?? []).map((b) => ({
    key: b.key,
    label: BAR_LABELS[b.key],
    topPct: b.topPct,
    text: rankText(b.topPct),
    note: b.key === "profit" ? "Trades visible to CoinGecko" : null,
  }));
  let topPctInfo: TopPct | null = null;
  if (pctSection) {
    const own = topPctFrom(pctSection.percentile);
    topPctInfo = { value: own, label: metricLabel(pctSection.metric), tokensTopPct: null };
    if (bars.length === 0) {
      const key = metricLabel(pctSection.metric);
      const barKey = (Object.keys(BAR_LABELS) as (keyof typeof BAR_LABELS)[]).find((k) => BAR_LABELS[k] === key);
      if (barKey) bars.push({ key: barKey, label: BAR_LABELS[barKey], topPct: own, text: rankText(own), note: barKey === "profit" ? "Trades visible to CoinGecko" : null });
    }
  }
  if (bars.length > 0 && pctSection) {
    const best = [...bars].sort((a, b) => a.topPct - b.topPct)[0];
    const tokenBar = bars.find((b) => b.key === "tokens");
    if (best) topPctInfo = { value: best.topPct, label: best.label, tokensTopPct: tokenBar?.topPct ?? null };
  }

  const derived = derive(report, extras, topPctInfo, pctSection?.sampleSize ?? 0, label);
  const ctx: PunchlineContext = {
    address: report.address,
    period,
    metrics: derived.metrics,
    fields: derived.fields,
    slideFields: derived.slideFields,
  };
  const deck = selectDeck(ctx);
  const moment = bestMoment(ctx);

  // Rule 13: the What if hero leads with the first listed sale; the punchline fields come from the same best sale.
  const heroSaleRef = pickCounterfactuals(extras).list[0]?.token;
  const heroSaleToken = heroSaleRef === undefined ? undefined : label(heroSaleRef);
  const saleFieldsToken = String(derived.slideFields["what-if"]?.token ?? "");

  function common<K extends SlideKey>(key: K, entries: readonly DrawerEntry[], hasData: boolean, sourceText?: string, windowOverride?: string): Common<K> {
    const copy = SLIDE_COPY[key];
    // A cut report covers a stretch, never the year (fourth lead): the In numbers headline and a few sublines say so.
    const isCut = truncatedAt !== null;
    const cutSubline: string | undefined = isCut ? CUT_SUBLINES[key] : undefined;
    const cutHeadline: string | undefined = isCut ? CUT_HEADLINES[key] : undefined;
    const headline = cutHeadline ?? copy.headline;
    const withWindow = key === "card" || key === "utility" ? copy.source : `${sourceText ?? copy.source} ${windowOverride ?? windowText}`;
    return {
      key,
      label: copy.label,
      headline,
      subline: cutSubline ?? copy.subline,
      source: withWindow,
      provenance: { summary: copy.drawer, entries: entries.length > 0 ? entries : fallbackEntries },
      punchlines: key === "what-if" ? (deck[key] ?? []).filter((line) => !dropsRepeatedSale(line, heroSaleToken, saleFieldsToken)) : (deck[key] ?? []),
      emptyText: hasData ? null : copy.empty.replaceAll("{period}", period),
      setup: defaultSetup(key),
      hero: null,
      thin: false,
    };
  }

  const baseEntries = entriesFrom(totals?.provenance);
  // Slides 1, 2 and 7 show dollar amounts: their drawer lists the CoinGecko OHLCV pricing too (freeze review 8).
  const priceEntry = fallbackEntries.find((e) => e.source === "coingecko");
  const hasPriceEntry = baseEntries.some((e) => e.source === "coingecko" && e.endpoint.includes("ohlcv"));
  const pricedEntries: readonly DrawerEntry[] = priceEntry === undefined || hasPriceEntry ? baseEntries : [...baseEntries, priceEntry];
  const deadTokens = graveyard?.tokens ?? [];
  const deadMints: ReadonlySet<string> = new Set(deadTokens.map((t) => t.mint));
  const tokenCount = extras?.totals.tokenCount ?? null;

  // 2. In numbers
  const busiest = extras?.busiest;
  // A punchline that already states the busiest day makes the plain line a repeat; one about anything else does not.
  const busiestInPunchline = (deck.totals ?? []).some((p) => p.id === "totals-busiest-day");
  const extraLines: string[] = [];
  if (extras?.airdrops && extras.airdrops.valueUsd >= FREE_TOKENS_LINE_MIN_USD) {
    extraLines.push(`About ${formatMoney(extras.airdrops.valueUsd)} in free tokens landed in your wallet, priced the day they arrived.`);
  }
  if (extras?.fees && extras.fees.failedCount >= FAILED_LINE_MIN) {
    extraLines.push(`${formatCount(extras.fees.failedCount)} failed transactions still paid a network fee.`);
  }
  const isVolumeHero = extras !== undefined && extras.totals.volumeUsd >= TOTALS_VOLUME_HERO_MIN_USD;
  let totalsHeroValue: Hero | null = null;
  if (totals && extras && !isZeroActivity) {
    totalsHeroValue = isVolumeHero
      ? makeHero(formatMoney(extras.totals.volumeUsd), extras.totals.volumeUsd, { kind: "money" }, HERO_TAGS.totalsVolume)
      : makeHero(formatCount(tradeCount), tradeCount, { kind: "count" }, tradesTag(tradeCount, truncatedAt !== null), tradeCount === 1 ? "trade" : "trades");
  }
  const feesKnown = extras?.fees !== undefined && extras.fees.usd > 0;
  const feesText = feesKnown && extras?.fees ? formatMoney(extras.fees.usd) : FEES_NOT_COUNTED;
  // A zero is no row: "Failed, fee paid 0" says nothing (R3).
  const failedText = extras?.fees && extras.fees.failedCount > 0 ? formatCount(extras.fees.failedCount) : null;
  const totalsCommon = common("totals", pricedEntries, totals !== undefined && (!isZeroActivity || isNoSwapButActive));
  let noSwapTotals: TotalsSlide["data"] = null;
  if (isNoSwapButActive && activityCount !== null) {
    // R4a: the deck should say what the wallet did. Free tokens are the one kind we count apart, so they get a row and a
    // clause, only when they fit inside the transactions we counted.
    const freeIn = extras?.airdrops?.count ?? 0;
    const showsFreeTokens = freeIn > 0 && freeIn <= activityCount;
    const receiptRows = [{ label: "Transactions", value: formatCount(activityCount) }];
    if (showsFreeTokens) receiptRows.push({ label: NO_SWAP_COPY.freeTokensRow, value: formatCount(freeIn) });
    receiptRows.push({ label: "Fees", value: feesText });
    if (failedText !== null) receiptRows.push({ label: RECEIPT_FAILED_LABEL, value: failedText });
    const freeClause = showsFreeTokens ? ` ${formatCount(freeIn)} of them brought in free tokens.` : "";
    // The no-swap deck has no ticker, so the Perps line sits under the receipt instead (data.perpsLine, rendered).
    noSwapTotals = {
      hero: `${plural(activityCount, "transaction", "transactions")}, and not one swap.${freeClause}`,
      ...(perpsTxCount > 0 ? { perpsLine: perpsLine(perpsTxCount) } : {}),
      tradeCount: "0",
      activeDays: "",
      tokens: "",
      volume: "",
      topToken: null,
      topTokenLabel: "",
      busiestLine: null,
      extraLines: [],
      feesText,
      failedText,
      noSwapReceipt: { rows: receiptRows, total: { label: "Swaps", value: "0" } },
    };
    totalsHeroValue = makeHero(formatCount(activityCount), activityCount, { kind: "count" }, HERO_TAGS.totalsNoSwaps, activityCount === 1 ? "transaction" : "transactions");
  }
  let totalsEmpty = totalsCommon.emptyText;
  if (isNoSwapAndStill) totalsEmpty = NO_SWAP_COPY.stillTotals.replaceAll("{period}", period);
  const totalsSlide: TotalsSlide = {
    ...totalsCommon,
    emptyText: totalsEmpty,
    provenance: isNoSwapButActive ? { ...totalsCommon.provenance, notes: [NO_SWAP_COPY.totalsNote] } : totalsCommon.provenance,
    hero: totalsHeroValue,
    thin: totalsHeroValue !== null && !isVolumeHero,
    data: noSwapTotals ?? (
      totals && extras && !isZeroActivity
        ? {
            hero: totalsHero(tradeCount, extras.totals.activeDays),
            tradeCount: formatCount(tradeCount),
            activeDays: formatCount(extras.totals.activeDays),
            tokens: extras.totals.tokenCount > 0 ? formatCount(extras.totals.tokenCount) : null,
            volume: extras.totals.volumeUsd >= 0.005 ? formatMoney(extras.totals.volumeUsd) : null,
            topToken: extras.totals.topToken ? token(extras.totals.topToken, label) : null,
            topTokenLabel: topTokenLabelFor(extras.totals.tokenCount),
            busiestLine:
              busiest && busiest.swaps >= BUSIEST_MIN_SWAPS && !busiestInPunchline ? `Busiest day: ${date(busiest.date)}, ${plural(busiest.swaps, "trade", "trades")}` : null,
            extraLines,
            feesText,
            failedText,
          }
        : null),
  };

  // 3. Best and toughest trade
  const w = extras?.win;
  const l = extras?.loss;
  const winHalf = w ? tradeHalf("win", w, deadMints, label) : null;
  const lossHalf = l ? tradeHalf("loss", l, deadMints, label) : null;
  const tradeSourceEntries = [...entriesFrom(w?.provenance), ...entriesFrom(l?.provenance)];
  // Profit and loss are priced from CoinGecko, so the drawer lists it next to Helius: token OHLCV (daily close on the trade day,
  // lib/report/stages/pipeline.ts buildOnchainSeries) and SOL/USD daily (buildSolSeries; SOL is the cash leg of most swaps).
  const tradesBase = tradeSourceEntries.length > 0 ? tradeSourceEntries : baseEntries;
  const hasTradeOhlcv = tradesBase.some((e) => e.source.includes("coingecko") && e.endpoint.includes("ohlcv"));
  const hasTradeSol = tradesBase.some((e) => e.source.includes("coingecko") && e.endpoint.includes("coins/solana/market_chart"));
  const tradesEntries: readonly DrawerEntry[] = [
    ...tradesBase,
    ...(priceEntry === undefined || hasTradeOhlcv ? [] : [priceEntry]),
    ...(hasTradeSol ? [] : [{ source: "coingecko" as const, endpoint: "coins/solana/market_chart/range", method: SOL_PROVENANCE_LINE, window: entryWindow }]),
  ];
  // R1: "282 of 640 trades have no cost basis" was never said. The count is the pricing engine's own (coverage.noBasis).
  const noBasisNote = noBasisNoteFor(report.coverage?.noBasis ?? 0);
  const tradesCommon = common("trades", tradesEntries, winHalf !== null || lossHalf !== null);
  const trades: TradesSlide = {
    ...tradesCommon,
    provenance: noBasisNote === null ? tradesCommon.provenance : { ...tradesCommon.provenance, notes: [noBasisNote] },
    setup: tradesSetup(winHalf !== null, lossHalf !== null),
    hero: winHalf?.hero ?? lossHalf?.hero ?? null,
    thin: winHalf === null && lossHalf !== null,
    data: winHalf || lossHalf ? { win: winHalf, loss: lossHalf } : null,
  };

  // 4. Graveyard
  const deadDetails = deadTokens.map((t) => extras?.graveyardDetails.find((d) => d.mint === t.mint));
  const sameDayCount = deadDetails.filter((d) => d !== undefined && Math.round(d.livedDays) === 0).length;
  let sameDayLine: string | null = null;
  if (sameDayCount > 0 && sameDayCount === deadTokens.length && deadTokens.length === 1) sameDayLine = "It had no $100 day after the day you first traded it.";
  else if (sameDayCount > 0 && sameDayCount === deadTokens.length) sameDayLine = `All ${sameDayCount} had no $100 day after the day you first traded them.`;
  else if (sameDayCount > 0) sameDayLine = sameDayCount === 1 ? "1 of them had no $100 day after the day you first traded it." : `${sameDayCount} of them had no $100 day after the day you first traded them.`;
  const crossRefs: string[] = [];
  const winDeath = w?.token.mint ? deadTokens.find((t) => t.mint === w.token.mint) : undefined;
  const lossDeath = l?.token.mint ? deadTokens.find((t) => t.mint === l.token.mint) : undefined;
  if (w && winDeath) crossRefs.push(crossRefLine("win", w, winDeath.deathDate, label));
  if (l && lossDeath) crossRefs.push(crossRefLine("loss", l, lossDeath.deathDate, label));
  const isGraveyardBrag = graveyard !== undefined && deadTokens.length === 0 && tokenCount !== null && tokenCount >= 3;
  let graveyardHero = "";
  let graveyardNote = "";
  if (deadTokens.length > 0 && tokenCount !== null && tokenCount > GRAVEYARD_TOKEN_CAP) {
    // Hero and note are one sentence: "2 of 25" + "most traded tokens have stopped trading". The cap is explained in the drawer.
    graveyardHero = `${deadTokens.length} of ${GRAVEYARD_TOKEN_CAP}`;
    graveyardNote = "most traded tokens have stopped trading";
  } else if (deadTokens.length > 0) {
    graveyardHero = tokenCount === null ? `${deadTokens.length}` : `${deadTokens.length} of ${tokenCount}`;
    graveyardNote = "tokens you touched have stopped trading";
  } else if (isGraveyardBrag) {
    graveyardHero = `All ${tokenCount} still trading`;
    graveyardNote = "Every token you held is still trading.";
  }
  const hasGraveyard = deadTokens.length > 0 || isGraveyardBrag;
  // One sentence on screen (motion.md section 7): the same-day and cross-reference sentences live in Method.
  const graveyardNotes: string[] = [];
  if (sameDayLine !== null) graveyardNotes.push(sameDayLine);
  graveyardNotes.push(...crossRefs);
  const graveyardCommon = common("graveyard", entriesFrom(graveyard?.provenance), hasGraveyard);
  let graveyardHeroValue: Hero | null = null;
  const hasCountedGraveyard = deadTokens.length > 0;
  if (hasCountedGraveyard && tokenCount !== null) {
    const total = tokenCount > GRAVEYARD_TOKEN_CAP ? GRAVEYARD_TOKEN_CAP : tokenCount;
    // "4 of 25" needs its 25 said on screen: only the most traded tokens are checked (R1).
    const tag = tokenCount > GRAVEYARD_TOKEN_CAP ? `${HERO_TAGS.graveyard}, of your ${GRAVEYARD_TOKEN_CAP} most traded` : HERO_TAGS.graveyard;
    graveyardHeroValue = makeHero(graveyardHero, deadTokens.length, { kind: "of", total }, tag);
  } else if (hasCountedGraveyard) {
    graveyardHeroValue = makeHero(graveyardHero, deadTokens.length, { kind: "count" }, HERO_TAGS.graveyard);
  } else if (isGraveyardBrag) {
    graveyardHeroValue = makeHero(graveyardHero, null, { kind: "fixed" }, HERO_TAGS.graveyard);
  }
  const graveyardSlide: GraveyardSlide = {
    ...graveyardCommon,
    hero: graveyardHeroValue,
    thin: deadTokens.length === 1,
    provenance: graveyardNotes.length > 0 ? { ...graveyardCommon.provenance, notes: graveyardNotes } : graveyardCommon.provenance,
    data: hasGraveyard
      ? {
          hero: graveyardHero,
          heroNote: graveyardNote,
          allAlive: deadTokens.length === 0,
          /** Always null since lane V6: the sentence moved to `provenance.notes`. Kept so the component still compiles. */
          sameDayLine: null,
          /** Always empty since lane V6: moved to `provenance.notes`. */
          crossRefs: [],
          // The cap keeps the most-traded dead tokens; the ones shown read in death order, earliest first (review 5).
          tombstones: deadTokens
            .map((t, i) => ({ t, details: deadDetails[i] }))
            .slice(0, MAX_TOMBSTONES)
            .sort((a, b) => a.t.deathDate.localeCompare(b.t.deathDate))
            .map(({ t, details }) => {
              // Pump.fun mints all end in "pump", so the first four characters tell two same-name tokens apart (R4-07: judged
              // over the whole report, not the graveyard alone).
              const stoneLabel = label(t, TOKEN_CHIP_MAX);
              const livedDays = details === undefined ? null : Math.round(details.livedDays);
              const lived = livedDays === null ? null : livedSince(livedDays);
              return {
                token: { symbol: stoneLabel, mint: t.mint, logoUrl: details?.logoUrl },
                firstTraded: details ? date(details.firstTradedAt) : null,
                lastActive: date(t.deathDate),
                lived,
                livedShort: livedShortFor(livedDays),
                diedOnDayOne: livedDays === 0,
              };
            }),
          moreCount: Math.max(0, deadTokens.length - MAX_TOMBSTONES),
        }
      : null,
  };

  // 5. What if
  const picked = pickCounterfactuals(extras);
  const items: WhatIfItem[] = [];
  if (picked.kind !== null) {
    for (const c of picked.list.slice(0, MAX_WHAT_IF_ITEMS)) items.push(whatIfItem(c, picked.kind, picked.list, moneyDisplayFor(extras), label));
  }
  if (extras === undefined && cfSection) {
    items.push({
      kind: "missed",
      token: { symbol: truncateDisplay(shortAddress(cfSection.mint), TOKEN_CHIP_MAX), mint: cfSection.mint },
      priced: true,
      soldOn: date(cfSection.soldAt),
      isPartOfSplit: false,
      daysBefore: null,
      peakOn: null,
      rise: formatMultiple(cfSection.peakMultiple),
      leftOnTable: null,
      soldFor: null,
      drop: null,
      diedOn: null,
      saved: null,
    });
  }
  const itemKind: "missed" | "dodged" | null = items[0]?.kind ?? null;
  const comparable = comparableSolStory(extras);
  const sol = comparable ? solCard(comparable, totals?.realizedPnlUsd) : null;
  // R3-02: with a sale to look at, the saved or missed dollars are the slide and the held-SOL comparison lives on SOL's year
  // (its window is the days you held each token, not the calendar year). Without a sale the comparison is the whole slide.
  const whatIfSol = items.length === 0 ? sol : null;
  const first = items[0];
  let whatIfHeroText = "";
  if (first && itemKind) whatIfHeroText = whatIfHero(first, itemKind);
  else if (sol) whatIfHeroText = sol.hero;
  let whatIfSource: string | undefined;
  const pricesSentence = whatIfSol ? WHAT_IF_PRICES_WITH_SOL : WHAT_IF_PRICES;
  if (itemKind === "missed") whatIfSource = `${whatIfMissedSource(first?.peakOn ?? null)} ${pricesSentence}`;
  else if (itemKind === "dodged") whatIfSource = `${WHAT_IF_SOURCE.dodged} ${pricesSentence}`;
  else whatIfSource = `${SOL_PROVENANCE_LINE}.`;
  const solEntries: readonly DrawerEntry[] = whatIfSol
    ? [{ source: "coingecko", endpoint: "coins/solana/market_chart/range", method: SOL_PROVENANCE_LINE, window: entryWindow }, ...baseEntries]
    : baseEntries;
  const whatIfEntries = [...entriesFrom(cfSection?.provenance), ...(whatIfSol ? solEntries : [])];
  const hasWhatIf = items.length > 0 || sol !== null;
  const firstCf = picked.list[0];
  let whatIfHeroValue: Hero | null = null;
  // R3-02: the dollars are the hero when the report has them; the multiple or the fall stays in the sentence under it.
  if (first !== undefined && itemKind === "missed" && first.leftOnTable !== null) {
    whatIfHeroValue = makeHero(first.leftOnTable, null, { kind: "fixed" }, HERO_TAGS.whatIfMissedUsd);
  } else if (first !== undefined && itemKind === "dodged" && first.saved !== null) {
    whatIfHeroValue = makeHero(first.saved, null, { kind: "fixed" }, HERO_TAGS.whatIfDodgedUsd);
  } else if (firstCf !== undefined && itemKind === "missed" && firstCf.multiple !== undefined) {
    whatIfHeroValue = makeHero(formatMultiple(firstCf.multiple), firstCf.multiple, { kind: "multiple" }, HERO_TAGS.whatIfMissed);
  } else if (firstCf !== undefined && itemKind === "dodged" && firstCf.dropPct !== undefined) {
    // A sale whose token simply stopped trading has no fall to count: no hero, the sentence carries it.
    whatIfHeroValue = makeHero(`-${formatDropPct(firstCf.dropPct)}`, firstCf.dropPct, { kind: "drop" }, HERO_TAGS.whatIfDodged);
  }
  const whatIfCommon = common("what-if", whatIfEntries, hasWhatIf, whatIfSource, whatIfWindowText);
  const whatIf: WhatIfSlide = {
    ...whatIfCommon,
    provenance: noBasisNote === null ? whatIfCommon.provenance : { ...whatIfCommon.provenance, notes: [noBasisNote] },
    setup: items.length === 0 && sol !== null ? SETUP_LINES.whatIfSolOnly : SETUP_LINES.whatIf,
    hero: whatIfHeroValue,
    data: hasWhatIf ? { hero: whatIfHeroText, kind: itemKind, items, sol } : null,
  };

  // 6. How you compare
  const collectedAt = extras?.percentileCollectedAt ?? pctRaw?.collectedAt;
  const isPlaceholderSample = pctSection?.placeholder === true || pctSection?.method === "placeholder";
  let sampleLine = "";
  if (pctSection !== undefined && isPlaceholderSample) {
    sampleLine = `Placeholder: ${formatCount(pctSection.sampleSize)} invented wallets, not real data.`;
  } else if (pctSection !== undefined) {
    sampleLine = SLIDE_COPY.percentile.source
      .replace("{N}", formatCount(pctSection.sampleSize))
      .replace("{date}", collectedAt ? date(collectedAt) : "an earlier day");
  }
  let heroRank = "";
  let heroNote = "";
  if (topPctInfo) {
    const isTop = topPctInfo.value <= TOP_PHRASE_MAX;
    heroRank = rankText(topPctInfo.value);
    heroNote = isTop ? `for ${topPctInfo.label}, among the wallets we sampled` : `of the wallets we sampled, for ${topPctInfo.label}`;
  }
  const percentileCommon = common("percentile", entriesFrom(pctSection?.provenance), pctSection !== undefined && topPctInfo !== null, sampleLine === "" ? undefined : sampleLine);
  const percentileNotes = pctSection === undefined ? [] : caveatsFor(pctSection.method ?? "", pctSection.sampleSize);
  const percentileSlide: PercentileSlide = {
    ...percentileCommon,
    provenance: percentileNotes.length > 0 ? { ...percentileCommon.provenance, notes: percentileNotes } : percentileCommon.provenance,
    data:
      pctSection && topPctInfo
        ? { heroRank, heroNote, topPct: topPctInfo.value, metricLabel: topPctInfo.label, bars, sampleLine }
        : null,
  };

  // Wave C screens (wave-c.md 2.2). Each pure beat builder returns its beat, or null when the screen must stay out; a null
  // beat means the key is simply absent from `built` (never padded). NARR and WHEN are Phase 5 and have no builder.
  const gDead = graveyard ? graveyard.tokens.map((t) => ({ mint: t.mint, symbol: t.symbol, deathDate: t.deathDate })) : null;
  const gInput = { dead: gDead, checkedCount: tokenCount === null ? null : Math.min(tokenCount, GRAVEYARD_TOKEN_CAP), extras };
  const solEntryList: readonly DrawerEntry[] = [{ source: "coingecko", endpoint: "coins/solana/market_chart/range", method: SOL_PROVENANCE_LINE, window: entryWindow }, ...baseEntries];
  const hasWallet = extras !== undefined && !isZeroActivity;
  function tok(symbol: string, mint?: string): TokenView {
    return mint === undefined ? { symbol } : { symbol, mint };
  }
  function fixedHero(text: string, tag: string): Hero {
    return makeHero(text, null, { kind: "fixed" }, tag);
  }
  function monthName(month: string): string {
    return longDay(`${month}-01`).split(" ")[0] ?? month;
  }
  const wave: SlideView[] = [];

  const shapeForQuiz = pickShape({
    tradeCount,
    activeDays: extras?.totals.activeDays ?? null,
    tokenCount,
    deadCount: graveyard ? deadTokens.length : null,
    checkedCount: gInput.checkedCount,
    unrealizedShare: extras?.pnlUnrealizedShare ?? null,
    hasRealizedWin: w?.realized === true,
  });
  const usualQuizOrder: readonly QuizKind[] = quizKindFor(shapeForQuiz) === "q2" ? ["top-token", "trades", "busiest-month"] : ["trades", "busiest-month", "top-token"];
  // Wave 2 (deck-open): when What if follows the quiz, the quiz asks what its lead sale cost (or saved). The lead is the
  // item What if already shows first (`picked`, `first`), never a second pick.
  let quizLead: QuizLeadSale | undefined;
  if (first !== undefined && firstCf !== undefined && itemKind !== null && baseScreens(shapeForQuiz).includes("what-if")) {
    const isMissed = itemKind === "missed";
    quizLead = {
      kind: itemKind,
      priced: first.priced,
      symbol: first.token.symbol,
      usd: (isMissed ? firstCf.missedUsd : firstCf.savedUsd) ?? null,
      label: isMissed ? first.leftOnTable : first.saved,
    };
  }
  const quizInput = { address: report.address, tradeCount, extras, more: deadRefs, ...(quizLead === undefined ? {} : { lead: quizLead }) };
  const quizBeat = hasWallet ? buildQuiz(quizInput, ["regret", "saved", ...usualQuizOrder]) : null;
  function quizView(beat: QuizBeat): SlideView {
    const isLead = beat.kind === "regret" || beat.kind === "saved";
    const quizCommon = common("quiz", baseEntries, true);
    // The regret and saved answers are What if's figure: they carry What if's source, entries and window.
    const leadSource = isLead ? { source: whatIfCommon.source, provenance: { summary: QUIZ_LEAD_DRAWER, entries: whatIfCommon.provenance.entries } } : {};
    return {
      ...quizCommon,
      ...leadSource,
      setup: beat.setup,
      data: {
        kind: beat.kind === "top-token" ? "q2" : "q1",
        topic: beat.kind,
        question: beat.question,
        options: beat.chips.map((c) => c.label),
        correctIndex: beat.answerIndex,
        answer: beat.answerLabel,
        rightLine: beat.rightLine,
        wrongLine: beat.wrongLine,
      },
    };
  }
  if (quizBeat !== null) wave.push(quizView(quizBeat));

  const day1Beat = hasWallet ? buildDay1(extras, deadRefs) : null;
  if (day1Beat !== null) {
    wave.push({
      ...common("day1", baseEntries, true),
      setup: day1Beat.setup,
      hero: fixedHero(day1Beat.hero, truncatedAt === null ? HERO_TAGS.day1 : CUT_COPY.day1Tag),
      data: { dateLabel: day1Beat.date, token: tok(day1Beat.token), sentence: day1Beat.sentence, windowStartsLate: day1Beat.window !== null },
    });
  }

  const busiestBeat = hasWallet ? buildBusiest(extras, deadRefs) : null;
  if (busiestBeat !== null) {
    wave.push({
      ...common("busiest", pricedEntries, true),
      setup: busiestBeat.setup,
      hero: makeHero(formatCount(busiestBeat.swaps), busiestBeat.swaps, { kind: "count" }, HERO_TAGS.busiest, busiestBeat.swaps === 1 ? "trade" : "trades"),
      data: {
        dateLabel: busiestBeat.date,
        swaps: busiestBeat.swaps,
        hourLabel: busiestBeat.hourLabel,
        token: busiestBeat.topToken === null ? null : tok(busiestBeat.topToken),
        sentence: busiestBeat.sentence,
      },
    });
  }

  const rhythmBeat = hasWallet ? buildRhythm(extras) : null;
  const rhythmExtras = extras?.rhythm;
  const rhythmWindowStart = (extras?.coverage.windowStart ?? `${endIso.slice(0, 4)}-01-01`).slice(0, 10);
  const rhythmWindowDays = Math.round((Date.parse(endIso.slice(0, 10)) - Date.parse(rhythmWindowStart)) / 86_400_000) + 1;
  // R1-07: the sentence used when the busiest-day screen is in the deck (picked after the plan, below).
  const rhythmOnlyBeat = hasWallet ? buildRhythm(extras, { busiestShown: true, windowDays: rhythmWindowDays }) : null;
  if (rhythmBeat !== null && rhythmExtras !== undefined) {
    const topMonth = [...rhythmExtras.monthly].sort((a, b) => b.swaps - a.swaps)[0];
    wave.push({
      ...common("rhythm", baseEntries, true),
      setup: rhythmBeat.setup,
      hero: makeHero(formatCount(rhythmBeat.dots.length), rhythmBeat.dots.length, { kind: "count" }, HERO_TAGS.rhythm, "days"),
      data: {
        activeDays: rhythmBeat.dots.length,
        // A streak holding every active day only repeats the hero and the calendar (R4b), so it is dropped.
        streak: streakAddsNews(rhythmExtras.longestStreak, rhythmBeat.dots.length) ? (rhythmExtras.longestStreak ?? null) : null,
        longestBreak: rhythmExtras.longestBreak ?? null,
        months: rhythmExtras.monthly,
        busiestMonth: topMonth === undefined ? null : monthName(topMonth.month),
        sentence: rhythmBeat.sentence,
        days: rhythmBeat.dots,
        windowStart: rhythmWindowStart,
        windowEnd: endIso.slice(0, 10),
      },
    });
  }

  const top5Beat = hasWallet ? buildTop5(extras, tradeCount, deadRefs) : null;
  if (top5Beat !== null) {
    wave.push({
      ...common("top5", pricedEntries, true),
      setup: top5Beat.setup,
      hero: fixedHero(top5Beat.hero, HERO_TAGS.top5),
      data: {
        rows: top5Beat.rows.map((r) => ({ rank: r.rank, token: tok(r.label), swaps: r.swaps, volume: r.volumeUsd === undefined ? null : formatMoney(r.volumeUsd) })),
        // Swap counts cover every token in the window; only a cut window changes what "top five" covers.
        basis: top5Basis(top5Beat.oneTokenLine !== null, top5Beat.rows.length, truncatedAtShort),
        oneTokenLine: top5Beat.oneTokenLine,
      },
    });
  }

  // A year with no swaps still has a wallet and a SOL price: those two screens need no trade.
  const hasExtras = extras !== undefined;
  const heldBeat = hasExtras ? buildHeld(extras, deadRefs) : null;
  const holdings = extras?.holdings;
  if (heldBeat !== null && holdings !== undefined) {
    wave.push({
      ...common("held", pricedEntries, true),
      setup: isZeroActivity ? NO_SWAP_COPY.heldSetup : heldBeat.setup,
      hero: fixedHero(heldBeat.hero, HERO_TAGS.held),
      data: {
        rows: heldBeat.rows.map((r) => ({ token: tok(r.label), value: formatMoney(r.valueUsd) })),
        total: formatMoney(holdings.totalValueUsd),
        count: holdings.count,
        truncated: heldBeat.truncated,
        basis: heldBeat.truncated ? "Top five we could see" : "Your top holdings",
      },
    });
  }

  // NFTs held now (Helius DAS, one page). Skipped under NFTS_MIN_HELD or when the field is absent: the beat is then null.
  const nftsBeat = hasExtras ? buildNfts(extras) : null;
  if (nftsBeat !== null) {
    const nftsEntries: readonly DrawerEntry[] = [
      {
        source: "helius",
        endpoint: "getAssetsByOwner (DAS)",
        method: `Every NFT the wallet holds right now, not burned: ${formatCount(nftsBeat.count)} counted, ${formatCount(nftsBeat.compressed)} of them compressed`,
        window: `As of ${nftsBeat.asOfLabel}`,
      },
    ];
    wave.push({
      ...common("nfts", nftsEntries, true, undefined, `As of ${nftsBeat.asOfLabel}.`),
      setup: SETUP_LINES.nfts,
      hero: makeHero(formatCount(nftsBeat.count), nftsBeat.count, { kind: "count" }, HERO_TAGS.nfts),
      punchlines: [nftsBeat.punchline],
      data: { count: nftsBeat.count, compressed: nftsBeat.compressed, collections: nftsBeat.collections, topCollection: nftsBeat.top, asOfLabel: nftsBeat.asOfLabel },
    });
  }

  // R1-07 (D-070): the receipt already shows the fees and the failed count, so the small print never repeats them.
  const isReceiptShown = totalsSlide.data !== null && totalsSlide.data.noSwapReceipt === undefined;
  const tickerBeat = hasWallet ? buildTicker(extras, perpsTxCount, { receipt: isReceiptShown }) : null;
  if (tickerBeat !== null) {
    wave.push({ ...common("ticker", baseEntries, true), setup: tickerBeat.setup, data: { facts: tickerBeat.facts } });
  }

  const feesBeat = hasWallet ? buildFees(extras) : null;
  const feesExtras = extras?.fees;
  if (feesBeat !== null && feesExtras !== undefined) {
    const hasFailedTries = feesExtras.failedCount > 0;
    const feesHero = hasFailedTries
      ? makeHero(formatCount(feesExtras.failedCount), feesExtras.failedCount, { kind: "count" }, HERO_TAGS.feesFailed)
      : makeHero(formatMoney(feesExtras.usd), feesExtras.usd, { kind: "money" }, HERO_TAGS.feesPaid);
    wave.push({
      ...common("fees", pricedEntries, true),
      setup: feesBeat.setup,
      hero: feesHero,
      data: { paid: feesExtras.usd > 0 ? formatMoney(feesExtras.usd) : FEES_NOT_COUNTED, failedCount: feesExtras.failedCount, sentence: feesBeat.sentence },
    });
  }

  const solYearBeat = hasExtras ? buildSolYear(extras) : null;
  const solYearExtras = extras?.solYear;
  if (solYearBeat !== null && solYearBeat.line !== null && solYearExtras !== undefined) {
    const isUp = solYearExtras.last.usd > solYearExtras.first.usd;
    const movePct = Math.round((Math.abs(solYearExtras.last.usd - solYearExtras.first.usd) / solYearExtras.first.usd) * 100);
    // An old stored report has no January 1 SOL point: reconcileReport starts the year on the first drawn point (Jan 7,
    // say). The footnote and the Method window then name that day, the one the hero, the from line and the % move use.
    const solStartIso = dayOf(solYearExtras.first.date);
    const isSolStartLate = solStartIso > dayOf(extras?.coverage.windowStart ?? SOL_YEAR_START);
    const solWindowText = isSolStartLate ? `Window: ${date(solStartIso)} to ${date(endIso)}.` : undefined;
    const solYearEntries: readonly DrawerEntry[] = isSolStartLate
      ? solEntryList.map((e) => (e.endpoint === "coins/solana/market_chart/range" ? { ...e, window: `${dateShort(solStartIso)} to ${dateShort(endIso)}, UTC` } : e))
      : solEntryList;
    let changeLine = "SOL barely moved";
    if (solYearBeat.hero !== "FLAT" && isUp) changeLine = `SOL rose ${movePct}%`;
    else if (solYearBeat.hero !== "FLAT") changeLine = `SOL fell ${movePct}%`;
    wave.push({
      ...common("solyear", solYearEntries, true, undefined, solWindowText),
      setup: isZeroActivity ? NO_SWAP_COPY.solyearSetup : solYearBeat.setup,
      hero: fixedHero(solYearBeat.hero, HERO_TAGS.solyear),
      data: {
        from: `${formatMoney(solYearExtras.first.usd)} on ${shortDay(solYearExtras.first.date)}`,
        to: `${formatMoney(solYearExtras.last.usd)} on ${shortDay(solYearExtras.last.date)}`,
        changeLine,
        isUp,
        high: `${formatMoney(solYearExtras.high.usd)} on ${shortDay(solYearExtras.high.date)}`,
        low: `${formatMoney(solYearExtras.low.usd)} on ${shortDay(solYearExtras.low.date)}`,
        points: solYearBeat.line.points,
        honestyLine: SOL_NOT_YOURS,
        // No swap, no "you against SOL": both results would be zero.
        comparison: solYearBeat.comparison === null || isZeroActivity ? null : sol,
      },
    });
  }

  const solMomentsBeat = hasWallet ? buildSolMoments(extras) : null;
  if (solMomentsBeat !== null && solYearExtras !== undefined) {
    const worstTraded = solMomentsBeat.moments.find((m) => m.kind === "worst")?.traded ?? null;
    wave.push({
      ...common("solmoments", solEntryList, true),
      setup: solMomentsBeat.setup,
      hero: fixedHero(solMomentsBeat.hero, HERO_TAGS.solmomentsWorst),
      data: {
        worstDay: { dateLabel: longDay(solYearExtras.worstDay.date), pct: `${Math.round(solYearExtras.worstDay.pct)}%`, traded: worstTraded },
        honestyLine: SOL_NOT_YOURS,
      },
    });
  }

  const longHoldBeat = hasWallet ? buildLongHold(extras, deadRefs) : null;
  const longest = extras?.holds?.longest;
  if (longHoldBeat !== null && longest !== undefined && extras !== undefined) {
    wave.push({
      ...common("longhold", baseEntries, true),
      setup: longHoldBeat.setup,
      hero: fixedHero(longHoldBeat.hero, HERO_TAGS.longhold),
      data: {
        token: tok(label(longest.token, TOKEN_CHIP_MAX), longest.token.mint),
        days: longest.days,
        from: longest.from,
        to: longest.to,
        medianDays: extras.holds?.medianDays ?? null,
        sentence: longHoldBeat.sentence,
      },
    });
  }

  const doaBeat = hasWallet ? buildDoa(gInput) : null;
  /** The DOA hero's token and its sentence, for the graveyard repeat check after the plan (R2-07). */
  let doaMint: string | null = null;
  let doaSentence: string | null = null;
  if (doaBeat !== null && extras !== undefined) {
    const lived = extras.graveyardDetails.flatMap((d) => {
      const t = deadTokens.find((dead) => dead.mint === d.mint);
      return t === undefined ? [] : [{ token: t, days: d.livedDays }];
    });
    const shortest = lived.reduce((best, row) => (row.days < best.days ? row : best), lived[0] ?? { token: deadTokens[0], days: 0 });
    const shortestToken = shortest.token;
    if (shortestToken !== undefined) {
      doaMint = shortestToken.mint;
      doaSentence = doaBeat.sentence;
      wave.push({
        ...common("doa", baseEntries, true),
        setup: doaBeat.setup,
        hero: fixedHero(doaBeat.hero, HERO_TAGS.doa),
        data: {
          token: tok(label(shortestToken, TOKEN_CHIP_MAX), shortestToken.mint),
          lived: capitalizeFirst(deadAfterText(Math.round(shortest.days))),
          // The "N of the M tokens we checked" count is the graveyard's hero one screen earlier: said once (R1).
          sentence: doaBeat.sentence,
        },
      });
    }
  }

  const survivorsBeat = hasWallet ? buildSurvivors(gInput) : null;
  if (survivorsBeat !== null && extras !== undefined) {
    wave.push({
      ...common("survivors", baseEntries, true),
      setup: survivorsBeat.setup,
      hero: fixedHero(survivorsBeat.hero, HERO_TAGS.survivors),
      data: {
        tokens: (extras.topTokens ?? []).map((t) => tok(label(t.token, TOKEN_CHIP_MAX), t.token.mint)),
        count: gInput.checkedCount ?? 0,
        sentence: survivorsBeat.sentence,
      },
    });
  }

  // Deck assembly (wave-c.md 2.1 to 2.3). Every screen that has a builder is built above; one without a builder is
  // simply absent from `built`, so the selector treats its slot as having no data and skips it.
  const built = new Map<SlideKey, SlideView>();
  // Intro, persona and card are always in the deck (deck-shape ALWAYS), so the plan does not wait for them: they are
  // built after it, from what the planned screens show (one story: the opener and the persona point at a shown fact).
  const builtViews: readonly SlideView[] = [totalsSlide, trades, graveyardSlide, whatIf, percentileSlide, ...wave];
  for (const view of builtViews) built.set(view.key, view);
  const available = new Set<SlideKey>();
  for (const view of builtViews) {
    if (view.data !== null) available.add(view.key);
  }
  const deckFacts: Omit<DeckFacts, "available"> = {
    tradeCount,
    activeDays: extras?.totals.activeDays ?? null,
    tokenCount,
    deadCount: graveyard ? deadTokens.length : null,
    checkedCount: tokenCount === null ? null : Math.min(tokenCount, GRAVEYARD_TOKEN_CAP),
    unrealizedShare: extras?.pnlUnrealizedShare ?? null,
    hasRealizedWin: w?.realized === true,
    // The receipt's Fees and Failed rows are the fees screen's only figures: no fees reserve next to them.
    receiptShowsFees: isReceiptShown,
  };
  let plan = planDeck({ ...deckFacts, available });
  /** Drops a planned screen when the deck still holds DECK_FLOOR counted screens without it; false (kept) otherwise. */
  function dropIfFloorHolds(key: SlideKey): boolean {
    const without = new Set(available);
    without.delete(key);
    const alt = planDeck({ ...deckFacts, available: without });
    if (countedScreens(alt.keys) < DECK_FLOOR) return false;
    available.delete(key);
    built.delete(key);
    plan = alt;
    return true;
  }
  // R2-08: a toughest trade with no win beside it and a loss under TRADES_LONE_LOSS_MIN_USD is not a story worth a
  // screen (4DaB: "-$18 lost on your toughest trade" as the full hero).
  const isTinyLoneLoss = trades.data !== null && trades.data.win === null && l !== undefined && Math.abs(l.lossUsd) < TRADES_LONE_LOSS_MIN_USD;
  if (isTinyLoneLoss && plan.keys.includes("trades")) dropIfFloorHolds("trades");
  // R2-07: dead on arrival right after the graveyard named the same token as "Quiet after your trade" on its stone. Its one fact
  // (quickest and slowest) moves to the graveyard's Method notes and the screen drops, when the floor holds.
  const graveStoneMints = new Set((graveyardSlide.data?.tombstones ?? []).flatMap((t) => (t.token.mint === undefined ? [] : [t.token.mint])));
  const isDoaRepeat = doaMint !== null && graveStoneMints.has(doaMint) && plan.keys.includes("graveyard") && plan.keys.includes("doa");
  if (isDoaRepeat && doaSentence !== null && dropIfFloorHolds("doa")) {
    const oldNotes = graveyardSlide.provenance.notes ?? [];
    // The same-day note can already say it word for word (28K7: "All 5 had no $100 day after the day you first traded them.").
    const notes = oldNotes.includes(doaSentence) ? oldNotes : [...oldNotes, doaSentence];
    built.set("graveyard", { ...graveyardSlide, provenance: { ...graveyardSlide.provenance, notes } });
  }
  // R1-07 (D-070), R2-07: the small print drops "N trades in one day" when the busiest-day screen shows it, or when the
  // rhythm screen does (without the busiest screen, the rhythm sentence names the busiest day). Left with fewer than two
  // facts it is skipped (the builder's own rule) and the deck is planned again without it. Dropping a screen only adds
  // reserves, so the screen that owns the busiest day stays in the second plan.
  const isBusiestDayShown = plan.keys.includes("busiest") || plan.keys.includes("rhythm");
  if (isBusiestDayShown && plan.keys.includes("ticker")) {
    const slimTicker = buildTicker(extras, perpsTxCount, { receipt: isReceiptShown, busiest: true });
    if (slimTicker === null) {
      available.delete("ticker");
      built.delete("ticker");
      plan = planDeck({ ...deckFacts, available });
    } else {
      built.set("ticker", { ...common("ticker", baseEntries, true), setup: slimTicker.setup, data: { facts: slimTicker.facts } });
    }
  }
  // The Perps line lives on the small print. When the small print is not in the final plan (it drops whenever the
  // receipt owns fees and failed and too few facts are left), the line moves under the receipt so it is still said once.
  const totalsView = built.get("totals");
  const isPerpsOrphaned = perpsTxCount > 0 && !plan.keys.includes("ticker");
  const isSwapReceipt = totalsView?.key === "totals" && totalsView.data !== null && totalsView.data.noSwapReceipt === undefined;
  if (isPerpsOrphaned && isSwapReceipt && totalsView.key === "totals" && totalsView.data !== null) {
    built.set("totals", { ...totalsView, data: { ...totalsView.data, perpsLine: perpsLine(perpsTxCount) } });
  }
  // R1-07: the busiest screen owns the busiest day, so the rhythm sentence says only what the rhythm shows.
  const rhythmView = built.get("rhythm");
  const isRhythmBusiestRepeat = plan.keys.includes("busiest") && plan.keys.includes("rhythm");
  if (isRhythmBusiestRepeat && rhythmOnlyBeat !== null && rhythmView?.key === "rhythm" && rhythmView.data !== null) {
    built.set("rhythm", { ...rhythmView, data: { ...rhythmView.data, sentence: rhythmOnlyBeat.sentence } });
  }
  // One story (narrative lane, Dec 9): the opener, the persona and the card point only at facts a planned screen shows.
  const planHas = (key: SlideKey): boolean => plan.keys.includes(key);
  /** Whether `a` comes before `b` in the planned deck (both planned). */
  const isPlannedBefore = (a: SlideKey, b: SlideKey): boolean => planHas(a) && planHas(b) && plan.keys.indexOf(a) < plan.keys.indexOf(b);
  // Wave 2 (deck-open): the regret or saved quiz asks about What if's lead sale, so it needs What if right behind it.
  // Otherwise the usual question is asked (built from the same data, so the plan does not change).
  const isLeadQuiz = quizBeat !== null && (quizBeat.kind === "regret" || quizBeat.kind === "saved");
  let deckQuiz: QuizBeat | null = quizBeat;
  if (isLeadQuiz && !planHas("what-if") && hasWallet) {
    deckQuiz = buildQuiz({ address: report.address, tradeCount, extras, more: deadRefs }, usualQuizOrder);
    if (deckQuiz === null) built.delete("quiz");
    else built.set("quiz", quizView(deckQuiz));
  }
  // Bridges: the quiz and the receipt said "Before the receipt" and "First, the receipt". With What if or the graveyard
  // between them, the quiz is not before the receipt and the receipt is not first.
  const afterQuiz = plan.keys[plan.keys.indexOf("quiz") + 1];
  const plannedQuiz = built.get("quiz");
  if (planHas("quiz") && afterQuiz !== "totals" && plannedQuiz !== undefined && plannedQuiz.setup !== SETUP_BEFORE_FINDING) {
    built.set("quiz", { ...plannedQuiz, setup: SETUP_BEFORE_FINDING });
  }
  const isFindingFirst = isPlannedBefore("what-if", "totals") || isPlannedBefore("graveyard", "totals");
  const receiptView = built.get("totals");
  if (isFindingFirst && receiptView !== undefined) {
    built.set("totals", { ...receiptView, setup: truncatedAt === null ? SETUP_LINES.totalsAfterFinding : CUT_COPY.totalsAfterFinding });
  }
  const heroPick = pickCounterfactuals(extras);
  const isWhatIfShown = planHas("what-if") && whatIf.data !== null;
  /** The sales What if lists, in its order: the only sales the opener, the persona and the card may name. */
  const shownSales: readonly BestCf[] = isWhatIfShown ? heroPick.list.slice(0, MAX_WHAT_IF_ITEMS) : [];
  const shownWin = planHas("trades") && trades.data?.win !== null && trades.data?.win !== undefined ? w : undefined;
  const isGraveyardShown = planHas("graveyard") && graveyardSlide.data !== null;
  // R2-03: the missed sale What if leads with is the same token as the best trade the trades screen showed (5FZf: MIHAO
  // 14x, then sold part of it before a 12x). What if says so instead of reading like a different story.
  const whatIfFirst = whatIf.data?.items[0];
  const isMissedBestTrade =
    shownWin !== undefined &&
    whatIf.data !== null &&
    whatIf.data.kind === "missed" &&
    whatIfFirst !== undefined &&
    whatIfFirst.token.mint !== undefined &&
    whatIfFirst.token.mint === shownWin.token.mint &&
    planHas("what-if");
  if (isMissedBestTrade && whatIf.data !== null) {
    built.set("what-if", { ...whatIf, data: { ...whatIf.data, hero: bestTradeWhatIfHero(whatIf.data.hero, { soldOn: whatIfFirst.soldOn, when: missedWhen(whatIfFirst), tradeSoldOn: shownWin.soldAt ? date(shownWin.soldAt) : null }) } });
  }
  // D-037: slide 1 and the card lead with the sale the what-if slide leads with, when it is a real miss.
  const heroCf = heroPick.kind === "missed" ? shownSales[0] : undefined;
  let missedHero: WhatIfItem | null = null;
  if (heroCf !== undefined && (heroCf.multiple ?? 0) >= MISSED_HERO_MIN_MULTIPLE) missedHero = whatIfItem(heroCf, "missed", heroPick.list, moneyDisplayFor(extras), label);
  const isWinBigEnough = shownWin !== undefined && shownWin.multiple >= INTRO_WIN_MIN_MULTIPLE && shownWin.profitUsd >= INTRO_WIN_MIN_USD;
  const dodgedCf = heroPick.kind === "dodged" ? shownSales[0] : undefined;
  const isDodgedBigEnough = dodgedCf !== undefined && (dodgedCf.savedUsd ?? 0) >= INTRO_DODGED_MIN_USD;
  // 1. Your year
  const hasIntroData = totals !== undefined && !isZeroActivity;
  // D-058: one owner per fact. The Intro shows no number another screen owns, so the hero is a word: the lead sale's
  // ticker, else the best trade's (when it is big enough to be a story), else the sale that dodged a fall, else the year.
  // Each token is one a later screen pays off (What if, or Best and toughest), never a crumb.
  // R4b: a report cut at the transaction cap covers January 1 to the cut day, so slide 1 never says "year".
  const isCutReport = truncatedAt !== null;
  const introHooks = isCutReport ? INTRO_CUT.hooks : INTRO_HOOKS;
  let introHero: Hero | null = null;
  let introTeaser = "";
  let introToken: TokenView | null = null;
  let introHook: IntroHook | null = null;
  let hookToken: TokenView | null = null;
  let hookCopy: IntroHook | null = null;
  let hookTag = "";
  if (missedHero !== null) {
    hookToken = missedHero.token;
    hookCopy = introHooks.missed;
    hookTag = HERO_TAGS.introLead;
  } else if (isWinBigEnough && shownWin !== undefined) {
    hookToken = token(shownWin.token, label);
    hookCopy = introHooks.win;
    hookTag = HERO_TAGS.introWin;
  } else if (isDodgedBigEnough && dodgedCf !== undefined) {
    hookToken = token(dodgedCf.token, label);
    hookCopy = introHooks.dodged;
    hookTag = HERO_TAGS.introDodged;
  }
  if (hasIntroData && hookToken !== null && hookCopy !== null) {
    // The label is already uppercase (D-067); a mint suffix keeps its own case (R4-07).
    introHero = makeHero(hookToken.symbol, null, { kind: "fixed" }, hookTag);
    // Wave 2: the regret quiz right after the Intro asks what the missed sale cost, so the line invites that guess.
    const isRegretNext = hookCopy === introHooks.missed && deckQuiz?.kind === "regret" && plan.keys[plan.keys.indexOf("intro") + 1] === "quiz";
    const cta = isRegretNext ? INTRO_CTA_GUESS : hookCopy.cta;
    introHook = { before: hookCopy.before, after: hookCopy.after, cta };
    introToken = hookToken;
    introTeaser = `${hookCopy.before}${hookCopy.after} ${cta}`;
  } else if (hasIntroData) {
    // The setup line above already says the period and the address, so the hero tag does not repeat them.
    introHero = makeHero(`${PERIOD_YEAR}`, null, { kind: "fixed" }, HERO_TAGS.introYear);
    introTeaser = isCutReport ? INTRO_CUT.teasers[plan.shape] : INTRO_TEASERS[plan.shape];
  } else if (isNoSwapButActive || isNoSwapAndStill) {
    introHero = makeHero(`${PERIOD_YEAR}`, null, { kind: "fixed" }, HERO_TAGS.introYear);
    introTeaser = (isNoSwapButActive ? NO_SWAP_COPY.introActive : NO_SWAP_COPY.introStill).replaceAll("{period}", period);
  }
  const hasIntroView = hasIntroData || isNoSwapButActive || isNoSwapAndStill;
  const intro: IntroSlide = {
    ...common("intro", pricedEntries, hasIntroView),
    ...(isCutReport ? { label: INTRO_CUT.label, headline: INTRO_CUT.headline, setup: INTRO_CUT.setup } : {}),
    hero: introHero,
    thin: hasIntroView && introToken === null,
    data:
      hasIntroView
        ? { shortAddress: short, period: periodShown, teaser: introTeaser, token: introToken, hook: introHook }
        : null,
  };

  // 7. Your card
  const result = extras?.pnlTotalUsd ?? totals?.realizedPnlUsd;
  const hasCrossRef = crossRefs[0] !== undefined;
  const cardActiveDays = totals ? (extras?.totals.activeDays ?? null) : null;
  let cardMoment = "";
  if (missedHero !== null) {
    const left = missedHero.leftOnTable === null ? "" : ` That left ${missedHero.leftOnTable} behind.`;
    cardMoment = `${missedCardSentence(missedHero)}${left}`;
  } else if (moment) cardMoment = moment.text;
  else if (hasCrossRef) cardMoment = crossRefs[0] ?? "";
  // No "N of the M tokens have stopped trading" fallback here: the card always carries the "N dead tokens" chip, so it
  // would say the same thing twice (D-058).
  else if (topPctInfo && topPctInfo.value <= TOP_PHRASE_MAX) cardMoment = `${heroRank} for ${topPctInfo.label}.`;
  else if (cardActiveDays !== null && cardActiveDays > 0) cardMoment = cardActiveDaysMoment(cardActiveDays, period);
  // Nothing honest left: the moment stays empty and the card shows its chips only. The trade count is the first chip
  // already (D-058, one owner per fact), so it is never repeated here.
  const chips: CardChip[] = [];
  if (totals) chips.push({ key: "trades", text: plural(tradeCount, "trade", "trades") });
  if (deadTokens.length > 0) chips.push({ key: "dead", text: `${plural(deadTokens.length, "dead token", "dead tokens")}` });
  else if (extras?.totals.topToken) chips.push({ key: "topToken", text: `${topTokenLabelFor(extras.totals.tokenCount)}: ${label(extras.totals.topToken, TOKEN_CHIP_MAX)}` });
  if (topPctInfo && topPctInfo.value <= TOP_PHRASE_MAX) chips.push({ key: "rank", text: `Top ${topPctInfo.value}% of ${formatCount(pctSection?.sampleSize ?? 0)} sampled wallets` });
  // The persona's "why" names a fact the deck showed: a sale What if lists, the trade Best and toughest shows, the
  // graveyard's count, or the receipt's numbers. A rule whose fact no screen shows does not fire.
  const topRef = extras?.totals.topToken;
  const archetype = pickArchetype({
    tradeCount,
    activeDays: extras?.totals.activeDays ?? null,
    tokenCount,
    deadCount: graveyard && isGraveyardShown ? deadTokens.length : null,
    checkedCount: tokenCount === null || !isGraveyardShown ? null : Math.min(tokenCount, GRAVEYARD_TOKEN_CAP),
    // R4-07: the persona names tokens by the same report-wide labels the screens use.
    win: shownWin ? { token: { symbol: label(shownWin.token) }, realized: shownWin.realized, holdDays: shownWin.holdDays, multiple: shownWin.multiple } : null,
    counterfactuals: shownSales.map((c) => ({ ...c, token: { ...c.token, symbol: label(c.token) } })),
    heldMints: heldMintsOf(extras),
    // R2-07: the stones the graveyard showed, so the Gravedigger reason names them instead of repeating its count.
    deadNames: isGraveyardShown ? (graveyardSlide.data?.tombstones ?? []).map((t) => t.token.symbol) : [],
    ...(tokenCount === 1 && topRef !== undefined ? { onlyToken: { symbol: label(topRef) } } : {}),
  });
  const cardBase = common("card", pricedEntries, !isZeroActivity);
  const cardCommon = isNoSwapButActive ? { ...cardBase, emptyText: NO_SWAP_COPY.card.replaceAll("{period}", period) } : cardBase;
  const card: CardSlide = {
    ...cardCommon,
    provenance: { ...cardCommon.provenance, notes: [CARD_PRIVACY_NOTE] },
    // An empty year: the empty line is said once (a punchline with the same words is dropped).
    // A wallet that was active without a swap is not "a quiet year": its card line says why there is no card, alone.
    punchlines: isZeroActivity && !isNoSwapButActive ? (deck.card ?? []).filter((p) => p.text !== cardCommon.emptyText) : [],
    thin: !isZeroActivity && archetype.id === "quiet-one",
    data:
      totals && !isZeroActivity
        ? {
            moment: cardMoment,
            chips,
            shortAddress: short,
            period: cardPeriod,
            archetype,
            result: result === undefined ? null : { label: truncatedAtShort === null ? RESULT_LABEL : resultLabelThrough(truncatedAtShort), value: signed(result), isGain: result >= 0 },
          }
        : null,
  };

  const persona: PersonaSlide = {
    ...common("persona", pricedEntries, !isZeroActivity),
    // A wallet cut at the transaction cap is asked about the window it covers, never "this year" (R2).
    setup: truncatedAt === null ? SETUP_LINES.persona : `So, who were you from ${periodShown}?`,
    thin: !isZeroActivity && archetype.id === "quiet-one",
    data: isZeroActivity ? null : { archetype, why: personaWhy(archetype.why) },
  };

  // Wave 3 (deck-utility): after the card, what you can do with your year. Every example line is a string a screen or the
  // receipt already shows (lib/slides/beats/utility.ts), read from the same facts the planned screens used.
  // The books line names the Top five's number one with its count, as that screen said it; without the Top five, the
  // card chip's "Most traded" token and no count (a count is repeated only where a screen already showed it).
  const top5First = planHas("top5") ? top5Beat?.rows[0] : undefined;
  const cardTopToken = extras?.totals.topToken;
  const chipLabel = topTokenLabelFor(extras?.totals.tokenCount ?? 0);
  let utilityTopToken: UtilityInput["topToken"] = null;
  if (top5First !== undefined) utilityTopToken = { chip: chipLabel, label: top5First.label, swaps: top5First.swaps };
  else if (cardTopToken) utilityTopToken = { chip: chipLabel, label: label(cardTopToken, TOKEN_CHIP_MAX), swaps: null };
  const utilityBeat = buildUtility({
    address: report.address,
    showsSale: shownSales.length > 0,
    showsDead: isGraveyardShown && (graveyardSlide.data?.tombstones.length ?? 0) > 0,
    personaTitle: planHas("persona") && persona.data !== null ? persona.data.archetype.title : null,
    coverage: report.coverage === undefined ? null : report.coverage,
    topToken: utilityTopToken,
  });
  const utility: UtilitySlide = { ...common("utility", pricedEntries, true), data: utilityBeat };

  built.set(intro.key, intro);
  built.set(persona.key, persona);
  built.set(card.key, card);
  built.set(utility.key, utility);

  // One owner per fact (D-058): when What if shows the held-SOL rows, SOL's year keeps SOL's own story only.
  // R3-02: with a sale to look at the slide leaves the rows out (the dollars are its hero), so SOL's year carries them.
  const whatIfShowsSol = plan.keys.includes("what-if") && whatIf.data !== null && whatIf.data.sol !== null && whatIf.data.items.length === 0;
  const slides: SlideView[] = [];
  for (const key of plan.keys) {
    const view = built.get(key);
    if (view === undefined) continue;
    const isSolYearRepeat = view.key === "solyear" && view.data !== null && view.data.comparison !== null && whatIfShowsSol;
    if (isSolYearRepeat && view.key === "solyear" && view.data !== null) slides.push({ ...view, data: { ...view.data, comparison: null } });
    else slides.push(view);
  }
  const fields = assignFields(slides.map((v) => v.key));

  return {
    address: report.address,
    shortAddress: short,
    period,
    slides,
    shape: plan.shape,
    fields,
    banners: {
      sharingOff: coverage?.sharingOff ?? false,
      pricedTopTokens: coverage?.pricedTopTokens ?? null,
      truncatedAt,
      truncatedLine: truncatedAt === null ? null : truncatedLineFor(truncatedAt, report.coverage?.transactions ?? null),
    },
    metrics: derived.metrics,
    bestMoment: moment,
    profitLabels: PROFIT_LABELS,
  };
}
