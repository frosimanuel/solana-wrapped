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

  for (const slide of report.sections) {
    if (slide.kind === "totals") {
      tradeCount = slide.tradeCount;
      realizedPnlUsd = slide.realizedPnlUsd;
    } else if (slide.kind === "graveyard") {
      graveyardCount = slide.tokens.length;
      symbols = slide.tokens.slice(0, MAX_SYMBOLS).map((t) => sanitizeLabel(t.symbol));
    } else if (slide.kind === "percentile") {
      percentile = { metric: slide.metric, percentile: slide.percentile, sampleSize: slide.sampleSize };
    } else if (counterfactual === undefined) {
      counterfactual = { peakMultiple: slide.peakMultiple, soldAt: slide.soldAt };
    }
  }

  return {
    address: report.address,
    year: report.year,
    generatedAt: report.generatedAt,
    ...(tradeCount === undefined ? {} : { tradeCount }),
    ...(realizedPnlUsd === undefined ? {} : { realizedPnlUsd }),
    graveyard: { count: graveyardCount, symbols },
    ...(percentile === undefined ? {} : { percentile }),
    ...(counterfactual === undefined ? {} : { counterfactual }),
    createdAt: now,
  };
}
