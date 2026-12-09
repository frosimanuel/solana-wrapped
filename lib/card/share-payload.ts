import { heldMintsOf, pickArchetype, type ArchetypeId } from "@/lib/slides/archetype";
import { reconcileReport } from "@/lib/report/consistency";
import { sanitizeLabel } from "@/lib/report/sanitize";
import { topTokenLabelFor } from "@/lib/slides/copy";
import type { Report } from "@/lib/report/types";

/** The moments the share card can lead with (lib/card/model.ts picks one). All optional: a thin report has few. */
export interface ShareMoments {
  /**
   * The priced sell-then-climb with the most dollars left behind: the same sale the what-if slide leads with (D-037).
   * `split` is true when the same token was also sold on other days, so the card says "the part you sold".
   */
  readonly missed?: {
    readonly symbol: string;
    readonly multiple: number;
    readonly soldAt: string;
    readonly missedUsd?: number;
    readonly split?: boolean;
  };
  /** The priced sell-then-fall with the biggest saving. */
  readonly dodged?: {
    readonly symbol: string;
    readonly soldAt: string;
    readonly dropPct?: number;
    readonly savedUsd?: number;
    readonly died: boolean;
    /** The death date (never before the sale, lib/report/consistency.ts). Absent on shares stored before Dec 9. */
    readonly diedAt?: string;
  };
  readonly win?: { readonly symbol: string; readonly multiple: number; readonly profitUsd: number; readonly soldAt?: string };
  /** Your result against holding SOL over the same window (extras.solStory). */
  readonly sol?: { readonly yourResultUsd: number; readonly holdSolResultUsd: number };
}

/**
 * The archetype the card slide shows (D-049), frozen at share time so the image says what the slide said. Absent on
 * shares stored before it existed: the poster then leads with its headline instead (never a guessed archetype).
 */
export interface ShareArchetype {
  readonly id: ArchetypeId;
  readonly title: string;
}

export interface SharePayload {
  readonly address: string;
  readonly year: 2026;
  readonly generatedAt: string;
  readonly tradeCount?: number;
  /** Sold-only profit. Kept for share links stored before `resultUsd` existed; new payloads carry both. */
  readonly realizedPnlUsd?: number;
  /** The card slide's result: sold plus still held (`extras.pnlTotalUsd`), else the realized figure. */
  readonly resultUsd?: number;
  readonly graveyard: { readonly count: number; readonly symbols: readonly string[] };
  readonly percentile?: { readonly metric: string; readonly percentile: number; readonly sampleSize: number };
  readonly counterfactual?: { readonly peakMultiple: number; readonly soldAt: string };
  /** History cap reached: the report covers January 1 to this day (ISO date). Absent for a complete report. */
  readonly truncatedAt?: string;
  /** Text of the best-moment punchline, the same one the slides show. */
  readonly bestMoment: string | null;
  /** The percentile sample's method ("placeholder" or the real one). Null when no percentile is shared. */
  readonly percentileMethod: string | null;
  /**
   * The swap-count leader (lib/report/consistency.ts) and its label ("Most swaps", or "Only token" for a one-token
   * year). Shares stored before Dec 9 have no label: theirs was the top by dollars, shown as "Top token".
   */
  readonly topToken: { readonly symbol: string; readonly mint: string; readonly label?: string } | null;
  readonly archetype?: ShareArchetype;
  readonly moments?: ShareMoments;
  readonly createdAt: number;
}

const MAX_SYMBOLS = 3;
/** Same cap as the view model's graveyard denominator (lib/slides/view-model.ts GRAVEYARD_TOKEN_CAP). */
const GRAVEYARD_TOKEN_CAP = 25;

/** The same inputs the view model hands pickArchetype for the card slide; a parity test pins the two together. */
function buildArchetype(report: Report, tradeCount: number | undefined): ShareArchetype | undefined {
  // No totals section is a zero-activity report: the slide has no card data, so there is nothing to name.
  if (tradeCount === undefined || tradeCount === 0) return undefined;
  const extras = report.extras;
  const graveyard = report.sections.find((s) => s.kind === "graveyard");
  const tokenCount = extras?.totals.tokenCount ?? null;
  const w = extras?.win;
  const picked = pickArchetype({
    tradeCount,
    activeDays: extras?.totals.activeDays ?? null,
    tokenCount,
    deadCount: graveyard === undefined ? null : graveyard.tokens.length,
    checkedCount: tokenCount === null ? null : Math.min(tokenCount, GRAVEYARD_TOKEN_CAP),
    win: w ? { token: w.token, realized: w.realized, holdDays: w.holdDays, multiple: w.multiple } : null,
    counterfactuals: extras?.counterfactuals ?? [],
    heldMints: heldMintsOf(extras),
  });
  return { id: picked.id, title: picked.title };
}

