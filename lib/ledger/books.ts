import { formatCount, formatMoney } from "@/lib/content/format";
import { displayTicker } from "@/lib/content/ticker-guard";
import type { Ledger, LedgerPosition, LedgerSource } from "./types";

/**
 * "Your books": the table model. Pure and shared by the page, the table and `pnpm ledger:check`, so what is rendered is
 * exactly what is checked. Every cell names the ledger field it shows (`field`) and carries that field's raw value.
 */
/** The full table's columns, for a ledger the pricing stage kept (every field tracked). */
export const BOOK_COLUMNS = ["symbol", "boughtUsd", "soldUsd", "pnlUsd", "holdingValueUsd", "swaps", "lastActivity", "status"] as const;

/** Every ledger field a books cell can show: the full table's columns plus the report-only groups' columns. */
export type BookField = (typeof BOOK_COLUMNS)[number] | "volumeUsd" | "firstActivity" | "deathDate";

export const BOOK_HEADERS: Readonly<Record<BookField, string>> = {
  symbol: "Token",
  boughtUsd: "Bought",
  soldUsd: "Sold",
  pnlUsd: "PnL",
  holdingValueUsd: "Held",
  swaps: "Swaps",
  volumeUsd: "Volume",
  firstActivity: "First traded",
  lastActivity: "Last day",
  deathDate: "Died",
  status: "Status",
};

/** Money columns: what a report-only ledger can never fill, because the saved wrap keeps no per-swap amount or price. */
export const MONEY_FIELDS: ReadonlySet<BookField> = new Set(["boughtUsd", "soldUsd", "pnlUsd", "holdingValueUsd"]);

export interface BookCell {
  readonly field: BookField;
  readonly value: string | number | null;
  readonly text: string;
}

export interface BookRow {
  readonly mint: string;
  readonly cells: readonly BookCell[];
}

/** Kept for callers that still want "no value" as a glyph. No books cell renders it: a missing value says why instead. */
export const EMPTY_CELL = "—";

/** A report-only ledger's missing value: the saved wrap did not keep that field. */
export const NOT_KEPT = "not kept";
/** A full ledger's missing money value: the token had no price to value it at. */
export const NO_PRICE = "no price";
/** A full ledger's missing count or date: no swap recorded it. */
export const NO_SWAP = "no swap";

export function formatSignedMoney(value: number): string {
  if (value === 0) return formatMoney(0);
  const sign = value > 0 ? "+" : "−";
  return `${sign}${formatMoney(value)}`;
}

/** Why a cell has no value, in one or two words. Never a bare dash. */
export function missingText(field: BookField, source: LedgerSource): string {
  if (source === "report") return NOT_KEPT;
  if (MONEY_FIELDS.has(field) || field === "volumeUsd") return NO_PRICE;
  return NO_SWAP;
}

function presentText(field: BookField, value: string | number): string {
  if (typeof value === "string") return value;
  if (field === "pnlUsd") return formatSignedMoney(value);
  if (field === "swaps") return formatCount(value);
  return formatMoney(value);
}

/** The short-mint name the ledger falls back to when no symbol is known ("5FZf…ftiJ", lib/ledger/build.ts). */
function isShortMintName(p: LedgerPosition): boolean {
  return p.symbol === `${p.mint.slice(0, 4)}…${p.mint.slice(-4)}`;
}

/**
 * A token's name as the deck shows it: the ticker uppercased (D-067) and slur-masked (D-061) by the deck's own
 * `displayTicker`. Display only: the ledger field and its export keep the source casing. A short-mint fallback keeps
 * its base58 casing, which is part of the address.
 */
export function displaySymbol(p: LedgerPosition): string {
  return isShortMintName(p) ? p.symbol : displayTicker(p.symbol);
}

/** One cell: the ledger field it shows, that field's raw value, and the text on screen. */
export function bookCell(p: LedgerPosition, field: BookField, source: LedgerSource = p.source): BookCell {
  const value = p[field];
  if (field === "symbol") return { field, value, text: displaySymbol(p) };
  const text = value === null ? missingText(field, source) : presentText(field, value);
  return { field, value, text };
}

export function bookRow(p: LedgerPosition, columns: readonly BookField[] = BOOK_COLUMNS): BookRow {
  return { mint: p.mint, cells: columns.map((field) => bookCell(p, field)) };
}

export function bookRows(ledger: Ledger): readonly BookRow[] {
  return ledger.positions.map((p) => bookRow(p));
}

/** One block of a report-only ledger: the tokens that share the fields the saved wrap kept for them. */
export interface BookGroup {
  readonly id: "traded" | "graveyard" | "other";
  readonly title: string;
  readonly blurb: string;
  readonly columns: readonly BookField[];
  readonly rows: readonly BookRow[];
}

