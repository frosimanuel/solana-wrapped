/**
 * One report, one story (data-consistency lane, Dec 9). Pure: no clock, no I/O, safe on the client.
 *
 * Two rules every screen and the share card read the same way:
 *
 * 1. "Most traded" means most swaps. The one ranking is `extras.topTokens` (swap count, the Top five screen). The top
 *    token is its strict leader, or none on a tie. `busiest.topToken` in reports baked before this lane was the year's
 *    top token by dollars, not the busiest day's, so it is never read; `busiest.dayTopToken` replaces it.
 * 2. A token whose death date precedes a trade this wallet made in it is not dead for this wallet. The rule stays
 *    "last day candle with $100+ volume" (lib/report/graveyard/death.ts), but the wallet's own swap after that day
 *    contradicts it, so the token leaves the graveyard instead of having its date moved: the same exclusion /autopsy
 *    applies ("death-date-before-a-wallet-trade", lib/autopsy/derive.ts). Judge pass Dec 15: mihao's DOOD (candle
 *    death May 3, sold ~$3.3K May 5) was listed as dead on May 5. The life span is counted from the wallet's first
 *    trade, so it is never negative.
 *
 * 3. SOL's year starts on the window's first day (January 1), never on a lookback candle from the year before: the
 *    pricing lookback fetches late-December SOL closes, and reports baked before this rule drew SOL from December 24.
 *    Such a report has weekly points only, so its year starts on the first one on or after January 1 (January 7, say);
 *    the SOL's year screen then names that day in its footnote and Method window (lib/slides/view-model.ts), so the
 *    from line, the % move and the window all read from the same date.
 *
 * The pipeline writes reports that already follow both rules (assemble.ts, pipeline.ts). `reconcileReport` applies them
 * to reports stored before, from the dates the report itself carries, so the baked fixtures read consistently without
 * a re-bake. On a report that already follows them it changes nothing.
 */
import type { ReportExtras, TokenRef } from "./extras-schema";
import { DEATH_SILENCE_DAYS } from "./graveyard/constants";
import { diffDays } from "./pricing/dates";
import type { Report, Slide } from "./types";

type TopTokenRow = NonNullable<ReportExtras["topTokens"]>[number];

/** The death rule as the Method drawer states it (lib/report/graveyard/status.ts, rule 2 above). */
export const GRAVEYARD_METHOD = "last day with $100+ volume; a token you traded after that day is not counted";

/** The strict leader by swap count; undefined on a tie for first or an empty list. */
export function mostTradedToken(topTokens: readonly TopTokenRow[] | undefined): TokenRef | undefined {
  const first = topTokens?.[0];
  if (first === undefined) return undefined;
  const second = topTokens?.[1];
  const isTie = second !== undefined && second.swaps === first.swaps;
  return isTie ? undefined : first.token;
}

function later(a: string, b: string): string {
  return a.slice(0, 10) >= b.slice(0, 10) ? a.slice(0, 10) : b.slice(0, 10);
}

/** Every day the report proves this wallet swapped `mint`, from the fields that carry a date and a token. */
export function walletTradeDays(extras: ReportExtras, mint: string): string[] {
  const days: string[] = [];
  const add = (token: TokenRef | undefined, ...dates: readonly (string | undefined)[]): void => {
    if (token?.mint !== mint) return;
    for (const d of dates) if (d !== undefined && d !== "") days.push(d.slice(0, 10));
  };
  for (const g of extras.graveyardDetails) if (g.mint === mint) days.push(g.firstTradedAt.slice(0, 10));
  for (const c of extras.counterfactuals) add(c.token, c.soldAt);
  add(extras.win?.token, extras.win?.boughtAt, extras.win?.soldAt);
  add(extras.loss?.token, extras.loss?.boughtAt, extras.loss?.soldAt);
  add(extras.firstSwap?.token, extras.firstSwap?.date);
  add(extras.lastSwap?.token, extras.lastSwap?.date);
  add(extras.holds?.longest.token, extras.holds?.longest.from, extras.holds?.longest.to);
  add(extras.busiest?.dayTopToken, extras.busiest?.date);
  return days;
}

/** True when the report proves the wallet traded `mint` on a day after `deathDate` (rule 2: not dead for this wallet). */
export function isTradedAfterDeath(extras: ReportExtras, mint: string, deathDate: string): boolean {
  const death = deathDate.slice(0, 10);
  return walletTradeDays(extras, mint).some((d) => d > death);
}

