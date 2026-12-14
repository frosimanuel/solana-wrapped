// Display helpers for the receipt page. They only format what the receipt carries (lib/receipt/types.ts): dates into words,
// a number through the markdown file's own `num`, a source key into its name. Nothing here derives a new figure.
import { num } from "@/lib/receipt/markdown";
import type { Receipt, ReceiptAmount, ReceiptSection } from "@/lib/receipt/types";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"] as const;

const SOURCE_NAMES: Readonly<Record<ReceiptSection["provenance"]["entries"][number]["source"], string>> = {
  coingecko: "CoinGecko",
  helius: "Helius",
};

interface DayParts {
  readonly year: string;
  readonly month: string;
  readonly day: number;
}

function partsOf(isoDay: string): DayParts {
  const [year = "", month = "", day = ""] = isoDay.split("-");
  return { year, month: MONTHS[Number(month) - 1] ?? month, day: Number(day) };
}

/** "Nov 13" from "2026-11-13". */
export function dayInWords(isoDay: string): string {
  const p = partsOf(isoDay);
  return `${p.month} ${p.day}`;
}

/** "Dec 4, 2026" from "2026-12-04" (or from a full ISO timestamp). */
export function dateInWords(iso: string): string {
  const p = partsOf(iso.slice(0, 10));
  return `${p.month} ${p.day}, ${p.year}`;
}

/** "Jan 1 – Nov 13, 2026"; both years are written when the window crosses one. */
export function windowInWords(window: Receipt["window"]): string {
  const from = partsOf(window.from);
  const to = partsOf(window.to);
  const isSameYear = from.year === to.year;
  const start = isSameYear ? dayInWords(window.from) : dateInWords(window.from);
  return `${start} – ${dateInWords(window.to)}`;
}

/** "5FZf…ftiJ": enough of the address to tell two apart, the same cut as the download filename. */
export function shortAddress(address: string): string {
  return `${address.slice(0, 4)}…${address.slice(-4)}`;
}

export function sourceName(source: ReceiptSection["provenance"]["entries"][number]["source"]): string {
  return SOURCE_NAMES[source];
}

/** One drawer entry as a method tag: "CoinGecko · Daily closing price on the day of each trade · Jan 1 to Dec 4, UTC". */
export function methodTag(entry: ReceiptSection["provenance"]["entries"][number]): string {
  const parts = [sourceName(entry.source), entry.method, entry.window].filter((p): p is string => p !== undefined && p !== "");
  return parts.join(" · ");
}

function plural(value: number, one: string, many: string): string {
  return value === 1 ? one : many;
}

/** An amount as printed. The number is the markdown file's `num`, so the page and the download print the same digits. */
export function amountText(a: ReceiptAmount): string {
  const digits = num(Math.abs(a.value));
  const sign = a.value < 0 ? "-" : "";
  switch (a.unit) {
    case "usd":
      return `${sign}$${digits}`;
    case "sol":
      return `${num(a.value)} SOL`;
    case "days":
      return `${num(a.value)} ${plural(a.value, "day", "days")}`;
    case "multiple":
      return `${num(a.value)}×`;
    case "pct":
      return `${num(a.value)}%`;
    case "share":
      return `${num(a.value)} of 1`;
    case "count":
      return num(a.value);
  }
}

/** The label of an amount row with its token and date, when the row has them: "Best trade: days held · WIF · 2026-03-02". */
export function amountLabel(a: ReceiptAmount): string {
  return [a.label, a.token, a.date].filter((p): p is string => p !== undefined && p !== "").join(" · ");
}

export function seriesValueText(unit: Receipt["series"][number]["unit"], value: number): string {
  return unit === "usd" ? `$${num(value)}` : num(value);
}
