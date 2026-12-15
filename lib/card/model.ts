import type { SharePayload, ShareMoments } from "@/lib/api/share-card";
import { ATTRIBUTION_TEXT } from "@/lib/content/attribution";
import { formatSolGap, formatSolMoney, isSolTie, roundSolFigures } from "@/lib/content/sol-figures";
import { formatDate, formatDateShort, formatDropPct, formatMoney, formatMultiple, truncateDisplay } from "@/lib/content/format";
import { displayLabel, fitLabel } from "@/lib/content/token-label";
import type { ArchetypeId } from "@/lib/slides/archetype";
import { MISSED_HERO_LABEL, missedHeroLine } from "./copy";
import { BRAND_NAME } from "@/lib/content/brand";

export type LineTone = "gain" | "loss" | "neutral";

/** Which moment the card leads with, in picker order (see pickLead). */
export type CardMoment = "missed" | "dodged" | "win" | "graveyard" | "held" | "sol" | "percentile" | "swaps" | "empty" | "generic";

export interface CardLine {
  readonly text: string;
  readonly tone: LineTone;
}

/** Everything the 1200x630 card shows. Pure data: no JSX, no fonts, no clock. */
export interface CardModel {
  readonly kind: "report" | "generic";
  readonly moment: CardMoment;
  readonly year: string;
  /** What the card says it covers: "January 1 to November 13" for a truncated report, else the year label. */
  readonly period: string;
  /** Shortened address, never longer than 9 characters; empty on the generic card. */
  readonly handle: string;
  readonly headline: string;
  readonly label: string;
  readonly lines: readonly CardLine[];
  readonly tokensLabel: string | null;
  readonly tokens: readonly string[];
  /** How many dead tokens the wallet has, named or not: the "+N" on the tokens line is this minus the names shown. */
  readonly tokensCount: number;
  readonly bestMoment: string | null;
  /** The archetype title the poster leads with; null on the generic card and on shares stored before archetypes. */
  readonly archetype: string | null;
  /**
   * The poster's rows (wrapped-direction.md section 8): trades, the dead tokens or the top token, the lead line. A row
   * with nothing real behind it is dropped, never zeroed, so a thin wallet gets fewer rows and the same poster.
   */
  readonly rows: readonly string[];
  /**
   * R1-01: which of `rows` is the card's one big line, the row that carries the lead moment (the same pick as the
   * headline). -1 when there is none (the generic card). Never a new sentence: always an index into `rows`.
   */
  readonly heroIndex: number;
  /**
   * R2-04: the hero row as it is set big: a short figure ("$9,672", "$339", "40") and the words under it. For a missed
   * sale with a dollar figure (wave 2, supersedes D-072 for `missed`) the figure is the left-behind amount the row already
   * names, the label is "left behind" and `line` carries the sale and its multiple ("Sold MIHAO 5 days before it went
   * 12x."). For every other row it is the row after its leading figure. `figure` is null when the row has no figure (it
   * is set whole). Null when there is no hero row.
   */
  readonly hero: HeroParts | null;
  /** The archetype the persona screen showed, for the persona still; null wherever `archetype` is null. */
  readonly archetypeId: ArchetypeId | null;
  readonly attribution: string;
  readonly alt: string;
  /** The full wallet address the card was made from; empty on the generic card. The receipt routes need it whole. */
  readonly address: string;
  /**
   * W1.7: the card's closing line on screen, the bridge to the receipt block under it. Null on the generic card, which
   * has no report and so no receipt. Not drawn on the share images: "next door" only means something in the deck.
   */
  readonly closing: string | null;
}

/** W1.7, exact copy. */
export const CARD_CLOSING_LINE = "That's the story. Your receipt is next door.";

const PERIOD_YEAR = 2026;
const YEAR_END_MS = Date.parse("2026-12-31T23:59:59Z");
const MAX_LINES = 3;
/** The poster row is wider than the card face's chip line. */
const POSTER_TOKENS_MAX_CHARS = 56;
const MAX_TOKENS = 3;
const TOKEN_MAX_CHARS = 10;
const BEST_MOMENT_MAX_CHARS = 100;
const MIN_SWAPS_FOR_RANK = 5;
const ELLIPSIS = "…";

