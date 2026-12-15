import type { Ledger, LedgerPosition } from "@/lib/ledger/types";

/**
 * The books as CSV: one row per ledger position, the same order as ledger.json, and only the fields the ledger holds.
 * An empty cell is a null in the ledger (the source did not hold that figure), never a zero. Nothing is derived here
 * except `priced`, which says whether the ledger holds any dollar figure for the token.
 */
export const LEDGER_CSV_COLUMNS = [
  "mint",
  "symbol",
  "status",
  "source",
  "priced",
  "swaps",
  "buys",
  "sells",
  "volume_usd",
  "bought_qty",
  "bought_usd",
  "sold_qty",
  "sold_usd",
  "held_qty",
  "avg_cost_usd",
  "holding_value_usd",
  "realized_usd",
  "unrealized_usd",
  "pnl_usd",
  "first_traded",
  "last_traded",
  "died",
] as const;

export type LedgerCsvColumn = (typeof LEDGER_CSV_COLUMNS)[number];

type Cell = string | number | boolean | null;

/** True when the ledger holds at least one dollar figure for this token (volume, bought or sold). */
export function isPriced(p: LedgerPosition): boolean {
  return p.volumeUsd !== null || p.boughtUsd !== null || p.soldUsd !== null;
}

/** The value each column takes from a position. Every entry but `priced` is a straight copy of one ledger field. */
export function csvRecord(p: LedgerPosition): Readonly<Record<LedgerCsvColumn, Cell>> {
  return {
    mint: p.mint,
    symbol: p.symbol,
    status: p.status,
    source: p.source,
    priced: isPriced(p),
    swaps: p.swaps,
    buys: p.buys,
    sells: p.sells,
    volume_usd: p.volumeUsd,
    bought_qty: p.boughtQty,
    bought_usd: p.boughtUsd,
    sold_qty: p.soldQty,
    sold_usd: p.soldUsd,
    held_qty: p.heldQty,
    avg_cost_usd: p.avgCostUsd,
    holding_value_usd: p.holdingValueUsd,
    realized_usd: p.realizedUsd,
    unrealized_usd: p.unrealizedUsd,
    pnl_usd: p.pnlUsd,
    first_traded: p.firstActivity,
    last_traded: p.lastActivity,
    died: p.deathDate,
  };
}

/** Text a spreadsheet would read as a formula. Token symbols are set by whoever launched the token, so they are untrusted. */
const FORMULA_START = /^[=+\-@\t\r]/;

/** RFC 4180 quoting; a text cell that would start a formula gets a leading apostrophe. Numbers keep full precision. */
export function csvCell(value: Cell): string {
  if (value === null) return "";
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  const safe = FORMULA_START.test(value) ? `'${value}` : value;
  return /[",\r\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
}

/** Header row plus one row per position, CRLF line ends as RFC 4180 asks, with a final line end. */
export function ledgerToCsv(ledger: Ledger): string {
  const lines = [LEDGER_CSV_COLUMNS.join(",")];
  for (const p of ledger.positions) {
    const record = csvRecord(p);
    lines.push(LEDGER_CSV_COLUMNS.map((c) => csvCell(record[c])).join(","));
  }
  return `${lines.join("\r\n")}\r\n`;
}

/** `solwrap-books-5FZf-ftiJ.csv`, the same short form the receipt downloads use. */
export function ledgerCsvFilename(address: string): string {
  return `solwrap-books-${address.slice(0, 4)}-${address.slice(-4)}.csv`;
}
