// Deck shape and floor (docs/plans/wave-c.md 2.1 to 2.3, docs/design/story-arc.md sections 4 and 5). Pure: no clock, no network.
// The shape only picks screens. The archetype (lib/slides/archetype.ts) is unchanged and picks the card title.
import { SLIDE_KEYS, type SlideKey } from "@/lib/content/types";
import { GRAVEDIGGER_MIN_DEAD, GRAVEDIGGER_MIN_SHARE, GRINDER_MIN_TRADES_PER_DAY } from "@/lib/slides/archetype";
import type { ReportExtras } from "@/lib/report/extras-schema";

export type DeckShape = "graveyard" | "thin" | "holder" | "heavy" | "degen";

export const THIN_MAX_TRADES = 10;
export const HEAVY_MIN_TRADES = 200;
export const HOLDER_MIN_UNREALIZED_SHARE = 0.5;
export const DECK_FLOOR = 10;
/** The wallet needs at least this many trades for a quiz question to have a decoy to beat. */
export const QUIZ_MIN_TRADES = 2;
export const RHYTHM_MIN_ACTIVE_DAYS = 2;
export const TOP5_MIN_TOKENS = 3;
export const TICKER_MIN_FACTS = 2;
/** Fewer NFTs than this and the screen has nothing to say: the slot is dropped. */
export const NFTS_MIN_HELD = 3;

export interface DeckFacts {
  readonly tradeCount: number;
  readonly activeDays: number | null;
  readonly tokenCount: number | null;
  readonly deadCount: number | null;
  /** The graveyard check's own denominator (most traded tokens, capped). */
  readonly checkedCount: number | null;
  readonly unrealizedShare: number | null;
  readonly hasRealizedWin: boolean;
  /**
   * The In numbers receipt shows the Fees and Failed rows (every wallet that swapped and has fee data). The fees screen
   * shows the same two figures and nothing else from the data, so it is no reserve next to it.
   */
  readonly receiptShowsFees?: boolean;
  /** Keys whose data exists. A slot not listed here is dropped, never padded. intro, totals, persona, card and utility are implied. */
  readonly available: ReadonlySet<SlideKey>;
}

export function pickShape(f: Omit<DeckFacts, "available">): DeckShape {
  const hasChecked = f.checkedCount !== null && f.checkedCount > 0 && f.deadCount !== null;
  if (hasChecked && f.deadCount !== null && f.checkedCount !== null) {
    const isMostlyDead = f.deadCount / f.checkedCount >= GRAVEDIGGER_MIN_SHARE;
    if (isMostlyDead && f.deadCount >= GRAVEDIGGER_MIN_DEAD) return "graveyard";
  }
  if (f.tradeCount < THIN_MAX_TRADES) return "thin";
  const isMostlyUnrealized = f.unrealizedShare !== null && f.unrealizedShare >= HOLDER_MIN_UNREALIZED_SHARE;
  const perDay = f.activeDays !== null && f.activeDays > 0 ? f.tradeCount / f.activeDays : 0;
  const isHeavy = f.tradeCount >= HEAVY_MIN_TRADES || perDay >= GRINDER_MIN_TRADES_PER_DAY;
  // A wallet trading at heavy volume or Grinder pace did not "mostly hold on" (review 5), whatever it still holds.
  if (isMostlyUnrealized && !f.hasRealizedWin && !isHeavy) return "holder";
  if (isHeavy) return "heavy";
  return "degen";
}

/** Which question the quiz asks: Q1 (a biggest hold or sale) for holder, heavy and thin, Q2 (the most-traded token) for degen and graveyard. */
export function quizKindFor(shape: DeckShape): "q1" | "q2" {
  if (shape === "degen" || shape === "graveyard") return "q2";
  return "q1";
}

/**
 * Each shape's screens in deck order (DECK_ORDER). Wave 2 (deck-open): the finding by slide 3. Right after the quiz come
 * What if, then the graveyard, whichever the shape has; every other screen keeps its master order (SLIDE_KEYS).
 */