const METRIC_LABELS: Readonly<Record<string, string>> = {
  volume: "by trading volume",
  profit: "by realized profit",
  tokens: "by tokens traded",
};

function isCount(value: number | undefined): value is number {
  return value !== undefined && Number.isFinite(value) && value >= 0;
}

function plural(n: number, one: string, many: string): string {
  return n === 1 ? one : many;
}

/** `1,284`; `12.4K` from 10,000; `2.5M`, `2.5B` above. Never more than 3 significant digits past 10K. */
export function compactCount(value: number): string {
  const v = Math.round(value);
  if (v < 10_000) return v.toLocaleString("en-US");
  const units: readonly (readonly [number, string])[] = [
    [1e9, "B"],
    [1e6, "M"],
    [1e3, "K"],
  ];
  for (const [size, suffix] of units) {
    if (v >= size) {
      const scaled = v / size;
      const text = scaled < 100 ? (Math.round(scaled * 10) / 10).toFixed(1).replace(/\.0$/, "") : String(Math.round(scaled));
      return `${text}${suffix}`;
    }
  }
  return String(v);
}

/** `$842`, `$1.4K`, `$3.4M`, `$4200B`: formatMoney tops out at M, so billions are handled here. */
export function compactMoney(value: number): string {
  const v = Math.abs(value);
  if (v >= 999_500_000) return `$${Math.round(v / 1e9).toLocaleString("en-US").replace(/,/g, "")}B`;
  return formatMoney(v);
}

export function shortHandle(address: string): string {
  const clean = address.replace(/[^A-Za-z0-9]/g, "");
  if (clean.length <= 9) return clean;
  return `${clean.slice(0, 4)}${ELLIPSIS}${clean.slice(-4)}`;
}

function yearLabel(generatedAt: string): string {
  const generated = Date.parse(generatedAt);
  const isYearOver = !Number.isNaN(generated) && generated > YEAR_END_MS;
  return isYearOver ? `${PERIOD_YEAR}` : `${PERIOD_YEAR} so far`;
}

/** Short month names, so the card's footer ("5FZf…ftiJ · JAN 1 TO NOV 13") stays on one line at 375 (R1: an orphan "13"). */
function periodLabel(payload: SharePayload): string {
  const isCut = payload.truncatedAt !== undefined && !Number.isNaN(Date.parse(payload.truncatedAt));
  if (isCut && payload.truncatedAt !== undefined) return `Jan 1 to ${formatDateShort(payload.truncatedAt, PERIOD_YEAR)}`;
  return yearLabel(payload.generatedAt);
}

/**
 * A token name on the card: a raw ticker (shares stored before R4-07) or the report-wide label ("MUMU 5Laf"), shown
 * uppercase with the mint suffix in its own case, within TOKEN_MAX_CHARS and with the suffix kept whole.
 */
function cardName(name: string): string {
  return fitLabel(displayLabel(name), TOKEN_MAX_CHARS);
}

function tokenSymbols(symbols: readonly string[]): string[] {
  return symbols
    .map((s) => cardName(s))
    .filter((s) => s.length > 0)
    .filter((s, i, all) => all.indexOf(s) === i)
    .slice(0, MAX_TOKENS);
}

function bestMomentText(text: string | null | undefined): string | null {
  if (typeof text !== "string") return null;
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean === "") return null;
  return truncateDisplay(clean, BEST_MOMENT_MAX_CHARS);
}

/**
 * One dollar line, same noun and same label as the card slide ("trades", "result, sold plus still held"). Payloads
 * stored before `resultUsd` existed only know the sold-only profit and keep saying "realized".
 */
function pnlLine(usd: number, isRealizedOnly: boolean): CardLine {
  const suffix = isRealizedOnly ? "realized" : "result, sold plus still held";
  if (Math.abs(usd) < 0.005) return { text: isRealizedOnly ? "break-even realized" : "break-even result, sold plus still held", tone: "neutral" };
  const gained = usd > 0;
  return { text: `${gained ? "+" : "-"}${compactMoney(usd)} ${suffix}`, tone: gained ? "gain" : "loss" };
}

