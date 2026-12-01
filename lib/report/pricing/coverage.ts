import type { Coverage, NotCountedEntry } from "./types";

export interface CoverageCollector {
  add(entry: NotCountedEntry): void;
  addFeeDayUnpriced(): void;
  build(feesUnknown: boolean): Coverage;
}

export function entry(partial: Partial<NotCountedEntry> & Pick<NotCountedEntry, "kind" | "reason">): NotCountedEntry {
  return { mint: null, signature: null, day: null, qty: null, proceedsUsd: null, ...partial };
}

export function createCoverageCollector(): CoverageCollector {
  const entries: NotCountedEntry[] = [];
  let feeDaysUnpriced = 0;
  return {
    add(e: NotCountedEntry): void {
      entries.push(e);
    },
    addFeeDayUnpriced(): void {
      feeDaysUnpriced += 1;
    },
    build(feesUnknown: boolean): Coverage {
      const count = (kind: NotCountedEntry["kind"]): number => entries.filter((e) => e.kind === kind).length;
      return {
        notCounted: entries,
        counts: {
          invalid: count("invalid-event"),
          duplicates: count("duplicate-signature"),
          unpricedSwaps: count("unpriced-swap"),
          noBasis: count("no-basis"),
          unpricedHoldings: count("unpriced-holding"),
          noPriceHistory: count("no-price-history"),
          feeDaysUnpriced: feeDaysUnpriced,
        },
        feesUnknown,
      };
    },
  };
}
