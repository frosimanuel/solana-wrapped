export interface PercentileResult {
  /** Mid-rank percentile in [0, 100]. */
  readonly pct: number;
  readonly below: number;
  readonly equal: number;
  readonly n: number;
}

function lowerBound(sorted: readonly number[], v: number): number {
  let lo = 0;
  let hi = sorted.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (sorted[mid]! < v) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

function upperBound(sorted: readonly number[], v: number): number {
  let lo = 0;
  let hi = sorted.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (sorted[mid]! <= v) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

/**
 * pct(v) = 100 * (count(x < v) + 0.5 * count(x == v)) / N over a sample sorted ascending.
 * Returns null for an empty sample; throws when v is not a finite number >= 0.
 */
export function percentileOf(sorted: readonly number[], v: number): PercentileResult | null {
  const isValid = Number.isFinite(v) && v >= 0;
  if (!isValid) throw new Error(`percentileOf: value must be a finite number >= 0, got ${String(v)}`);
  const n = sorted.length;
  if (n === 0) return null;
  const below = lowerBound(sorted, v);
  const equal = upperBound(sorted, v) - below;
  const pct = (100 * (below + 0.5 * equal)) / n;
  return { pct, below, equal, n };
}

/** "more than X% of the N wallets we sampled" (spec 4.2). No "top X%" form. */
export function describePercentile(r: PercentileResult): string {
  const aboveEvery = r.below === r.n;
  if (aboveEvery) return `more than every one of the ${r.n} wallets we sampled`;
  const belowEvery = r.below === 0 && r.equal === 0;
  if (belowEvery) return `fewer than every one of the ${r.n} wallets we sampled`;
  return `more than ${Math.floor(r.pct)}% of the ${r.n} wallets we sampled`;
}