/**
 * A dollar figure of a moment, at the precision the slide uses for the same sale: slide 5 prints it in the SOL rows'
 * precision (cents, compact or whole dollars) so the rows add up, and the image must show the same string.
 */
function momentMoney(value: number, sol: ShareMoments["sol"]): string {
  if (sol === undefined || !Number.isFinite(sol.yourResultUsd) || !Number.isFinite(sol.holdSolResultUsd)) return compactMoney(value);
  const display = roundSolFigures(sol.yourResultUsd, sol.holdSolResultUsd).display;
  if (display === "compact") return compactMoney(value);
  return formatSolMoney(value, display);
}

function dateOrNull(iso: string): string | null {
  if (Number.isNaN(Date.parse(iso))) return null;
  return formatDate(iso, PERIOD_YEAR);
}

function altText(handle: string, headline: string, label: string): string {
  const who = handle === "" ? `${BRAND_NAME} card` : `${BRAND_NAME} card for ${handle}`;
  return `${who}: ${headline} ${label}. ${ATTRIBUTION_TEXT}.`.replace(/\s+/g, " ");
}

/** What a preview shows when the share id is unknown or the payload is unusable. HTTP 200 still. */
export function genericCardModel(): CardModel {
  const headline = "A Solana year in review";
  const label = "Paste any wallet and see what the long tail did to it.";
  return {
    kind: "generic",
    moment: "generic",
    year: `${PERIOD_YEAR}`,
    period: `${PERIOD_YEAR}`,
    handle: "",
    headline,
    label,
    lines: [],
    tokensLabel: null,
    tokens: [],
    tokensCount: 0,
    bestMoment: null,
    archetype: null,
    rows: [],
    heroIndex: -1,
    hero: null,
    archetypeId: null,
    attribution: ATTRIBUTION_TEXT,
    alt: altText("", headline, label),
    address: "",
    closing: null,
  };
}

/** The dead-token line fits one line of the card face at 375 wide (uppercase, tracked); over this, names are dropped. */
const TOKENS_LINE_MAX_CHARS = 36;
/** The same line on a phone under 720 tall, where the face is about 70 px narrower (measured 2026-12-03 at 375x667). */
export const TOKENS_LINE_SHORT_MAX_CHARS = 28;

/**
 * The dead-token line shared by the card face and the share image. Names fewer than the count end with "+N" (the
 * number not named), so a short list never reads as complete. Names are dropped from the end until the line fits.
 */
export function cardTokensText(model: Pick<CardModel, "tokensLabel" | "tokens" | "tokensCount">, maxChars: number = TOKENS_LINE_MAX_CHARS): string | null {
  if (model.tokens.length === 0 && model.tokensLabel === null) return null;
  if (model.tokensLabel === null) return model.tokens.join(", ");
  if (model.tokens.length === 0) return model.tokensLabel;
  let shown = model.tokens.length;
  let text = "";
  while (shown > 0) {
    const unnamed = Math.max(0, model.tokensCount - shown);
    const suffix = unnamed > 0 ? ` +${unnamed}` : "";
    text = `${model.tokensLabel}: ${model.tokens.slice(0, shown).join(", ")}${suffix}`;
    if (text.length <= maxChars || shown === 1) break;
    shown -= 1;
  }
  return text;
}

function isUsablePayload(p: SharePayload): boolean {
  return (
    typeof p === "object" &&
    p !== null &&
    typeof p.address === "string" &&
    p.address.length > 0 &&
    typeof p.graveyard === "object" &&
    p.graveyard !== null &&
    Array.isArray(p.graveyard.symbols)
  );
}

export interface CardModelOptions {
  /** Overrides `payload.percentileMethod` (D-014). */
  readonly percentileMethod?: string;
  /** Swap dollar figures for ratios and percentages (and drop the dollar lines). Default false. */
  readonly hideAmounts?: boolean;
  /** The wallet's primary SNS name (toly.sns), looked up server side; shown instead of the short address. Display only. */
  readonly handleName?: string | null;
}