type TradeHalfExtras = NonNullable<ReportExtras["win"]> | NonNullable<ReportExtras["loss"]>;

/** A buy date after the sale date is a contradiction (R4-01): the buy date is dropped, never the sale. */
export function buyDateOf(half: Pick<TradeHalfExtras, "boughtAt" | "soldAt">): string | undefined {
  if (half.boughtAt === undefined || half.soldAt === undefined) return half.boughtAt;
  return half.boughtAt.slice(0, 10) > half.soldAt.slice(0, 10) ? undefined : half.boughtAt;
}

function blankImpossibleBuy<T extends TradeHalfExtras>(half: T | undefined): T | undefined {
  if (half === undefined) return undefined;
  const boughtAt = buyDateOf(half);
  if (boughtAt === half.boughtAt) return half;
  return { ...half, boughtAt, holdDays: 0 };
}

function reconcileTopToken(extras: ReportExtras): ReportExtras {
  // Reports from before Wave C have no swap ranking: their one top token contradicts nothing, so it stays.
  if (extras.topTokens === undefined) return extras;
  const top = mostTradedToken(extras.topTokens);
  const totals = { ...extras.totals, topToken: top };
  const busiest = extras.busiest === undefined ? undefined : { ...extras.busiest, topToken: undefined };
  return { ...extras, totals, busiest };
}

/**
 * Applies both rules (see the file comment). Idempotent. The graveyard section, `graveyardDetails` and the dodged
 * rows' `diedAt` move together, so every screen that names a death date names the same one.
 */
export function reconcileReport(report: Report): Report {
  const raw = report.extras;
  if (raw === undefined) return report;
  const extras = { ...reconcileTopToken(raw), win: blankImpossibleBuy(raw.win), loss: blankImpossibleBuy(raw.loss) };
  const asOf = report.generatedAt.slice(0, 10);
  const deaths = new Map<string, string>();
  const sections = report.sections.map((s): Slide => {
    if (s.kind !== "graveyard") return s;
    const tokens = s.tokens.flatMap((t) => {
      const death = t.deathDate.slice(0, 10);
      const isStillDead = diffDays(death, asOf) >= DEATH_SILENCE_DAYS;
      if (!isStillDead || isTradedAfterDeath(extras, t.mint, death)) return [];
      deaths.set(t.mint, death);
      return [{ ...t, deathDate: death }];
    });
    // An empty list stays: a judged graveyard with nothing dead is the "all still trading" screen, not a missing one.
    return { ...s, provenance: { ...s.provenance, method: GRAVEYARD_METHOD }, tokens };
  });
  const graveyardDetails = extras.graveyardDetails.flatMap((g) => {
    const death = deaths.get(g.mint);
    if (death === undefined) return [];
    return [{ ...g, livedDays: Math.max(0, diffDays(g.firstTradedAt, death)) }];
  });
  const counterfactuals = extras.counterfactuals.map((c) => {
    if (c.diedAt === undefined) return c;
    const graveDeath = c.token.mint === undefined ? undefined : deaths.get(c.token.mint);
    return { ...c, diedAt: later(graveDeath ?? c.diedAt, c.soldAt) };
  });
  const solYear = extras.solYear === undefined ? undefined : clipSolYear(extras.solYear);
  return { ...report, sections, extras: { ...extras, graveyardDetails, counterfactuals, solYear } };
}

/** The first day SOL's year may show (rule 3). */
export const SOL_YEAR_START = "2026-01-01";

type SolYearExtras = NonNullable<ReportExtras["solYear"]>;

/**
 * Rule 3 on a stored report: the start moves to the first drawn point on or after January 1 (a real daily close the
 * report carries), and a high or low dated before it is taken from the points left. Unchanged when already in window.
 */
export function clipSolYear(year: SolYearExtras): SolYearExtras | undefined {
  if (year.first.date >= SOL_YEAR_START) return year;
  const points = year.points.filter(([d]) => d >= SOL_YEAR_START);
  const start = points[0];
  if (start === undefined || points.length < 2) return undefined;
  const first = { date: start[0], usd: start[1] };
  const highest = points.reduce((best, p) => (p[1] > best[1] ? p : best), start);
  const lowest = points.reduce((best, p) => (p[1] < best[1] ? p : best), start);
  const high = year.high.date >= SOL_YEAR_START ? year.high : { date: highest[0], usd: highest[1] };
  const low = year.low.date >= SOL_YEAR_START ? year.low : { date: lowest[0], usd: lowest[1] };
  return { ...year, first, high, low, points };
}
