import type { Report } from "@/lib/report/types";
import { availableFrom, type DeckFacts } from "@/lib/slides/deck-shape";

/** Facts for the selector, derived from a real fixture report the same way the view-model derives them. */
export function factsFromReport(report: Report): DeckFacts {
  const totals = report.sections.find((s) => s.kind === "totals");
  const graveyard = report.sections.find((s) => s.kind === "graveyard");
  const extras = report.extras;
  const tradeCount = totals?.kind === "totals" ? totals.tradeCount : 0;
  const tokenCount = extras?.totals.tokenCount ?? null;
  const deadCount = graveyard?.kind === "graveyard" ? graveyard.tokens.length : null;
  const available = availableFrom(extras, {
    tradeCount,
    hasBestOrWorst: extras?.win !== undefined || extras?.loss !== undefined,
    deadCount,
    hasPercentile: false,
    hasCounterfactual: (extras?.counterfactuals ?? []).some((c) => c.priced),
  });
  return {
    tradeCount,
    activeDays: extras?.totals.activeDays ?? null,
    tokenCount,
    deadCount,
    checkedCount: tokenCount === null ? null : Math.min(tokenCount, 25),
    unrealizedShare: extras?.pnlUnrealizedShare ?? null,
    hasRealizedWin: extras?.win?.realized === true,
    available,
  };
}