/** A moment worth leading with: the big figure and the sentence under it. */
interface Lead {
  readonly moment: CardMoment;
  readonly headline: string;
  readonly label: string;
  /**
   * The words under the big figure when they differ from `label` (a missed sale: its row names the multiple mid-sentence,
   * so the hero re-orders the same facts around it). Absent: `label`.
   */
  readonly heroLabel?: string;
  /** The big figure when it is not `headline` (a missed sale leads with its dollars, wave 2). Absent: `headline`. */
  readonly heroFigure?: string;
  /** The sentence under the hero label (a missed sale: "Sold MIHAO 5 days before it went 12x."). */
  readonly heroLine?: string;
}

const MISSED_MIN_RATIO = 2;
const WIN_MIN_RATIO = 2;
const GRAVEYARD_MIN_DEAD = 3;
const PERCENTILE_MAX_TOP = 50;

function onDate(iso: string | undefined): string {
  if (iso === undefined) return "";
  const date = dateOrNull(iso);
  return date === null ? "" : ` on ${date}`;
}

function symbolOr(symbol: string, fallback: string): string {
  const clean = cardName(symbol);
  return clean === "" ? fallback : clean;
}

function missedLead(m: ShareMoments["missed"], sol: ShareMoments["sol"], hideAmounts: boolean): Lead | null {
  if (m === undefined || !Number.isFinite(m.multiple) || m.multiple < MISSED_MIN_RATIO) return null;
  const who = symbolOr(m.symbol, "A token you sold");
  // D-037: a sale split across days is labelled as one part of it, as the what-if slide does.
  const label =
    m.split === true
      ? `${who}: the part you sold${onDate(m.soldAt)} rose ${formatMultiple(m.multiple)} afterwards`
      : `${who} rose ${formatMultiple(m.multiple)} after you sold it${onDate(m.soldAt)}`;
  // R2-04: the same facts set under the big multiple: "12x" over "after you sold MIHAO on November 10, about $9,672 more".
  const sold = m.split === true ? `part of your ${symbolOr(m.symbol, "token")}` : symbolOr(m.symbol, "the token");
  const heroLabel = `after you sold ${sold}${onDate(m.soldAt)}`;
  const hasMoney = !hideAmounts && m.missedUsd !== undefined && Number.isFinite(m.missedUsd) && m.missedUsd >= 1;
  if (hasMoney && m.missedUsd !== undefined) {
    // Wave 2: the card leads with the dollars, the figure people repeat. The same string the row and the what-if slide
    // print ("$9,672"), set big over "left behind", and the multiple once, in the line under it.
    const money = momentMoney(m.missedUsd, sol);
    const more = `about ${money} more`;
    const multiple = formatMultiple(m.multiple);
    return {
      moment: "missed",
      headline: multiple,
      label: `${label}, ${more}`,
      heroFigure: money,
      heroLabel: MISSED_HERO_LABEL,
      heroLine: missedHeroLine(symbolOr(m.symbol, "a token"), multiple, m.daysBetween, m.split === true),
    };
  }
  return { moment: "missed", headline: formatMultiple(m.multiple), label, heroLabel };
}

function dodgedLead(d: ShareMoments["dodged"], sol: ShareMoments["sol"], hideAmounts: boolean): Lead | null {
  if (d === undefined) return null;
  const who = symbolOr(d.symbol, "A token");
  const when = onDate(d.soldAt);
  const hasSaved = !hideAmounts && d.savedUsd !== undefined && Number.isFinite(d.savedUsd) && d.savedUsd >= 1;
  const hasDrop = d.dropPct !== undefined && Number.isFinite(d.dropPct) && d.dropPct > 0;
  if (hasSaved && d.savedUsd !== undefined) {
    // Same words as the What if hero for the same sale: a measured fall is "fell", even when volume then dried up.
    const isStoppedOnly = d.died && !hasDrop;
    const isSaleDayDeath = isStoppedOnly && d.diedAt !== undefined && d.diedAt.slice(0, 10) === d.soldAt.slice(0, 10);
    let after = "before it fell";
    if (isSaleDayDeath) after = "on its last real trading day";
    else if (isStoppedOnly) after = "before it stopped trading";
    return { moment: "dodged", headline: momentMoney(d.savedUsd, sol), label: `saved by selling ${who}${when}, ${after}` };
  }
  if (hasDrop && d.dropPct !== undefined) {
    return { moment: "dodged", headline: `-${formatDropPct(d.dropPct)}`, label: `${who} fell after you sold it${when}` };
  }
  return { moment: "dodged", headline: "Dodged", label: `${who} stopped trading within 30 days of you selling it${when}` };
}

