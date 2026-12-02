import "server-only";
import { sanitizeLabel } from "@/lib/report/sanitize";
import type { Report } from "@/lib/report/types";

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
  readonly createdAt: number;
}

const MAX_SYMBOLS = 3;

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
        percentileMethod = slide.method ?? null;
      }
    } else if (counterfactual === undefined) {
      counterfactual = { peakMultiple: slide.peakMultiple, soldAt: slide.soldAt };
    }
  }

  const top = report.extras?.totals.topToken;
  const topToken = top?.mint === undefined ? null : { symbol: sanitizeLabel(top.symbol), mint: top.mint };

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
    createdAt: now,
  };
}