const BASE: Readonly<Record<DeckShape, readonly SlideKey[]>> = {
  heavy: ["intro", "quiz", "what-if", "graveyard", "totals", "busiest", "rhythm", "top5", "nfts", "ticker", "narr", "solyear", "when", "trades", "percentile", "persona", "card", "utility"],
  degen: ["intro", "quiz", "what-if", "graveyard", "totals", "day1", "rhythm", "top5", "nfts", "ticker", "narr", "solyear", "when", "trades", "percentile", "persona", "card", "utility"],
  graveyard: ["intro", "quiz", "what-if", "graveyard", "totals", "day1", "rhythm", "top5", "nfts", "ticker", "narr", "solyear", "when", "trades", "doa", "percentile", "persona", "card", "utility"],
  // Graveyard sits in every shape (narrative lane, Dec 9): the card names the dead tokens, so a screen must show them first.
  holder: ["intro", "quiz", "graveyard", "totals", "day1", "rhythm", "held", "nfts", "ticker", "narr", "solyear", "when", "trades", "survivors", "percentile", "persona", "card", "utility"],
  thin: ["intro", "quiz", "graveyard", "totals", "day1", "rhythm", "held", "nfts", "ticker", "solyear", "percentile", "persona", "card", "utility"],
};

/** The screens that open the deck right after the quiz, in this order (wave 2, deck-open). */
export const LEAD_SCREENS: readonly SlideKey[] = ["what-if", "graveyard"];

/** SLIDE_KEYS with LEAD_SCREENS moved to directly after the quiz. Every deck is a subset of this list, in this order. */
export const DECK_ORDER: readonly SlideKey[] = (() => {
  const rest = SLIDE_KEYS.filter((k) => !LEAD_SCREENS.includes(k));
  const at = rest.indexOf("quiz") + 1;
  return [...rest.slice(0, at), ...LEAD_SCREENS, ...rest.slice(at)];
})();

/** A shape's screen list (deck order), for tests and docs. */
export function baseScreens(shape: DeckShape): readonly SlideKey[] {
  return BASE[shape];
}

/** The only screens a wallet with no swaps can fill: none needs a trade. */
export const NO_SWAP_SCREENS: readonly SlideKey[] = ["held", "nfts", "solyear"];

/** Added in this order, one at a time, until the deck has DECK_FLOOR screens. */
export const RESERVE_ORDER: readonly SlideKey[] = ["day1", "rhythm", "solyear", "solmoments", "held", "fees", "busiest", "longhold"];

const ALWAYS: ReadonlySet<SlideKey> = new Set<SlideKey>(["intro", "totals", "persona", "card", "utility"]);
/**
 * Never counted toward the floor. Percentile: its presence depends on the sample, not on the wallet's story. Utility
 * (wave 3): the closing "what you can do with your year" screen tells no fact of its own, so adding it moves no other screen.
 */
const NOT_COUNTED: ReadonlySet<SlideKey> = new Set<SlideKey>(["percentile", "utility"]);

/** Phase 5: the keys exist but always skip until their builders land (remove from here then). */
const PHASE_5: ReadonlySet<SlideKey> = new Set<SlideKey>(["narr", "when"]);

function isPresent(key: SlideKey, available: ReadonlySet<SlideKey>): boolean {
  if (PHASE_5.has(key)) return false;
  return ALWAYS.has(key) || available.has(key);
}

function inDeckOrder(keys: readonly SlideKey[]): SlideKey[] {
  return DECK_ORDER.filter((k) => keys.includes(k));
}

function countedLength(keys: readonly SlideKey[]): number {
  return keys.filter((k) => !NOT_COUNTED.has(k)).length;
}

/** The screens that count toward DECK_FLOOR (percentile does not). A screen is only ever dropped while this stays at the floor. */
export function countedScreens(keys: readonly SlideKey[]): number {
  return countedLength(keys);
}

/**
 * Screens that state no fact of the report: the closing utility screen (links to the receipt, the books, the duel and the
 * AI page). The receipt is one section per fact screen, so these are left out of it and out of its honesty trace.
 */
export const NO_FACT_SCREENS: ReadonlySet<SlideKey> = new Set<SlideKey>(["utility"]);