function winLead(w: ShareMoments["win"], hideAmounts: boolean): Lead | null {
  if (w === undefined || !Number.isFinite(w.multiple) || w.multiple < WIN_MIN_RATIO) return null;
  const who = symbolOr(w.symbol, "your best trade");
  const hasMoney = !hideAmounts && Number.isFinite(w.profitUsd) && w.profitUsd >= 1;
  if (hasMoney) {
    return { moment: "win", headline: compactMoney(w.profitUsd), label: `profit on ${who}, ${formatMultiple(w.multiple)} what you paid` };
  }
  return { moment: "win", headline: formatMultiple(w.multiple), label: `${who}, your best trade, sold at ${formatMultiple(w.multiple)} what you paid` };
}

/** The window a cut report covers, as the tail of a label ("from Jan 1 to Jan 4"); null for an uncut report. */
function cutSpan(payload: SharePayload): string | null {
  const isCut = payload.truncatedAt !== undefined && !Number.isNaN(Date.parse(payload.truncatedAt));
  if (!isCut || payload.truncatedAt === undefined) return null;
  return `from Jan 1 to ${formatDateShort(payload.truncatedAt, PERIOD_YEAR)}`;
}

/** A cut report names the tokens it read in its window, never "your wallet's year" (R2). */
function deadTokensLabel(payload: SharePayload, count: number): string {
  const tokens = plural(count, "token", "tokens");
  const span = cutSpan(payload);
  return span === null ? `dead ${tokens} in your wallet's year` : `dead ${tokens} you traded ${span}`;
}

function graveyardLead(payload: SharePayload, count: number): Lead | null {
  if (count < GRAVEYARD_MIN_DEAD) return null;
  return { moment: "graveyard", headline: compactCount(count), label: deadTokensLabel(payload, count) };
}

/** What the wallet kept: the top row of "Still in your wallet", the same figure that screen shows. */
function heldLead(h: ShareMoments["held"], hideAmounts: boolean): Lead | null {
  if (h === undefined || !Number.isFinite(h.valueUsd) || h.valueUsd < 1) return null;
  const who = symbolOr(h.symbol, "your top token");
  if (hideAmounts) return { moment: "held", headline: "Still holding", label: who };
  return { moment: "held", headline: formatMoney(h.valueUsd), label: `of ${who} still in your wallet` };
}

function solLead(sol: ShareMoments["sol"], hideAmounts: boolean): Lead | null {
  if (sol === undefined || !Number.isFinite(sol.yourResultUsd) || !Number.isFinite(sol.holdSolResultUsd)) return null;
  // Same rounding as the slide rows: the card shows the figure the slide shows, and the tie rule is the slide's.
  const gap = roundSolFigures(sol.yourResultUsd, sol.holdSolResultUsd).diff;
  const isTie = isSolTie(sol.yourResultUsd, sol.holdSolResultUsd);
  if (isTie) return { moment: "sol", headline: "Even", label: "with just holding SOL over the same stretch" };
  if (gap < 0) return { moment: "sol", headline: "Behind SOL", label: "on the same stretch, against just holding it" };
  if (hideAmounts) return { moment: "sol", headline: "Ahead of SOL", label: "against just holding SOL over the same stretch" };
  return { moment: "sol", headline: formatSolGap(sol.yourResultUsd, sol.holdSolResultUsd), label: "ahead of just holding SOL over the same stretch" };
}

