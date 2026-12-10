/**
 * The card's archetype (D-049, docs/design/wrapped-direction.md section 9). Pure: a function of fields the report holds.
 * The first matching rule wins. `why` is the one line Method shows, built from the numbers that triggered the rule.
 * "Night Owl" does not exist on purpose: the busiest hour is UTC only.
 */
import { formatCount, formatMultiple } from "@/lib/content/format";
import { displayLabel } from "@/lib/content/token-label";

export type ArchetypeId = "got-away" | "sniper" | "escape-artist" | "gravedigger" | "grinder" | "token-tourist" | "quiet-one";

export interface Archetype {
  readonly id: ArchetypeId;
  readonly title: string;
  readonly why: string;
}

export interface ArchetypeCounterfactual {
  readonly kind: "missed" | "dodged";
  /** Unpriced rows prove nothing about timing and never trigger a rule. */
  readonly priced: boolean;
  readonly token: { readonly symbol: string; readonly mint?: string };
  readonly multiple?: number;
  readonly missedUsd?: number;
  readonly daysBetween?: number;
  readonly dropPct?: number;
  readonly savedUsd?: number;
}

/**
 * Token names in this input (`token.symbol`, `onlyToken.symbol`, `deadNames`) may be raw tickers or the report-wide
 * labels of lib/content/token-label.ts ("MUMU 5Laf", R4-07); both are shown through `displayLabel`.
 */
export interface ArchetypeInput {
  readonly tradeCount: number;
  /** `extras.totals.activeDays`; null when the report carries no extras. */
  readonly activeDays: number | null;
  /** `extras.totals.tokenCount`; null when the report carries no extras. */
  readonly tokenCount: number | null;
  /** Dead tokens in the graveyard section; null when there is no graveyard section. */
  readonly deadCount: number | null;
  /** The graveyard's own denominator: tokens checked (the most traded, capped). Null when unknown. */
  readonly checkedCount: number | null;
  readonly win: { readonly token: { readonly symbol: string }; readonly realized: boolean; readonly holdDays: number; readonly multiple: number } | null;
  readonly counterfactuals: readonly ArchetypeCounterfactual[];
  /**
   * Mints the wallet still holds today (`extras.holdings.top`, worth a dollar or more). A sale of a token you still
   * hold escaped nothing, so it never makes an Escape Artist. Absent: no balance snapshot.
   */
  readonly heldMints?: readonly string[];
  /**
   * The one token of a one-token year (the receipt's "Only token" row), so The Quiet One can name it. Absent when the
   * year had more than one token or the receipt shows none.
   */
  readonly onlyToken?: { readonly symbol: string };
  /**
   * The dead tokens the graveyard screen names, in its order (R2-07: the persona reason names them instead of repeating
   * the graveyard's "N of M" count). Absent or empty: the reason falls back to the count.
   */
  readonly deadNames?: readonly string[];
}

/** A holding under this many dollars is dust: it does not count as still holding the token. */
export const HELD_MIN_USD = 1;

export const GOT_AWAY_MIN_MULTIPLE = 10;
export const SNIPER_MAX_HOLD_DAYS = 1;
export const SNIPER_MIN_MULTIPLE = 2;
export const ESCAPE_MIN_DROP_PCT = 50;
export const GRAVEDIGGER_MIN_DEAD = 3;
export const GRAVEDIGGER_MIN_SHARE = 0.4;
export const GRINDER_MIN_TRADES_PER_DAY = 20;
export const TOURIST_MIN_TOKENS = 10;
/** The gravedigger reason names this many of the graveyard's stones (R2-07). */
export const GRAVEDIGGER_NAMED = 3;
export const TOURIST_MIN_TOKEN_SHARE = 0.3;

export const ARCHETYPE_TITLES: Readonly<Record<ArchetypeId, string>> = {
  "got-away": "The One That Got Away",
  sniper: "The Sniper",
  "escape-artist": "The Escape Artist",
  gravedigger: "The Gravedigger",
  grinder: "The Grinder",
  "token-tourist": "The Token Tourist",
  "quiet-one": "The Quiet One",
};

function make(id: ArchetypeId, why: string): Archetype {
  return { id, title: ARCHETYPE_TITLES[id], why };
}

function gotAway(input: ArchetypeInput): Archetype | null {
  const hits = input.counterfactuals
    .filter((c) => c.kind === "missed" && c.priced && c.multiple !== undefined && c.multiple >= GOT_AWAY_MIN_MULTIPLE)
    // The sale the What if hero leads with: the biggest miss in dollars.
    .sort((a, b) => (b.missedUsd ?? 0) - (a.missedUsd ?? 0));
  const best = hits[0];
  if (best === undefined || best.multiple === undefined) return null;
  // R2-07: What if, a screen earlier, already said when it was sold and how far it went. The reason calls back to that
  // sale with the cover's own words (HERO_TAGS.introLead) and restates no number.
  return make("got-away", `Why: ${displayLabel(best.token.symbol)}, the one you let go too early.`);
}

function isGrinderPace(input: ArchetypeInput): boolean {
  const { activeDays, tradeCount } = input;
  if (activeDays === null || activeDays <= 0) return false;
  return tradeCount / activeDays >= GRINDER_MIN_TRADES_PER_DAY;
}

function sniper(input: ArchetypeInput): Archetype | null {
  const win = input.win;
  if (win === null || !win.realized) return null;
  // At grinder pace one quick win among hundreds of trades is not a pattern: such a wallet falls through to the next
  // rule instead (R2: every high-frequency wallet came out "The Sniper").
  if (isGrinderPace(input)) return null;
  const isQuick = win.holdDays <= SNIPER_MAX_HOLD_DAYS;
  const isBig = win.multiple >= SNIPER_MIN_MULTIPLE;
  if (!isQuick || !isBig) return null;
  const held = win.holdDays < 1 ? "the same day you bought it" : "a day after you bought it";
  return make("sniper", `Why: you made ${formatMultiple(win.multiple)} on ${displayLabel(win.token.symbol)} and sold it ${held}.`);
}

