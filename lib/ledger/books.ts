import { formatCount, formatMoney } from "@/lib/content/format";
import type { Ledger, LedgerPosition } from "./types";

/**
 * "Your books": the table model. Pure and shared by the page, the table and `pnpm ledger:check`, so what is rendered is
 * exactly what is checked. Every cell names the ledger field it shows (`field`) and carries that field's raw value.
 */
export const BOOK_COLUMNS = ["symbol", "boughtUsd", "soldUsd", "pnlUsd", "holdingValueUsd", "swaps", "lastActivity", "status"] as const;
export type BookField = (typeof BOOK_COLUMNS)[number];

export const BOOK_HEADERS: Readonly<Record<BookField, string>> = {
  symbol: "Token",
  boughtUsd: "Bought",
  soldUsd: "Sold",
  pnlUsd: "PnL",
  holdingValueUsd: "Held",
  swaps: "Swaps",
  lastActivity: "Last day",
  status: "Status",
};

export interface BookCell {
  readonly field: BookField;
  readonly value: string | number | null;
  readonly text: string;
}

export interface BookRow {
  readonly mint: string;
  readonly cells: readonly BookCell[];
}

export const EMPTY_CELL = "—";

export function formatSignedMoney(value: number): string {
  if (value === 0) return formatMoney(0);
  const sign = value > 0 ? "+" : "−";
  return `${sign}${formatMoney(value)}`;
}

function cellText(field: BookField, value: string | number | null): string {
  if (value === null) return EMPTY_CELL;
  if (typeof value === "string") return value;
  if (field === "pnlUsd") return formatSignedMoney(value);
  if (field === "swaps") return formatCount(value);
  return formatMoney(value);
}

export function bookRow(p: LedgerPosition): BookRow {
  return {
    mint: p.mint,
    cells: BOOK_COLUMNS.map((field) => {
      const value = p[field];
      return { field, value, text: cellText(field, value) };
    }),
  };
}

export function bookRows(ledger: Ledger): readonly BookRow[] {
  return ledger.positions.map(bookRow);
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
  return "Built from your saved wrap, which keeps only its headline tokens, their swap counts and the tokens that died. It does not keep buys, sells or PnL per token, so those show a dash.";
}
