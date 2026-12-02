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

/**
 * Offline refresh of a baked report's percentile section: a pure function of the fixture's own totals and the sample.
 * Returns a copy with the percentile section, `extras.percentileBars`, `extras.percentileCollectedAt` and the two
 * `percentile.*` metrics replaced. Nothing else changes (punchlines and bestMoment are NOT re-picked here).
 */
export function refreshPercentile(fixture: Json, sample: PercentileSample): Json {
  const sections = fixture.sections as Json[];
  const totals = sections.find((s) => s.kind === "totals");
  const old = sections.find((s) => s.kind === "percentile");
  if (totals === undefined || old === undefined) throw new Error("fixture has no totals or percentile section");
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
  if (best === null) throw new Error("sample ranks nothing for this fixture");

  const oldProvenance = asRecord(old.provenance, "percentile.provenance");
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
    sections: sections.map((s) => (s === old ? section : s)),
    extras: { ...extras, percentileBars: bars, percentileCollectedAt: sample.collectedAt.slice(0, 10) },
    metrics,
  };
}
