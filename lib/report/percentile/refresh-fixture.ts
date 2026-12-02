import { rankAgainstSample, type PercentileSample, type SampleMetricKey } from "./sample";

type Json = Record<string, unknown>;

type BarKey = "trades" | "volume" | "tokens";

const BARS: readonly (readonly [SampleMetricKey, BarKey, string])[] = [
  ["trades", "trades", "Trades"],
  ["volumeUsd", "volume", "Volume"],
  ["distinctTokens", "tokens", "Tokens traded"],
];

function asRecord(value: unknown, what: string): Json {
  const ok = typeof value === "object" && value !== null && !Array.isArray(value);
  if (!ok) throw new Error(`fixture is missing ${what}`);
  return value as Json;
}

function num(value: unknown, what: string): number {
  if (typeof value !== "number" || !Number.isFinite(value)) throw new Error(`fixture is missing ${what}`);
  return value;
}

const PERCENTILE_METRIC_KEYS = ["percentile.bestTopPct", "percentile.tokens.topPct"] as const;

/**
 * Offline refresh of a baked report's percentile section: a pure function of the fixture's own totals and the sample.
 * Returns a copy with the percentile section, `extras.percentileBars`, `extras.percentileCollectedAt` and the two
 * `percentile.*` metrics replaced. Nothing else changes (punchlines and bestMoment are NOT re-picked here).
 *
 * When the sample ranks nothing (fewer than MIN_SAMPLE_SIZE wallets, D-036) the report is brought to the same shape a
 * fresh report has: no percentile section, no bars, no collectedAt, no `percentile.*` metric. The section is created
 * again, with the totals section's provenance window, once a big enough sample ranks something.
 */
export function refreshPercentile(fixture: Json, sample: PercentileSample): Json {
  const sections = fixture.sections as Json[];
  const totals = sections.find((s) => s.kind === "totals");
  const old = sections.find((s) => s.kind === "percentile");
  if (totals === undefined) throw new Error("fixture has no totals section");
  const extras = asRecord(fixture.extras, "extras");
  const extraTotals = asRecord(extras.totals, "extras.totals");
  const values: Record<SampleMetricKey, number> = {
    trades: num(totals.tradeCount, "totals.tradeCount"),
    volumeUsd: num(extraTotals.volumeUsd, "extras.totals.volumeUsd"),
    distinctTokens: num(extraTotals.tokenCount, "extras.totals.tokenCount"),
    deadTokenPct: 0,
  };

  const bars: { key: BarKey; topPct: number }[] = [];
  let best: { label: string; pct: number; n: number } | null = null;
  for (const [metric, key, label] of BARS) {
    const r = rankAgainstSample(sample, metric, values[metric]);
    if (!r.shown) continue;
    bars.push({ key, topPct: Math.min(100, Math.max(1, Math.round(100 - r.pct))) });
    if (best === null || r.pct > best.pct) best = { label, pct: r.pct, n: r.n };
  }
  if (best === null) {
    const keptExtras: Json = { ...extras };
    delete keptExtras.percentileCollectedAt;
    const keptMetrics: Json = { ...asRecord(fixture.metrics, "metrics") };
    for (const key of PERCENTILE_METRIC_KEYS) delete keptMetrics[key];
    return {
      ...fixture,
      sections: sections.filter((s) => s.kind !== "percentile"),
      extras: { ...keptExtras, percentileBars: [] },
      metrics: keptMetrics,
    };
  }

  const oldProvenance = asRecord(old === undefined ? { ...asRecord(totals.provenance, "totals.provenance"), endpoint: "data/percentile-sample.json" } : old.provenance, "percentile.provenance");
  const section = {
    kind: "percentile",
    provenance: { ...oldProvenance, method: `ranked against ${best.n} wallets (${sample.method})` },
    metric: best.label,
    percentile: best.pct,
    sampleSize: Math.max(1, best.n),
    method: sample.method,
    placeholder: sample.method === "placeholder",
    hidden: false,
    collectedAt: sample.collectedAt,
  };
  const bestTop = Math.min(...bars.map((b) => b.topPct));
  const tokenBar = bars.find((b) => b.key === "tokens");
  const metrics: Json = { ...asRecord(fixture.metrics, "metrics"), "percentile.bestTopPct": bestTop };
  if (tokenBar !== undefined) metrics["percentile.tokens.topPct"] = tokenBar.topPct;

  return {
    ...fixture,
    sections: old === undefined ? [...sections, section] : sections.map((s) => (s === old ? section : s)),
    extras: { ...extras, percentileBars: bars, percentileCollectedAt: sample.collectedAt.slice(0, 10) },
    metrics,
  };
}
