/**
 * Shared helpers for the Wave C beat builders (docs/plans/wave-c.md 4.2, copy from docs/design/story-arc.md section 3).
 * Pure. Every builder returns its beat, or null when it must be skipped; nothing is padded or zeroed.
 */
import { formatCount, formatDate, formatDateShort, formatMoney } from "@/lib/content/format";
import { makeLabeler } from "@/lib/content/token-label";
import type { ReportExtras, TokenRef } from "@/lib/report/extras-schema";

/** The report year. The view model keeps its own copy (not exported); both are the product's one year. */
export const BEAT_YEAR = 2026;
/** Longest token name a hero may carry (same cap as a token chip). Re-check against U1's type scale (/dev/type). */
export const HERO_MAX_CHARS = 12;
/** Under this many swaps a day did not "stand out" (same line as the view model). */
export const BUSIEST_MIN_SWAPS = 3;
/** The graveyard judges at most this many tokens (lib/report/graveyard/constants.ts GRAVEYARD_TOKEN_CAP). */
export const GRAVEYARD_CAP = 25;

const NUMBER_WORDS = ["zero", "one", "two", "three", "four", "five"] as const;

export function numberWord(n: number): string {
  return NUMBER_WORDS[n] ?? String(n);
}

export function plural(n: number, one: string, many: string): string {
  return n === 1 ? `1 ${one}` : `${formatCount(n)} ${many}`;
}

/** "November 1". The year is added only when it differs from the report year. */
export function longDay(iso: string): string {
  return formatDate(iso, BEAT_YEAR);
}

/** "Nov 1". */
export function shortDay(iso: string): string {
  return formatDateShort(iso, BEAT_YEAR);
}

/** Whole UTC days from `from` to `to`. */
export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);
}

/** R2-14: hours are UTC only (D-049), never the wallet's local time, and said as people say them: "5 am UTC", "3 pm UTC", "midnight UTC", "noon UTC". */
export function friendlyUtcHour(hour: number): string {
  if (hour === 0) return "midnight UTC";
  if (hour === 12) return "noon UTC";
  if (hour < 12) return `${hour} am UTC`;
  return `${hour - 12} pm UTC`;
}

/** Named window when the history cap cut the data, else null. */
/**
 * False when both sides of "against just holding SOL" round to $0.00: nothing was swapped for a price (review 5: a
 * Jupiter Perps wallet read "Your result +$0.00, if you had kept the SOL +$0.00, difference $0.00"). Then the comparison
 * says nothing and is left out.
 */
export function hasSolStakes(story: { readonly yourResultUsd: number; readonly holdSolResultUsd: number }): boolean {
  return Math.abs(story.yourResultUsd) >= 0.005 || Math.abs(story.holdSolResultUsd) >= 0.005;
}

/**
 * True for a report cut at the transaction cap that kept the newest transactions: it starts after January 1
 * (`windowStart`) and ends on its report day (`truncatedAt`). A report cut oldest first starts January 1.
 */
export function isRecentCut(extras: ReportExtras): boolean {
  const start = extras.coverage.windowStart;
  const isCut = extras.coverage.truncatedAt !== undefined;
  return isCut && start !== undefined && start > `${start.slice(0, 4)}-01-01`;
}

/** First day a cut report covers, long form: "January 1", or the day a newest-first cut starts ("October 2"). */
export function cutStartLong(extras: ReportExtras | undefined): string {
  if (extras === undefined || !isRecentCut(extras)) return "January 1";
  return longDay(extras.coverage.windowStart as string);
}

export function windowNote(extras: ReportExtras): string | null {
  const end = extras.coverage.truncatedAt;
  if (end === undefined) return null;
  return `${cutStartLong(extras)} to ${longDay(end)}`;
}

/** FNV-1a, 32 bit. Stable across runs and machines. */
export function hash32(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

/**
 * Display names for a list of tokens, judged against that list only (R4-07/08, lib/content/token-label.ts): two mints
 * with one ticker (28K7 holds two TARD) and a copycat of a well-known ticker get the first four characters of the mint
 * added. Each result is at most `max` characters (HERO_MAX_CHARS by default) and keeps its suffix whole.
 */
export function labelTokens(tokens: readonly TokenRef[], max: number = HERO_MAX_CHARS): string[] {
  // D-061: masked at the display boundary only; the grouping runs on the real symbol.
  const label = makeLabeler(tokens);
  return tokens.map((t) => label(t, max));
}

/** Every token the extras name, one entry per mint (or per symbol when a mint is missing). Also the quiz's decoy pool. */
export function tokenPool(extras: ReportExtras): TokenRef[] {
  return uniqueTokens([
    extras.totals.topToken,
    extras.firstSwap?.token,
    extras.lastSwap?.token,
    extras.win?.token,
    extras.loss?.token,
    extras.holds?.longest.token,
    extras.moves?.biggestBuy?.token,
    extras.moves?.biggestSale?.token,
    ...(extras.topTokens ?? []).map((t) => t.token),
    ...(extras.holdings?.top ?? []).map((t) => t.token),
  ]);
}

function uniqueTokens(all: readonly (TokenRef | undefined)[]): TokenRef[] {
  const seen = new Set<string>();
  const out: TokenRef[] = [];
  for (const t of all) {
    if (t === undefined) continue;
    const key = t.mint ?? `symbol:${t.symbol}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(t);
  }
  return out;
}

/**
 * R4-07: every token any screen or the card can name, so the "two mints, one ticker" decision is made over the whole
 * report. `more` adds tokens kept outside the extras (the graveyard section's dead tokens).
 */
export function labelPool(extras: ReportExtras | undefined, more: readonly TokenRef[] = []): TokenRef[] {
  if (extras === undefined) return uniqueTokens(more);
  return uniqueTokens([
    ...tokenPool(extras),
    ...extras.counterfactuals.map((c) => c.token),
    extras.busiest?.dayTopToken,
    extras.holds?.fastest?.token,
    extras.airdrops?.best?.token,
    extras.peerBest?.token,
    ...more,
  ]);
}

/** The label of one token, disambiguated against every token the report names (`more`: tokens outside the extras). */
export function labelIn(extras: ReportExtras, token: TokenRef, max: number = HERO_MAX_CHARS, more: readonly TokenRef[] = []): string {
  return makeLabeler(labelPool(extras, more))(token, max);
}

/** "+$157" or "-$111"; under a dollar either way is "about flat" (a sign on noise would be an invented direction). */
export function signedMoney(value: number): string {
  if (Math.abs(value) < 1) return "about flat";
  const sign = value > 0 ? "+" : "-";
  return `${sign}${formatMoney(Math.abs(value))}`;
}

/** "A", "A and B", "A, B and 3 more". Names are already display labels. */
export function nameList(names: readonly string[]): string {
  if (names.length <= 1) return names.join("");
  if (names.length === 2) return `${names[0]} and ${names[1]}`;
  return `${names[0]}, ${names[1]} and ${names.length - 2} more`;
}

/** The window note for extras that may be absent. */
export function windowOf(extras: ReportExtras | undefined): string | null {
  if (extras === undefined) return null;
  return windowNote(extras);
}