function percentileLead(payload: SharePayload, method: string | null): Lead | null {
  const pct = payload.percentile;
  if (pct === undefined) return null;
  const isValid =
    Number.isFinite(pct.percentile) && pct.percentile >= 0 && pct.percentile <= 100 && Number.isFinite(pct.sampleSize) && pct.sampleSize > 0;
  const isRealSample = method !== null && method !== "" && method !== "placeholder";
  const swaps = isCount(payload.tradeCount) ? payload.tradeCount : undefined;
  const isBigEnoughToRank = swaps === undefined || swaps >= MIN_SWAPS_FOR_RANK;
  const top = Math.max(1, Math.round(100 - pct.percentile));
  if (!isValid || !isRealSample || !isBigEnoughToRank || top > PERCENTILE_MAX_TOP) return null;
  const metric = METRIC_LABELS[pct.metric.toLowerCase()] ?? `by ${truncateDisplay(pct.metric.replace(/[^A-Za-z0-9 ]/g, "").toLowerCase(), 16)}`;
  return { moment: "percentile", headline: `Top ${top}%`, label: `of ${compactCount(pct.sampleSize)} sampled wallets, ${metric}` };
}

/**
 * The card leads with the single strongest moment, in this order (docs/design/card.md): a missed sale at 2x or more,
 * a dodged one, the best win at 2x or more, three or more dead tokens, the token still held, the SOL comparison, and only then the
 * percentile, and only when its sample is real (`percentileMethod` is not "placeholder") and the wallet is in the top
 * half. Never a weak rank, never a loss figure.
 */
function pickLead(payload: SharePayload, method: string | null, hideAmounts: boolean, graveCount: number): Lead | null {
  const moments = payload.moments;
  return (
    missedLead(moments?.missed, moments?.sol, hideAmounts) ??
    dodgedLead(moments?.dodged, moments?.sol, hideAmounts) ??
    winLead(moments?.win, hideAmounts) ??
    graveyardLead(payload, graveCount) ??
    heldLead(moments?.held, hideAmounts) ??
    solLead(moments?.sol, hideAmounts) ??
    percentileLead(payload, method)
  );
}

function fallbackLead(payload: SharePayload, swaps: number | undefined, graveCount: number): Lead {
  if (swaps !== undefined && swaps > 0) {
    const span = cutSpan(payload) ?? `in ${yearLabel(payload.generatedAt)}`;
    return { moment: "swaps", headline: compactCount(swaps), label: `${plural(swaps, "trade", "trades")} ${span}` };
  }
  if (graveCount > 0) {
    return { moment: "graveyard", headline: compactCount(graveCount), label: deadTokensLabel(payload, graveCount) };
  }
  return { moment: "empty", headline: "No trades yet", label: `in ${yearLabel(payload.generatedAt)}` };
}

/** Where each kind of row landed in the poster's rows (-1: not there). */
interface PosterRows {
  readonly rows: string[];
  readonly leadIndex: number;
  readonly tradesIndex: number;
  readonly deadIndex: number;
}

/**
 * The poster's rows. The lead line is the label for a missed sale (it already names the multiple) and
 * "headline label" for every other moment, so each row reads as one sentence.
 */
function posterRows(payload: SharePayload, lead: Lead, swaps: number | undefined, graveCount: number, tokens: readonly string[]): PosterRows {
  const rows: string[] = [];
  let leadIndex = -1;
  let tradesIndex = -1;
  let deadIndex = -1;
  const isSwapsLead = lead.moment === "swaps";
  const isGraveyardLead = lead.moment === "graveyard";
  if (isSwapsLead) {
    leadIndex = rows.length;
    tradesIndex = rows.length;
    rows.push(`${lead.headline} ${lead.label}`);
  } else if (swaps !== undefined && swaps > 0) {
    tradesIndex = rows.length;
    rows.push(`${compactCount(swaps)} ${plural(swaps, "trade", "trades")}`);
  }
  if (graveCount > 0) {
    const named = cardTokensText({ tokensLabel: `${compactCount(graveCount)} dead ${plural(graveCount, "token", "tokens")}`, tokens, tokensCount: graveCount }, POSTER_TOKENS_MAX_CHARS);
    if (named !== null) {
      if (isGraveyardLead) leadIndex = rows.length;
      deadIndex = rows.length;
      rows.push(named);
    }
  } else if (payload.topToken !== null) {
    const name = cardName(payload.topToken.symbol);
    const label = payload.topToken.label;
    rows.push(label === undefined ? `Top token ${name}` : `${label}: ${name}`);
  }
  const isLeadRow = !isSwapsLead && !isGraveyardLead;
  if (isLeadRow) {
    leadIndex = rows.length;
    rows.push(lead.moment === "missed" ? lead.label : `${lead.headline} ${lead.label}`);
  }
  // At most three rows are pushed today, so nothing is cut; the slice keeps the cap honest if a row is ever added.
  const kept = rows.slice(0, MAX_LINES);
  const inKept = (i: number): number => (i >= 0 && i < kept.length ? i : -1);
  return { rows: kept, leadIndex: inKept(leadIndex), tradesIndex: inKept(tradesIndex), deadIndex: inKept(deadIndex) };
}

