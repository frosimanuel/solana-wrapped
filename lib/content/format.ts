// Number formats from docs/content/punchlines.md, "Placeholders and formats".
const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

function trimDecimal(value: number, digits: number): string {
  return value.toFixed(digits).replace(/\.0+$/, "");
}

/** Where whole dollars stop and K/M start. One rule for every dollar figure on screen, the share image included. */
export const MONEY_COMPACT_FROM = 100_000;

/**
 * Always positive: the template supplies the sign in words. One precision for the whole product: cents under $10,
 * whole dollars with separators under $100K (`$842`, `$5,245`), then one decimal in K or M (`$123.5K`, `$3.4M`).
 * Two figures compared on one screen never get different precisions.
 */
export function formatMoney(value: number): string {
  const v = Math.abs(value);
  if (v < 10) return `$${v.toFixed(2)}`;
  if (Math.round(v) < MONEY_COMPACT_FROM) return `$${Math.round(v).toLocaleString("en-US")}`;
  const k = Math.round(v / 100) / 10;
  if (k < 999.95) return `$${trimDecimal(k, 1)}K`;
  const m = Math.round(v / 100_000) / 10;
  return `$${trimDecimal(m, 1)}M`;
}

/** `1,284`; from 10,000 up `12.4K`. */
export function formatCount(value: number): string {
  const v = Math.round(value);
  if (v >= 10_000) return `${trimDecimal(Math.round(v / 100) / 10, 1)}K`;
  return v.toLocaleString("en-US");
}

/** `54%`. A fall short of 100% never rounds up to "100%": 99.6 reads `99%`, only a price at zero reads `100%`. */
export function formatDropPct(value: number): string {
  const rounded = Math.round(value);
  return `${value < 100 ? Math.min(rounded, 99) : rounded}%`;
}

/** `3.4x`; from 10 up `12x`. */
export function formatMultiple(value: number): string {
  if (value >= 10) return `${Math.round(value)}x`;
  return `${trimDecimal(Math.round(value * 10) / 10, 1)}x`;
}

/**
 * "a 12x" or "an 11x": the article follows how the number is said (an 8x, 80x, 800x, 11x, 18x, 11,000x), not how it
 * is written. `multiple` is the text `formatMultiple` returns.
 */
export function withArticle(multiple: string): string {
  const integerPart = multiple.replace(/[^\d.].*$/, "").split(".")[0] ?? "";
  const startsWithEight = integerPart.startsWith("8");
  const isElevenOrEighteen = (integerPart.length === 2 || integerPart.length === 5) && (integerPart.startsWith("11") || integerPart.startsWith("18"));
  return startsWithEight || isElevenOrEighteen ? `an ${multiple}` : `a ${multiple}`;
}

/** `less than a day`, `1 day`, `4 days`, `3 weeks` from 21 days up, `5 months` from 90 days up. */
export function formatDuration(days: number): string {
  const d = Math.max(0, Math.round(days));
  if (d === 0) return "less than a day";
  if (d >= 90) return `${Math.round(d / 30)} months`;
  if (d >= 21) return `${Math.floor(d / 7)} weeks`;
  return d === 1 ? "1 day" : `${d} days`;
}

/** `March 14` in UTC; the year is added only when it differs from the report period. */
export function formatDate(iso: string, periodYear: number): string {
  const date = new Date(iso);
  const month = MONTHS[date.getUTCMonth()] ?? "";
  const base = `${month} ${date.getUTCDate()}`;
  if (date.getUTCFullYear() === periodYear) return base;
  return `${base}, ${date.getUTCFullYear()}`;
}

/** `Nov 13`: three-letter month, for the one-line spots at 375px; same year rule as `formatDate`. */
export function formatDateShort(iso: string, periodYear: number): string {
  const date = new Date(iso);
  const month = (MONTHS[date.getUTCMonth()] ?? "").slice(0, 3);
  const base = `${month} ${date.getUTCDate()}`;
  if (date.getUTCFullYear() === periodYear) return base;
  return `${base}, ${date.getUTCFullYear()}`;
}

/** From a fraction (0.62 gives `62%`). */
export function formatPercent(fraction: number): string {
  return `${Math.round(fraction * 100)}%`;
}

/** Display truncation. The result is at most `max` characters, dots included. */
export function truncateDisplay(text: string, max: number): string {
  if (text.length <= max) return text;
  return `${text.slice(0, Math.max(0, max - 3))}...`;
}
