// Display helpers for the receipt page. They only format what the receipt carries (lib/receipt/types.ts): dates into words,
// a number through the markdown file's own `num`, a source key into its name. Nothing here derives a new figure. The words
// (months, units) come from lib/receipt/i18n.ts; every helper takes the page's locale and defaults to English.
import { DEFAULT_LOCALE, receiptStrings, type Locale } from "@/lib/receipt/i18n";
import { num } from "@/lib/receipt/markdown";
import type { Receipt, ReceiptAmount, ReceiptSection } from "@/lib/receipt/types";

const SOURCE_NAMES: Readonly<Record<ReceiptSection["provenance"]["entries"][number]["source"], string>> = {
  coingecko: "CoinGecko",
  helius: "Helius",
};

interface DayParts {
  readonly year: string;
  readonly month: string;
  readonly day: number;
}

function partsOf(isoDay: string, locale: Locale): DayParts {
  const [year = "", month = "", day = ""] = isoDay.split("-");
  return { year, month: receiptStrings(locale).page.months[Number(month) - 1] ?? month, day: Number(day) };
}

/** "Nov 13" (or "13 nov") from "2026-11-13". */
export function dayInWords(isoDay: string, locale: Locale = DEFAULT_LOCALE): string {
  const p = partsOf(isoDay, locale);
  return receiptStrings(locale).page.dayMonth(p.day, p.month);
}

/** "Dec 4, 2026" (or "4 dic 2026") from "2026-12-04" (or from a full ISO timestamp). */
export function dateInWords(iso: string, locale: Locale = DEFAULT_LOCALE): string {
  const p = partsOf(iso.slice(0, 10), locale);
  return receiptStrings(locale).page.fullDate(p.day, p.month, p.year);
}

/** "Jan 1 – Nov 13, 2026"; both years are written when the window crosses one. */
export function windowInWords(window: Receipt["window"], locale: Locale = DEFAULT_LOCALE): string {
  const from = partsOf(window.from, locale);
  const to = partsOf(window.to, locale);
  const isSameYear = from.year === to.year;
  const start = isSameYear ? dayInWords(window.from, locale) : dateInWords(window.from, locale);
  return `${start} – ${dateInWords(window.to, locale)}`;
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

/** An amount as printed. The number is the markdown file's `num`, so the page and the download print the same digits. */
export function amountText(a: ReceiptAmount, locale: Locale = DEFAULT_LOCALE): string {
  const t = receiptStrings(locale);
  const digits = num(Math.abs(a.value), locale);
  const sign = a.value < 0 ? "-" : "";
  switch (a.unit) {
    case "usd":
      return `${sign}${t.usd(digits)}`;
    case "sol":
      return `${num(a.value, locale)} SOL`;
    case "days":
      return t.page.days(a.value, num(a.value, locale));
    case "multiple":
      return `${num(a.value, locale)}×`;
    case "pct":
      return `${num(a.value, locale)}%`;
    case "share":
      return t.page.shareOf(num(a.value, locale));
    case "count":
      return num(a.value, locale);
  }
}

/** The label of an amount row with its token and date, when the row has them: "Best trade: days held · WIF · 2026-03-02". */
export function amountLabel(a: ReceiptAmount): string {
  return [a.label, a.token, a.date].filter((p): p is string => p !== undefined && p !== "").join(" · ");
}

export function seriesValueText(unit: Receipt["series"][number]["unit"], value: number, locale: Locale = DEFAULT_LOCALE): string {
  return unit === "usd" ? receiptStrings(locale).usd(num(value, locale)) : num(value, locale);
}