/** Which lead moment is the fact behind each persona's "why" (lib/slides/archetype.ts). */
const PERSONA_LEAD: Readonly<Partial<Record<ArchetypeId, CardMoment>>> = {
  "got-away": "missed",
  sniper: "win",
  "escape-artist": "dodged",
};

/**
 * R2-04: the hero is the persona's own reason when the card has a row for it (the sale for The One That Got Away and
 * The Escape Artist, the trade for The Sniper, the dead tokens for The Gravedigger, the trade count for The Grinder),
 * else the lead row, else the first row. -1 only with no rows.
 */
function pickHeroIndex(poster: PosterRows, lead: Lead, archetypeId: ArchetypeId | null): number {
  const personaMoment = archetypeId === null ? undefined : PERSONA_LEAD[archetypeId];
  const isPersonaLead = personaMoment !== undefined && personaMoment === lead.moment && poster.leadIndex >= 0;
  if (isPersonaLead) return poster.leadIndex;
  const isGravedigger = archetypeId === "gravedigger" && poster.deadIndex >= 0;
  if (isGravedigger) return poster.deadIndex;
  const isTradesPersona = archetypeId === "grinder" && poster.tradesIndex >= 0;
  if (isTradesPersona) return poster.tradesIndex;
  if (poster.leadIndex >= 0) return poster.leadIndex;
  return poster.rows.length > 0 ? 0 : -1;
}

/** The hero row as it is set big: the lead's own figure and label when the lead has a hero label, else the row split. */
function heroOf(rows: readonly string[], heroIndex: number, leadIndex: number, lead: Lead): HeroParts | null {
  const row = heroIndex >= 0 ? rows[heroIndex] : undefined;
  if (row === undefined) return null;
  const isLeadWithLabel = heroIndex === leadIndex && lead.heroLabel !== undefined;
  if (!isLeadWithLabel || lead.heroLabel === undefined) return heroParts(row);
  const figure = lead.heroFigure ?? lead.headline;
  if (lead.heroLine === undefined) return { figure, rest: lead.heroLabel };
  return { figure, rest: lead.heroLabel, line: lead.heroLine };
}

export interface HeroParts {
  /** The leading figure ("$339", "40", "12.4K", "3.5x"), set huge; null when the row does not start with one. */
  readonly figure: string | null;
  /** The rest of the row after the figure, or the whole row when there is no figure. */
  readonly rest: string;
  /** A sentence set under the figure and its label (a missed sale: "Sold MIHAO 5 days before it went 12x."). */
  readonly line?: string;
}

/** A leading figure: optional sign, optional $, digits, an optional K/M/B, % or x suffix, then a space. */
const LEADING_FIGURE = /^([+-]?\$?\d[\d.,]*[KMB%x]?)\s+(\S.*)$/;

/**
 * The hero row split for display: the figure it opens with and the words after it. `${figure} ${rest}` is the row,
 * character for character, so the big line never says anything the row did not (D-072).
 */
export function heroParts(row: string): HeroParts {
  const match = LEADING_FIGURE.exec(row);
  if (match === null || match[1] === undefined || match[2] === undefined) return { figure: null, rest: row };
  return { figure: match[1], rest: match[2] };
}

