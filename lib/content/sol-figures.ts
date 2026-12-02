import { formatMoney } from "@/lib/content/format";

/**
 * How the three SOL figures are written: `cents` ($237.66), `compact` ($5.2K, the usual money format) or `full`
 * (whole dollars with separators, $5,245), picked so that yours minus held equals the difference as printed.
 */
export type SolDisplay = "cents" | "compact" | "full";

export interface SolFigures {
  readonly yours: number;
  readonly held: number;
  readonly diff: number;
  readonly cents: boolean;
  readonly display: SolDisplay;
}

/** The number `formatMoney` prints for a whole-dollar value (it rounds to $0.1K under $10K, $1K under $1M, $0.1M under $10M). */
function compactValue(value: number): number {
  const sign = value < 0 ? -1 : 1;
  const v = Math.abs(value);
  if (v < 999.5) return sign * Math.round(v);
  if (v < 999_500) {
    const k = v / 1000;
    const rounded = k < 10 ? Math.round(k * 10) / 10 : Math.round(k);
    return sign * rounded * 1000;
  }
  const m = v / 1_000_000;
  const rounded = m < 10 ? Math.round(m * 10) / 10 : Math.round(m);
  return sign * rounded * 1_000_000;
}

/**
 * One precision for the three SOL figures (your result, held SOL, difference), so the rows subtract on screen:
 * - cents when any of the three is under $10 in absolute value (a cents row next to a whole-dollar row is what made
 *   "-$237" and "+$0.28" read as a $237 gap);
 * - otherwise the compact format ($5.2K) when the compact strings still satisfy yours - held = difference;
 * - otherwise whole dollars with separators ($5,245 / -$3,714 / +$8,959): compact rounding broke the sum
 *   ($5.2K and -$3.7K next to $9K), so every row steps up one precision together.
 * The difference is computed from the rounded values, never from the raw ones. Only the precision changes, never the
 * amount. Every place that shows the "you vs holding SOL" gap (slide rows, punchline, share card) takes it from
 * here, so they all show the same figure. Pure.
 */
export function roundSolFigures(yours: number, held: number): SolFigures {
  const rawDiff = yours - held;
  const hasSmallFigure = [yours, held, rawDiff].some((v) => Math.abs(v) < 10);
  const step = hasSmallFigure ? 100 : 1;
  const round = (v: number): number => Math.round(v * step) / step;
  const roundedYours = round(yours);
  const roundedHeld = round(held);
  const diff = round(roundedYours - roundedHeld);
  if (hasSmallFigure) return { yours: roundedYours, held: roundedHeld, diff, cents: true, display: "cents" };
  const compactSums = compactValue(roundedYours) - compactValue(roundedHeld) === compactValue(diff);
  const display: SolDisplay = compactSums ? "compact" : "full";
  return { yours: roundedYours, held: roundedHeld, diff, cents: false, display };
}

const SOL_TIE_ABSOLUTE_USD = 25;
const SOL_TIE_RELATIVE = 0.05;

/**
 * The slide and the share card call "you vs SOL" a tie by this one rule: the rounded gap shows as zero, or the two
 * results went the same direction and the gap is under $25 or under 5% of your result.
 */
export function isSolTie(yours: number, held: number): boolean {
  const figures = roundSolFigures(yours, held);
  const gap = Math.abs(figures.diff);
  const sameDirection = (yours >= 0) === (held >= 0);
  const isSmallGap = gap < SOL_TIE_ABSOLUTE_USD || gap < Math.abs(yours) * SOL_TIE_RELATIVE;
  const isShownZero = figures.diff === 0;
  return (isSmallGap && sameDirection) || isShownZero;
}

/**
 * One dollar string for a SOL figure in the display mode of roundSolFigures. The slide rows and the `{vsSol}`
 * punchline field both come through here.
 */
export function formatSolMoney(value: number, display: SolDisplay): string {
  if (display === "compact") return formatMoney(value);
  if (display === "full") return `$${Math.abs(Math.round(value)).toLocaleString("en-US")}`;
  return `$${Math.abs(value).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

/** The gap between your result and held SOL as the slide's Difference row prints it (always positive). */
export function formatSolGap(yours: number, held: number): string {
  const figures = roundSolFigures(yours, held);
  return formatSolMoney(Math.abs(figures.diff), figures.display);
}
