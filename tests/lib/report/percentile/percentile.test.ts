import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  describePercentile,
  loadSample,
  parseSample,
  percentileOf,
  rankAgainstSample,
  type PercentileSample,
} from "@/lib/report/percentile";

function sampleOf(n: number, method = "cg-wallet-trades"): PercentileSample {
  const arr = Array.from({ length: n }, (_, i) => i + 1);
  return {
    collectedAt: "2026-12-05T00:00:00Z",
    method,
    sampleSize: n,
    metrics: { trades: arr, distinctTokens: arr, volumeUsd: arr, deadTokenPct: null },
    sampleSetSha256: "0".repeat(64),
  };
}

describe("percentileOf (mid-rank)", () => {
  it("[1,2,2,3] for v=2 is 50", () => {
    expect(percentileOf([1, 2, 2, 3], 2)?.pct).toBe(50);
  });
  it("below all is 0, above all is 100, all equal is 50", () => {
    expect(percentileOf([5, 6, 7], 1)?.pct).toBe(0);
    expect(percentileOf([5, 6, 7], 99)?.pct).toBe(100);
    expect(percentileOf([4, 4, 4, 4], 4)?.pct).toBe(50);
  });
  it("an empty sample has no percentile", () => {
    expect(percentileOf([], 3)).toBeNull();
  });
  it("negative or NaN values throw", () => {
    expect(() => percentileOf([1], -1)).toThrow();
    expect(() => percentileOf([1], Number.NaN)).toThrow();
    expect(() => percentileOf([1], Number.POSITIVE_INFINITY)).toThrow();
  });
});

describe("describePercentile", () => {
  it("floors the percent", () => {
    const r = percentileOf([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 8.5);
    expect(r?.pct).toBe(80);
    expect(describePercentile(r!)).toBe("more than 80% of the 10 wallets we sampled");
    const r2 = percentileOf([1, 2, 3], 2.9);
    expect(describePercentile(r2!)).toBe("more than 66% of the 3 wallets we sampled");
  });
  it("above every sample value reads more than every one", () => {
    expect(describePercentile(percentileOf([1, 2, 3], 9)!)).toBe("more than every one of the 3 wallets we sampled");
  });
  it("below every value reads fewer than every one only when nobody ties", () => {
    expect(describePercentile(percentileOf([5, 6], 1)!)).toBe("fewer than every one of the 2 wallets we sampled");
  });
});

describe("sample schema, loader and ranking", () => {
  it("accepts a valid sample and rejects unsorted arrays or a bad hash", () => {
    expect(parseSample(sampleOf(3)).ok).toBe(true);
    const unsorted = { ...sampleOf(3), metrics: { ...sampleOf(3).metrics, trades: [3, 1, 2] } };
    expect(parseSample(unsorted).ok).toBe(false);
    expect(parseSample({ ...sampleOf(3), sampleSetSha256: "nope" }).ok).toBe(false);
    expect(parseSample({ ...sampleOf(3), sampleSize: 99 }).ok).toBe(false);
  });

  it("loads the committed placeholder: 20 values per metric, method placeholder", () => {
    const r = loadSample();
    expect(r.available).toBe(true);
    if (!r.available) return;
    expect(r.sample.method).toBe("placeholder");
    expect(r.sample.metrics.trades).toHaveLength(20);
    expect(r.sample.metrics.distinctTokens).toHaveLength(20);
    expect(r.sample.metrics.volumeUsd).toHaveLength(20);
    expect(r.sample.metrics.deadTokenPct).toHaveLength(20);
  });

  it("a missing or unparseable file is unavailable, with a reason and no number", () => {
    const missing = loadSample("data/does-not-exist.json");
    expect(missing.available).toBe(false);
    const bad = loadSample("package.json");
    expect(bad.available).toBe(false);
  });

  it("hides a metric below 100 sampled wallets unless the sample is the placeholder", () => {
    const small = rankAgainstSample(sampleOf(50), "trades", 10);
    expect(small.shown).toBe(false);
    const big = rankAgainstSample(sampleOf(120), "trades", 60);
    expect(big.shown).toBe(true);
    const placeholder = JSON.parse(readFileSync("data/percentile-sample.json", "utf8"));
    const ph = rankAgainstSample(parseSample(placeholder).ok ? (placeholder as PercentileSample) : sampleOf(1), "trades", 10);
    expect(ph.shown).toBe(true);
    if (ph.shown) expect(ph.placeholder).toBe(true);
  });

  it("a null metric hides only that line", () => {
    const s = sampleOf(120);
    expect(rankAgainstSample(s, "deadTokenPct", 10).shown).toBe(false);
    expect(rankAgainstSample(s, "volumeUsd", 10).shown).toBe(true);
  });
});