/** The hero row, or null for a model with none. Out-of-range indices (a hand-edited model) count as none. */
export function heroRow(model: Pick<CardModel, "rows" | "heroIndex">): string | null {
  const isInRange = model.heroIndex >= 0 && model.heroIndex < model.rows.length;
  return isInRange ? (model.rows[model.heroIndex] ?? null) : null;
}

/**
 * The hero as it is set big (R2-04): the model's figure and label, or the hero row split for a model without them.
 * Null with no hero row.
 */
export function heroDisplay(model: Pick<CardModel, "rows" | "heroIndex"> & { readonly hero?: HeroParts | null }): HeroParts | null {
  const row = heroRow(model);
  if (row === null) return null;
  return model.hero ?? heroParts(row);
}

export function buildCardModel(payload: SharePayload, options: CardModelOptions = {}): CardModel {
  if (!isUsablePayload(payload)) return genericCardModel();

  const hideAmounts = options.hideAmounts ?? false;
  const handle = options.handleName ?? shortHandle(payload.address);
  const swaps = isCount(payload.tradeCount) ? payload.tradeCount : undefined;
  const graveCount = isCount(payload.graveyard.count) ? payload.graveyard.count : 0;
  const tokens = tokenSymbols(payload.graveyard.symbols);
  const method = options.percentileMethod ?? payload.percentileMethod;

  const lead = pickLead(payload, method, hideAmounts, graveCount) ?? fallbackLead(payload, swaps, graveCount);
  const { headline, label } = lead;

  const lines: CardLine[] = [];
  if (lead.moment !== "swaps" && swaps !== undefined && swaps > 0) {
    lines.push({ text: `${compactCount(swaps)} ${plural(swaps, "trade", "trades")}`, tone: "neutral" });
  }
  // A dollar result shows only for a gain, and never when amounts are hidden (screens.md, only-lost-money row).
  const isRealizedOnly = payload.resultUsd === undefined;
  const pnl = payload.resultUsd ?? payload.realizedPnlUsd;
  const hasGain = pnl !== undefined && Number.isFinite(pnl) && pnl >= 0.005 && swaps !== 0;
  if (!hideAmounts && hasGain && lead.moment !== "win" && pnl !== undefined) lines.push(pnlLine(pnl, isRealizedOnly));

  const isGraveyardLead = lead.moment === "graveyard";
  const tokensLabel = graveCount > 0 && !isGraveyardLead ? `${compactCount(graveCount)} dead ${plural(graveCount, "token", "tokens")}` : null;
  // The punchline can carry a dollar amount, so it is dropped with the amounts; a lead that is already a moment
  // (missed, dodged, win) needs no second sentence competing with it.
  const isLeadAMoment = lead.moment === "missed" || lead.moment === "dodged" || lead.moment === "win";
  const isMomentTextOk = !hideAmounts && !isLeadAMoment;
  const poster = posterRows(payload, lead, swaps, graveCount, tokens);
  const archetypeId = payload.archetype?.id ?? null;
  const heroIndex = pickHeroIndex(poster, lead, archetypeId);

  return {
    kind: "report",
    moment: lead.moment,
    year: yearLabel(payload.generatedAt),
    period: periodLabel(payload),
    handle,
    headline,
    label,
    lines: lines.slice(0, MAX_LINES),
    tokensLabel,
    tokens,
    tokensCount: graveCount,
    bestMoment: isMomentTextOk ? bestMomentText(payload.bestMoment) : null,
    archetype: payload.archetype?.title ?? null,
    rows: poster.rows,
    heroIndex,
    hero: heroOf(poster.rows, heroIndex, poster.leadIndex, lead),
    archetypeId,
    attribution: ATTRIBUTION_TEXT,
    alt: altText(handle, headline, label),
    address: payload.address,
    closing: CARD_CLOSING_LINE,
  };
}

/**
 * The link preview's one line. A missed sale's label already names the multiple the headline holds ("MIHAO rose 12x
 * after you sold it"), so it is said once (R1: "12x MIHAO ... rose 12x").
 */
export function shareDescription(model: Pick<CardModel, "moment" | "headline" | "label">): string {
  const text = model.moment === "missed" ? model.label : `${model.headline} ${model.label}`;
  return text.trim();
}