function buildMoments(report: Report): ShareMoments | undefined {
  const extras = report.extras;
  if (extras === undefined) return undefined;
  let missed: ShareMoments["missed"];
  let dodged: ShareMoments["dodged"];
  let bestSaved = -1;
  let bestMissedUsd = -1;
  let missedCf: (typeof extras.counterfactuals)[number] | undefined;
  for (const cf of extras.counterfactuals) {
    if (!cf.priced) continue;
    // Same pick as the what-if slide (pickCounterfactuals): the sale with the most dollars left behind.
    if (cf.kind === "missed" && cf.missedUsd !== undefined && cf.missedUsd > bestMissedUsd) {
      bestMissedUsd = cf.missedUsd;
      missedCf = cf;
    }
    const saved = cf.savedUsd ?? 0;
    if (cf.kind === "dodged" && saved > bestSaved) {
      bestSaved = saved;
      dodged = {
        symbol: sanitizeLabel(cf.token.symbol),
        soldAt: cf.soldAt,
        ...(cf.dropPct === undefined ? {} : { dropPct: cf.dropPct }),
        ...(cf.savedUsd === undefined ? {} : { savedUsd: cf.savedUsd }),
        died: cf.diedAt !== undefined,
        ...(cf.diedAt === undefined ? {} : { diedAt: cf.diedAt }),
      };
    }
  }
  if (missedCf !== undefined && missedCf.multiple !== undefined) {
    const chosen = missedCf;
    const isSameToken = (other: typeof chosen): boolean => (chosen.token.mint === undefined ? other.token.symbol === chosen.token.symbol : other.token.mint === chosen.token.mint);
    const isSplit = extras.counterfactuals.some((other) => other.kind === "missed" && other.priced && isSameToken(other) && other.soldAt.slice(0, 10) !== chosen.soldAt.slice(0, 10));
    missed = {
      symbol: sanitizeLabel(chosen.token.symbol),
      multiple: chosen.multiple ?? 0,
      soldAt: chosen.soldAt,
      missedUsd: chosen.missedUsd,
      ...(isSplit ? { split: true } : {}),
    };
  }
  const win = extras.win?.realized === true ? extras.win : undefined;
  const moments: ShareMoments = {
    ...(missed === undefined ? {} : { missed }),
    ...(dodged === undefined ? {} : { dodged }),
    ...(win === undefined
      ? {}
      : {
          win: {
            symbol: sanitizeLabel(win.token.symbol),
            multiple: win.multiple,
            profitUsd: win.profitUsd,
            ...(win.soldAt === undefined ? {} : { soldAt: win.soldAt }),
          },
        }),
    ...(extras.solStory === undefined
      ? {}
      : { sol: { yourResultUsd: extras.solStory.yourResultUsd, holdSolResultUsd: extras.solStory.holdSolResultUsd } }),
  };
  return Object.keys(moments).length === 0 ? undefined : moments;
}

/**
 * Derived only from the finished report held server-side; the client supplies nothing but the job id. Pure, with no
 * secrets and no I/O, so it is not `server-only`: the card slide builds the same model from the report it already
 * holds, which is what keeps the slide and the image saying one thing (D-042).
 */
export function buildSharePayload(reportArg: Report, now: number): SharePayload {
  // The same reconciled report the slides read, so the card and the deck name one top token and one death date.
  const report = reconcileReport(reportArg);
  let tradeCount: number | undefined;
  let realizedPnlUsd: number | undefined;
  let graveyardCount = 0;
  let symbols: string[] = [];
  let percentile: SharePayload["percentile"];
  let counterfactual: SharePayload["counterfactual"];
  let percentileMethod: string | null = null;

  for (const slide of report.sections) {
    if (slide.kind === "totals") {
      tradeCount = slide.tradeCount;
      realizedPnlUsd = slide.realizedPnlUsd;
    } else if (slide.kind === "graveyard") {
      graveyardCount = slide.tokens.length;
      symbols = slide.tokens.slice(0, MAX_SYMBOLS).map((t) => sanitizeLabel(t.symbol));
    } else if (slide.kind === "percentile") {
      // A hidden percentile (placeholder sample in production) is never shared.
      if (slide.hidden !== true) {
        percentile = { metric: slide.metric, percentile: slide.percentile, sampleSize: slide.sampleSize };
        percentileMethod = slide.method ?? (slide.placeholder === true ? "placeholder" : null);
      }
    } else if (counterfactual === undefined) {
      counterfactual = { peakMultiple: slide.peakMultiple, soldAt: slide.soldAt };
    }
  }

  const top = report.extras?.totals.topToken;
  const tokenCount = report.extras?.totals.tokenCount ?? 0;
  const topToken = top?.mint === undefined ? null : { symbol: sanitizeLabel(top.symbol), mint: top.mint, label: topTokenLabelFor(tokenCount) };

  const moments = buildMoments(report);
  const archetype = buildArchetype(report, tradeCount);
  // The card slide shows this figure (view-model: `extras.pnlTotalUsd ?? totals.realizedPnlUsd`), so the image does too.
  const resultUsd = report.extras?.pnlTotalUsd ?? realizedPnlUsd;

  return {
    address: report.address,
    year: report.year,
    generatedAt: report.generatedAt,
    ...(tradeCount === undefined ? {} : { tradeCount }),
    ...(realizedPnlUsd === undefined ? {} : { realizedPnlUsd }),
    ...(resultUsd === undefined ? {} : { resultUsd }),
    graveyard: { count: graveyardCount, symbols },
    ...(percentile === undefined ? {} : { percentile }),
    ...(counterfactual === undefined ? {} : { counterfactual }),
    ...(report.extras?.coverage?.truncatedAt === undefined ? {} : { truncatedAt: report.extras.coverage.truncatedAt }),
    bestMoment: report.bestMoment?.text ?? null,
    percentileMethod,
    topToken,
    ...(archetype === undefined ? {} : { archetype }),
    ...(moments === undefined ? {} : { moments }),
    createdAt: now,
  };
}
