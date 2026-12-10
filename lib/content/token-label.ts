/**
 * R4-07/08: the one labelling rule for a token name on every screen, the card, the share payload and the OG image.
 *
 * A token is shown as its ticker (D-067 uppercase, D-061 slur mask), plus a space and the first four characters of its
 * mint when the ticker alone could mislead:
 * - two or more mints in the report carry the same ticker (two MUMU), or
 * - the ticker is a well-known one and the mint is not that token's real mint (a copycat WIF, lib/content/canonical-mints.ts).
 *
 * The decision is made once over the whole report's tokens, so one mint has one label everywhere. Length caps differ by
 * layout; a capped label keeps its suffix and shortens the ticker part, so the suffix always survives.
 */
import { truncateDisplay } from "@/lib/content/format";
import { isCopycat } from "@/lib/content/canonical-mints";
import { displayTicker } from "@/lib/content/ticker-guard";

export interface LabelToken {
  readonly symbol: string;
  readonly mint?: string;
}

/** The suffix is a space and four mint characters. */
export const MINT_SUFFIX_CHARS = 4;
const SUFFIX_WIDTH = MINT_SUFFIX_CHARS + 1;
/** A label's trailing mint suffix: four base58 characters after a space (same pattern as components/kit/TokenLabel). */
const MINT_SUFFIX = /^(.+) ([1-9A-HJ-NP-Za-km-z]{4})$/;

/** The ticker key two tokens are compared on: what a reader sees, before the mask. */
function tickerKey(symbol: string): string {
  return symbol.trim().toUpperCase();
}

/** The ticker part and the mint suffix of a label, or no suffix when the label has none. */
export function splitLabel(label: string): { readonly ticker: string; readonly suffix: string | null } {
  const match = MINT_SUFFIX.exec(label);
  if (match === null || match[1] === undefined || match[2] === undefined) return { ticker: label, suffix: null };
  return { ticker: match[1], suffix: match[2] };
}

/**
 * A label within `max` characters. A suffixed label shortens its ticker part and keeps the suffix whole; a label that
 * already fits is returned as is.
 */
export function fitLabel(label: string, max: number): string {
  if (label.length <= max) return label;
  const { ticker, suffix } = splitLabel(label);
  if (suffix === null || max <= SUFFIX_WIDTH + 1) return truncateDisplay(label, max);
  return `${truncateDisplay(ticker, max - SUFFIX_WIDTH)} ${suffix}`;
}

/**
 * The display form of a text that is either a raw ticker or a label this module made: the ticker part goes through
 * `displayTicker` (uppercase, slur mask) and a mint suffix keeps its source casing ("EB8y" is not "EB8Y").
 */
export function displayLabel(text: string): string {
  const trimmed = text.trim();
  const { ticker, suffix } = splitLabel(trimmed);
  if (suffix === null) return displayTicker(trimmed);
  return `${displayTicker(ticker)} ${suffix}`;
}

/** True when the token must carry its mint suffix, judged against every token in `pool`. */
export function needsMintSuffix(token: LabelToken, pool: readonly LabelToken[]): boolean {
  const mint = token.mint;
  if (mint === undefined || mint === "") return false;
  if (isCopycat(token.symbol, mint)) return true;
  const key = tickerKey(token.symbol);
  return pool.some((other) => other.mint !== undefined && other.mint !== "" && other.mint !== mint && tickerKey(other.symbol) === key);
}

/** The full (uncapped) label of one token against `pool`. */
export function tokenLabel(token: LabelToken, pool: readonly LabelToken[]): string {
  const shown = displayTicker(token.symbol);
  if (!needsMintSuffix(token, pool) || token.mint === undefined) return shown;
  return `${shown} ${token.mint.slice(0, MINT_SUFFIX_CHARS)}`;
}

/**
 * The label as stored data (the share payload): the source ticker, unmasked and in its own case, plus the mint suffix
 * when one is needed. D-061 masks at the display boundary, so a stored label still carries the real ticker; the
 * card shows it through `displayLabel`, which gives the same text as `tokenLabel`.
 */
export function sourceLabel(token: LabelToken, pool: readonly LabelToken[]): string {
  const ticker = token.symbol.trim();
  if (!needsMintSuffix(token, pool) || token.mint === undefined) return ticker;
  return `${ticker} ${token.mint.slice(0, MINT_SUFFIX_CHARS)}`;
}

/** The label of one token against `pool`, within `max` characters when a cap is given. */
export type TokenLabeler = (token: LabelToken, max?: number) => string;

/** A labeller bound to one report's token pool. Tokens outside the pool are judged against it too. */
export function makeLabeler(pool: readonly LabelToken[]): TokenLabeler {
  return (token, max) => {
    const full = tokenLabel(token, pool);
    return max === undefined ? full : fitLabel(full, max);
  };
}