/** Most swaps first; ties by mint so the order is stable. */
function bySwaps(a: LedgerPosition, b: LedgerPosition): number {
  const diff = (b.swaps ?? 0) - (a.swaps ?? 0);
  if (diff !== 0) return diff;
  return a.mint < b.mint ? -1 : 1;
}

/**
 * A report-only ledger, split by what the saved wrap kept: its most-traded tokens (swaps and volume, most swaps first), the tokens that
 * died (first trade and death date), and any other token it names (first and last day). A token that is both
 * most-traded and dead shows in both. Empty groups are dropped. Every position lands in at least one group.
 */
export function bookGroups(ledger: Ledger): readonly BookGroup[] {
  const traded = ledger.positions.filter((p) => p.swaps !== null).sort(bySwaps);
  const dead = ledger.positions.filter((p) => p.deathDate !== null);
  const other = ledger.positions.filter((p) => p.swaps === null && p.deathDate === null);
  const groups: BookGroup[] = [
    {
      id: "traded",
      title: "Most traded",
      blurb: "How many times you swapped each token, and the dollars that moved through it (bought plus sold).",
      columns: ["symbol", "swaps", "volumeUsd"],
      rows: traded.map((p) => bookRow(p, ["symbol", "swaps", "volumeUsd"])),
    },
    {
      id: "graveyard",
      title: "Graveyard",
      blurb: "Tokens that stopped trading: the day you first traded each one, and its last day with real trading volume.",
      columns: ["symbol", "firstActivity", "deathDate"],
      rows: dead.map((p) => bookRow(p, ["symbol", "firstActivity", "deathDate"])),
    },
    {
      id: "other",
      title: "Also in your wrap",
      blurb: "Named elsewhere in your wrap, for example as your last swap of the year.",
      columns: ["symbol", "firstActivity", "lastActivity"],
      rows: other.map((p) => bookRow(p, ["symbol", "firstActivity", "lastActivity"])),
    },
  ];
  return groups.filter((g) => g.rows.length > 0);
}

/**
 * The first line of a report-only ledger: what the saved wrap kept, which is what the tables below show (wave 2: the page
 * leads with what it shows, not with what it cannot). Null for a full ledger, whose table speaks for itself.
 */
export function keptNote(ledger: Ledger): string | null {
  if (ledger.source !== "report") return null;
  return "Your saved wrap kept swap counts, volume and death dates.";
}

/**
 * The second line of a report-only ledger, still above the tables: what the page cannot compute and the missing field
 * that stops it. Null for a full ledger, which computes all of it.
 */
export function limitsNote(ledger: Ledger): string | null {
  if (ledger.source !== "report") return null;
  return "We can't show what you paid, what you got back, your profit or loss, or what you still hold for any token here: the wrap did not keep the amount and price of each swap, and that math needs both.";
}

/** One footer fact: the text shown and the ledger path it comes from. */
export interface FooterFact {
  readonly path: string;
  readonly value: string | number | boolean;
  readonly text: string;
}

function isoDayOfUnix(unix: number): string {
  return new Date(unix * 1000).toISOString().slice(0, 10);
}

/** The coverage and sync facts under the table, each traceable to a ledger path. Empty coverage list for old reports. */
export function footerFacts(ledger: Ledger): readonly FooterFact[] {
  const facts: FooterFact[] = [{ path: "lastSyncedAt", value: ledger.lastSyncedAt, text: `Last synced ${ledger.lastSyncedAt.slice(0, 16).replace("T", " ")} UTC` }];
  const c = ledger.coverage;
  if (c === null) return facts;
  const end = c.truncated ? c.windowEnd : c.to;
  facts.push(
    { path: "coverage.transactions", value: c.transactions, text: `${formatCount(c.transactions)} transactions` },
    { path: "coverage.from", value: c.from, text: `from ${isoDayOfUnix(c.from)}` },
    { path: c.truncated ? "coverage.windowEnd" : "coverage.to", value: end, text: `to ${isoDayOfUnix(end)}` },
    { path: "coverage.unpricedSwaps", value: c.unpricedSwaps, text: `${formatCount(c.unpricedSwaps)} swaps without a price` },
    { path: "coverage.tokensPriced", value: c.tokensPriced, text: `${formatCount(c.tokensPriced)} tokens priced` },
    { path: "coverage.tokensRequested", value: c.tokensRequested, text: `of ${formatCount(c.tokensRequested)} looked up` },
  );
  if (c.truncated) facts.push({ path: "coverage.truncated", value: true, text: "history cut at the transaction cap" });
  return facts;
}

/** Plain-language note on what the table can and cannot show for this ledger. */
export function sourceNote(ledger: Ledger): string {
  if (ledger.source === "pricing-ledger") {
    return "Every token you swapped this year, with moving-average cost basis. Priced swaps only.";
  }
  return "Built from your saved wrap. A cell that says \u201cnot kept\u201d is a field the wrap did not save for that token.";
}
