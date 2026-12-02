import "server-only";
import { sanitizeLabel } from "@/lib/report/sanitize";
import type { Report } from "@/lib/report/types";

/** The moments the share card can lead with (lib/card/model.ts picks one). All optional: a thin report has few. */
export interface ShareMoments {
  /** The priced sell-then-climb with the biggest ratio. */
  readonly missed?: { readonly symbol: string; readonly multiple: number; readonly soldAt: string; readonly missedUsd?: number };
  /** The priced sell-then-fall with the biggest saving. */
  readonly dodged?: {
    readonly symbol: string;
    readonly soldAt: string;
    readonly dropPct?: number;
    readonly savedUsd?: number;
    readonly died: boolean;
  };
  readonly win?: { readonly symbol: string; readonly multiple: number; readonly profitUsd: number; readonly soldAt?: string };
  /** Your result against holding SOL over the same window (extras.solStory). */
  readonly sol?: { readonly yourResultUsd: number; readonly holdSolResultUsd: number };
}

export interface SharePayload {
  readonly address: string;
  readonly year: 2026;
  readonly generatedAt: string;
  readonly tradeCount?: number;
  readonly realizedPnlUsd?: number;
  readonly graveyard: { readonly count: number; readonly symbols: readonly string[] };
  readonly percentile?: { readonly metric: string; readonly percentile: number; readonly sampleSize: number };
  readonly counterfactual?: { readonly peakMultiple: number; readonly soldAt: string };
  /** Text of the best-moment punchline, the same one the slides show. */
  readonly bestMoment: string | null;
  /** The percentile sample's method ("placeholder" or the real one). Null when no percentile is shared. */
  readonly percentileMethod: string | null;
  readonly topToken: { readonly symbol: string; readonly mint: string } | null;
  readonly moments?: ShareMoments;
  readonly createdAt: number;
}

const MAX_SYMBOLS = 3;

function buildMoments(report: Report): ShareMoments | undefined {
  const extras = report.extras;
  if (extras === undefined) return undefined;
  let missed: ShareMoments["missed"];
  let dodged: ShareMoments["dodged"];
  let bestSaved = -1;
  for (const cf of extras.counterfactuals) {
    if (!cf.priced) continue;
    if (cf.kind === "missed" && cf.multiple !== undefined && (missed === undefined || cf.multiple > missed.multiple)) {
      missed = {
        symbol: sanitizeLabel(cf.token.symbol),
        multiple: cf.multiple,
        soldAt: cf.soldAt,
        ...(cf.missedUsd === undefined ? {} : { missedUsd: cf.missedUsd }),
      };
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
      };
    }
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

/** Derived only from the finished report held server-side; the client supplies nothing but the job id. */
export function buildSharePayload(report: Report, now: number): SharePayload {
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
  const topToken = top?.mint === undefined ? null : { symbol: sanitizeLabel(top.symbol), mint: top.mint };

  const moments = buildMoments(report);

  return {
    address: report.address,
    year: report.year,
    generatedAt: report.generatedAt,
    ...(tradeCount === undefined ? {} : { tradeCount }),
    ...(realizedPnlUsd === undefined ? {} : { realizedPnlUsd }),
    graveyard: { count: graveyardCount, symbols },
    ...(percentile === undefined ? {} : { percentile }),
    ...(counterfactual === undefined ? {} : { counterfactual }),
    bestMoment: report.bestMoment?.text ?? null,
    percentileMethod,
    topToken,
    ...(moments === undefined ? {} : { moments }),
    createdAt: now,
  };
}
