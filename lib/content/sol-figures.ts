export interface SolFigures {
  readonly yours: number;
  readonly held: number;
  readonly diff: number;
  readonly cents: boolean;
}

/**
 * One precision for the three SOL figures (your result, held SOL, difference), so the rows subtract on screen:
 * cents when any of the three is under $10 in absolute value (a cents row next to a whole-dollar row is what made
 * "-$237" and "+$0.28" read as a $237 gap), whole dollars otherwise. The difference is computed from the
 * rounded values, never from the raw ones. Every place that shows the "you vs holding SOL" gap (slide rows,
 * punchline, share card) takes it from here, so they all show the same figure. Pure.
 */
export function roundSolFigures(yours: number, held: number): SolFigures {
  const rawDiff = yours - held;
  const hasSmallFigure = [yours, held, rawDiff].some((v) => Math.abs(v) < 10);
  const step = hasSmallFigure ? 100 : 1;
  const round = (v: number): number => Math.round(v * step) / step;
  const roundedYours = round(yours);
  const roundedHeld = round(held);
  return { yours: roundedYours, held: roundedHeld, diff: round(roundedYours - roundedHeld), cents: hasSmallFigure };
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
