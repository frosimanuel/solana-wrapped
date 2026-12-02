// Number formats from docs/content/punchlines.md, "Placeholders and formats".
const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

function trimDecimal(value: number, digits: number): string {
  return value.toFixed(digits).replace(/\.0+$/, "");
}

/** Always positive: the template supplies the sign in words. `$842`, `$1.2K`, `$3.4M`; under $10 keeps cents. */
export function formatMoney(value: number): string {
  const v = Math.abs(value);
  if (v < 10) return `$${v.toFixed(2)}`;
  if (v < 999.5) return `$${Math.round(v).toLocaleString("en-US")}`;
  if (v < 999_500) {
    const k = v / 1000;
    const rounded = k < 10 ? Math.round(k * 10) / 10 : Math.round(k);
    if (rounded >= 1000) return "$1M";
    return `$${trimDecimal(rounded, k < 10 ? 1 : 0)}K`;
  }
  const m = v / 1_000_000;
  const rounded = m < 10 ? Math.round(m * 10) / 10 : Math.round(m);
  return `$${trimDecimal(rounded, m < 10 ? 1 : 0)}M`;
}

/** `1,284`; from 10,000 up `12.4K`. */
export function formatCount(value: number): string {
  const v = Math.round(value);
  if (v >= 10_000) return `${trimDecimal(Math.round(v / 100) / 10, 1)}K`;
  return v.toLocaleString("en-US");
}

/** `3.4x`; from 10 up `12x`. */
export function formatMultiple(value: number): string {
  if (value >= 10) return `${Math.round(value)}x`;
  return `${trimDecimal(Math.round(value * 10) / 10, 1)}x`;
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
