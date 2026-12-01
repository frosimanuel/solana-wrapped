// Registry of the dotted metric keys that `docs/content/punchlines.md` uses in its `when (expr)` column.
// 39 keys found with the parser in tests/lib/report/metrics-keys.test.ts (same extraction as the test).
// Each key names the module that produces it; `TODO(wiring)` means no module in this lane produces it yet.

export interface SlideMetrics {
  // totals (lib/report/totals computeTotals)
  "totals.swaps": number; // totals: tradesCount
  "totals.volumeUsd": number; // totals: volume.usd
  "totals.activeDays": number; // totals: activeDays
  "busiest.swaps": number; // totals: busiestDay.count
  // streaks (lib/report/totals computeTotals().streaks)
  "streaks.longestDays": number; // totals: streaks.longestStreak.days
  "streaks.longestGapDays": number; // totals: streaks.longestBreak.days
  "streaks.nightShare": number; // totals: streaks.nightShare (0..1, NIGHT_WINDOW_UTC)
  "streaks.returnedAfterGap": boolean; // TODO(wiring): definition not in the spec; derive from streaks.longestBreak and lastTrade
  // graveyard (lib/report/graveyard)
  "graveyard.deadCount": number; // graveyard: deadTokenPercent().count
  "graveyard.deadShare": number; // graveyard: deadTokenPercent().percent / 100 (wiring converts)
  "graveyard.touched": number; // graveyard: deadTokenPercent().judged is judged tokens; "ever held" count is TODO(wiring)
  "graveyard.longestLifeDays": number; // TODO(wiring): first to last qualifying candle of dead tokens, needs candle spans per dead token
  "graveyard.shortestLifeDays": number; // TODO(wiring): same as longestLifeDays
  // percentile (lib/report/percentile rankAgainstSample)
  "percentile.bestTopPct": number; // TODO(wiring): 100 - max pct over shown metrics; spec 4.2 forbids "top X%" wording, punchlines still use topPct
  "percentile.tokens.topPct": number; // TODO(wiring): 100 - pct of distinctTokens
  // fees and airdrops (lib/report/totals computeTotals)
  "fees.usd": number; // TODO(wiring): totals.feesSol x SOL/USD price (pricing lane)
  "fees.tipsUsd": number; // TODO(wiring): totals.tipsSol x SOL/USD price (pricing lane)
  "fees.failedCount": number; // TODO(wiring): count of kind "failed" events; not exposed by computeTotals yet
  "airdrops.count": number; // totals: airdropsCount
  "airdrops.valueUsd": number; // TODO(wiring): pricing lane
  // pump.fun (no module yet)
  "pumpfun.graduatedCount": number; // TODO(wiring): Helius stage / token info launchpad_details
  "pumpswap.tokenCount": number; // TODO(wiring): Helius stage
  // pnl, win, loss (pricing-engine lane)
  "pnl.totalUsd": number; // TODO(wiring): pricing-engine lane
  "pnl.unrealizedShare": number; // TODO(wiring): pricing-engine lane
  "pnl.vsSolUsd": number; // TODO(wiring): pricing-engine lane
  "win.usd": number; // TODO(wiring): pricing-engine lane
  "win.multiple": number; // TODO(wiring): pricing-engine lane
  "win.holdDays": number; // TODO(wiring): pricing-engine lane
  "loss.exists": boolean; // TODO(wiring): pricing-engine lane
  "loss.usd": number; // TODO(wiring): pricing-engine lane
  // counterfactual (pricing-engine lane)
  "counterfactual.avoidedUsd": number; // TODO(wiring): pricing-engine lane
  "counterfactual.daysEarly": number; // TODO(wiring): pricing-engine lane
  "counterfactual.dumpPct": number; // TODO(wiring): pricing-engine lane
  "counterfactual.missedUsd": number; // TODO(wiring): pricing-engine lane
  "counterfactual.multiple": number; // TODO(wiring): pricing-engine lane
  "counterfactual.postSaleDropPct": number; // TODO(wiring): pricing-engine lane
  "counterfactual.sellCount": number; // TODO(wiring): pricing-engine lane
  "counterfactual.sellMultipleOfPeak": number; // TODO(wiring): pricing-engine lane
  "counterfactual.sellToPeakDays": number; // TODO(wiring): pricing-engine lane
}

export type SlideMetricKey = keyof SlideMetrics;

const KEY_RECORD: { readonly [K in SlideMetricKey]: true } = {
  "totals.swaps": true,
  "totals.volumeUsd": true,
  "totals.activeDays": true,
  "busiest.swaps": true,
  "streaks.longestDays": true,
  "streaks.longestGapDays": true,
  "streaks.nightShare": true,
  "streaks.returnedAfterGap": true,
  "graveyard.deadCount": true,
  "graveyard.deadShare": true,
  "graveyard.touched": true,
  "graveyard.longestLifeDays": true,
  "graveyard.shortestLifeDays": true,
  "percentile.bestTopPct": true,
  "percentile.tokens.topPct": true,
  "fees.usd": true,
  "fees.tipsUsd": true,
  "fees.failedCount": true,
  "airdrops.count": true,
  "airdrops.valueUsd": true,
  "pumpfun.graduatedCount": true,
  "pumpswap.tokenCount": true,
  "pnl.totalUsd": true,
  "pnl.unrealizedShare": true,
  "pnl.vsSolUsd": true,
  "win.usd": true,
  "win.multiple": true,
  "win.holdDays": true,
  "loss.exists": true,
  "loss.usd": true,
  "counterfactual.avoidedUsd": true,
  "counterfactual.daysEarly": true,
  "counterfactual.dumpPct": true,
  "counterfactual.missedUsd": true,
  "counterfactual.multiple": true,
  "counterfactual.postSaleDropPct": true,
  "counterfactual.sellCount": true,
  "counterfactual.sellMultipleOfPeak": true,
  "counterfactual.sellToPeakDays": true,
};

/** Every key of SlideMetrics; the record above makes the compiler fail if one is missing or extra. */
export const SLIDE_METRIC_KEYS: readonly SlideMetricKey[] = Object.keys(KEY_RECORD) as SlideMetricKey[];