function escapeArtist(input: ArchetypeInput): Archetype | null {
  const held = new Set(input.heldMints ?? []);
  const isStillHeld = (c: ArchetypeCounterfactual): boolean => c.token.mint !== undefined && held.has(c.token.mint);
  const hits = input.counterfactuals
    .filter((c) => c.kind === "dodged" && c.priced && c.dropPct !== undefined && c.dropPct >= ESCAPE_MIN_DROP_PCT && !isStillHeld(c))
    .sort((a, b) => (b.savedUsd ?? 0) - (a.savedUsd ?? 0));
  const best = hits[0];
  if (best === undefined || best.dropPct === undefined) return null;
  // R2-07: What if already says "You sold X before it fell N%"; the reason calls back to the sale without restating it.
  return make("escape-artist", `Why: ${displayLabel(best.token.symbol)}, the sale that came just in time.`);
}

function gravedigger(input: ArchetypeInput): Archetype | null {
  const { deadCount, checkedCount } = input;
  if (deadCount === null || checkedCount === null || checkedCount <= 0) return null;
  const isMany = deadCount >= GRAVEDIGGER_MIN_DEAD;
  const isShare = deadCount / checkedCount >= GRAVEDIGGER_MIN_SHARE;
  if (!isMany || !isShare) return null;
  // R2-07: the graveyard's hero is already "N of M stopped trading"; the reason names the stones it showed instead.
  const names = (input.deadNames ?? []).slice(0, GRAVEDIGGER_NAMED).map((n) => displayLabel(n));
  const others = deadCount - names.length;
  if (names.length === GRAVEDIGGER_NAMED && others > 0) return make("gravedigger", `Why: ${names.join(", ")} and ${formatCount(others)} more of your tokens stopped trading.`);
  if (names.length === GRAVEDIGGER_NAMED && others === 0) return make("gravedigger", `Why: ${names.slice(0, -1).join(", ")} and ${names[names.length - 1]} all stopped trading.`);
  return make("gravedigger", `Why: ${formatCount(deadCount)} of the ${formatCount(checkedCount)} tokens we checked have stopped trading.`);
}

function grinder(input: ArchetypeInput): Archetype | null {
  const { activeDays, tradeCount } = input;
  if (activeDays === null || activeDays <= 0) return null;
  const perDay = tradeCount / activeDays;
  if (perDay < GRINDER_MIN_TRADES_PER_DAY) return null;
  // R2-01: trades / days is an average, not a minimum (4DaB: 791 over 21 days, a busiest day of 115, quieter days far
  // under 37). "About N a day on average" is what the division literally says.
  return make("grinder", `Why: ${formatCount(tradeCount)} trades over ${formatCount(activeDays)} days of trading, about ${formatCount(Math.round(perDay))} a day on average.`);
}

function tourist(input: ArchetypeInput): Archetype | null {
  const { tokenCount, tradeCount } = input;
  if (tokenCount === null || tradeCount <= 0) return null;
  const isWide = tokenCount >= TOURIST_MIN_TOKENS;
  const isSpread = tokenCount / tradeCount >= TOURIST_MIN_TOKEN_SHARE;
  if (!isWide || !isSpread) return null;
  return make("token-tourist", `Why: ${formatCount(tokenCount)} different tokens in ${formatCount(tradeCount)} trades.`);
}

/** The mints of `extras.holdings.top` worth at least HELD_MIN_USD: the one place both callers read "still held". */
export function heldMintsOf(extras: { readonly holdings?: { readonly top: readonly { readonly token: { readonly mint?: string }; readonly valueUsd: number }[] } } | undefined): string[] {
  const top = extras?.holdings?.top ?? [];
  return top.flatMap((t) => (t.token.mint !== undefined && t.valueUsd >= HELD_MIN_USD ? [t.token.mint] : []));
}

/**
 * The Quiet One still points at a fact the receipt shows: the only token of a one-token year, else the trades and the
 * days. Only with neither does it fall back to the plain line.
 */
function quietOne(input: ArchetypeInput): Archetype {
  const { tradeCount, activeDays, tokenCount, onlyToken } = input;
  const isOneToken = tokenCount === 1 && onlyToken !== undefined && tradeCount > 0;
  if (isOneToken && tradeCount === 1) return make("quiet-one", `Why: your one trade was ${displayLabel(onlyToken.symbol)}.`);
  if (isOneToken) return make("quiet-one", `Why: all ${formatCount(tradeCount)} of your trades were ${displayLabel(onlyToken.symbol)}.`);
  const hasDays = activeDays !== null && activeDays > 0 && tradeCount > 0;
  if (hasDays) {
    const trades = `${formatCount(tradeCount)} ${tradeCount === 1 ? "trade" : "trades"}`;
    const days = `${formatCount(activeDays)} ${activeDays === 1 ? "day" : "days"}`;
    return make("quiet-one", `Why: ${trades} on ${days}, and none of the louder patterns fit.`);
  }
  return make("quiet-one", "Why: no other pattern fit this year, so you get the quiet one.");
}

/** The first matching rule in D-049's order, else The Quiet One. */
export function pickArchetype(input: ArchetypeInput): Archetype {
  const rules = [gotAway, sniper, escapeArtist, gravedigger, grinder, tourist];
  for (const rule of rules) {
    const match = rule(input);
    if (match !== null) return match;
  }
  return quietOne(input);
}