export interface DeckPlan {
  readonly shape: DeckShape;
  readonly keys: readonly SlideKey[];
}

/** The deck for a wallet: shape list, absent slots dropped, reserve screens added up to the floor. A shorter deck is never padded. */
export function planDeck(facts: DeckFacts): DeckPlan {
  const shape = pickShape(facts);
  // No swaps (R3: a staker, dormant wallets): the opener, what we read, and the screens that need no trade (what the
  // wallet holds now, its NFTs, SOL's year) when their data exists, then the card's honest "no card this time".
  if (facts.tradeCount === 0) return { shape, keys: inDeckOrder(["intro", "totals", ...NO_SWAP_SCREENS.filter((k) => facts.available.has(k)), "card", "utility"]) };
  const keys: SlideKey[] = BASE[shape].filter((k) => isPresent(k, facts.available));
  for (const reserve of RESERVE_ORDER) {
    if (countedLength(keys) >= DECK_FLOOR) break;
    if (keys.includes(reserve)) continue;
    if (!isPresent(reserve, facts.available)) continue;
    // D-058: TICKER or the receipt already says the fees dollars and the failed count, so FEES is no reserve next to them.
    const isFeesRepeat = keys.includes("ticker") || facts.receiptShowsFees === true;
    if (reserve === "fees" && isFeesRepeat) continue;
    keys.push(reserve);
  }
  return { shape, keys: inDeckOrder(keys) };
}

export interface AvailabilityInput {
  readonly tradeCount: number;
  readonly hasBestOrWorst: boolean;
  readonly deadCount: number | null;
  readonly hasPercentile: boolean;
  readonly hasCounterfactual: boolean;
}

function tickerFactCount(extras: ReportExtras): number {
  const sources = [
    extras.pumpShare,
    extras.moves?.biggestBuy,
    extras.moves?.biggestSale,
    extras.sellStats,
    extras.airdrops,
    extras.peerBest,
    extras.holds?.fastest,
    extras.tokenFacts !== undefined && extras.tokenFacts.length > 0 ? true : undefined,
  ];
  return sources.filter((s) => s !== undefined).length;
}

/** Which screens have data, from the extras and a few report numbers. Phase 5 screens (narr, when) always skip. */
export function availableFrom(extras: ReportExtras | undefined, input: AvailabilityInput): ReadonlySet<SlideKey> {
  const out = new Set<SlideKey>();
  if (input.tradeCount >= QUIZ_MIN_TRADES) out.add("quiz");
  if (input.hasBestOrWorst) out.add("trades");
  if (input.deadCount !== null && input.deadCount > 0) out.add("graveyard");
  if (input.deadCount === 0) out.add("survivors");
  if (input.hasCounterfactual) out.add("what-if");
  if (input.hasPercentile) out.add("percentile");
  if (extras === undefined) return out;
  if (extras.firstSwap !== undefined) out.add("day1");
  if (extras.busiest !== undefined) out.add("busiest");
  if (extras.rhythm !== undefined && extras.rhythm.activeDays.length >= RHYTHM_MIN_ACTIVE_DAYS) out.add("rhythm");
  if (extras.topTokens !== undefined && extras.topTokens.length >= TOP5_MIN_TOKENS) out.add("top5");
  if (extras.holdings !== undefined && extras.holdings.top.length > 0) out.add("held");
  if (extras.nfts !== undefined && extras.nfts.count >= NFTS_MIN_HELD) out.add("nfts");
  if (tickerFactCount(extras) >= TICKER_MIN_FACTS) out.add("ticker");
  if (extras.fees !== undefined) out.add("fees");
  if (extras.solYear !== undefined) {
    out.add("solyear");
    // SolYear shows the high and low; this screen is only the worst day, so it needs a day SOL fell.
    if (extras.solYear.worstDay.pct < 0 && extras.solYear.high.usd !== extras.solYear.low.usd) out.add("solmoments");
  }
  if (extras.holds?.longest !== undefined) out.add("longhold");
  const diedFast = extras.graveyardDetails.some((d) => Math.round(d.livedDays) === 0);
  if (diedFast) out.add("doa");
  return out;
}
