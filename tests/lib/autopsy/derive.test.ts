import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { deriveTokenDeaths, judgeCandles, type CandleFixture, type DeriveInput } from "@/lib/autopsy/derive";
import { loadAutopsyInputs } from "@/lib/autopsy/load";
import { tokenDeathsSchema } from "@/lib/autopsy/schema";
import { DEATH_VOLUME_USD } from "@/lib/report/graveyard/constants";
import type { Candle } from "@/lib/report/graveyard/types";

const ROOT = path.resolve(__dirname, "../../..");
const GENERATED_AT = "2026-12-14T00:00:00.000Z";
const input = loadAutopsyInputs(ROOT, GENERATED_AT);
const dataset = deriveTokenDeaths(input);
const byMint = new Map(dataset.tokens.map((t) => [t.mint, t]));

const ART = "J1cnn2hiyNiPLwxUeNe64AZb5prG62W1gyv85nv9zvMM";
const UBERCAT = "G14DVXfTwWgb3iHNi1225TZytasEve9hM9CtvQnvFT3w";
const HOMELESS = "BNs4XQRzJcMC1pqhKKjfsJrmFXHXoWhaGo2D1DJGpump";
const WIF = "EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm";
const DOOD = "4pzuXZwn4N2oGzrjnTv57FkD31eSqwnhx4w96uH1pump";

function day(iso: string): number {
  return Date.parse(`${iso}T00:00:00Z`) / 1000;
}

function candleFixture(mint: string, candles: readonly Candle[], capturedOn = "2026-12-01"): CandleFixture {
  return {
    file: `fixtures/test/${mint}.json`,
    capturedOn,
    response: { data: { attributes: { ohlcv_list: candles } }, meta: { base: { address: mint, symbol: "T", name: "Test" } } },
  };
}

function only(fixtures: readonly CandleFixture[]): DeriveInput {
  return { generatedAt: GENERATED_AT, candleFixtures: fixtures, reportFixtures: [], syntheticDemoMints: [] };
}

describe("token-deaths v1: the committed file", () => {
  it("is exactly what the committed fixtures derive (run pnpm autopsy:build after a fixture change)", () => {
    const committed = tokenDeathsSchema.parse(JSON.parse(readFileSync(path.join(ROOT, "public/data/token-deaths.v1.json"), "utf8")));
    expect({ ...committed, generatedAt: GENERATED_AT }).toEqual(tokenDeathsSchema.parse(dataset));
  });

  it("ships a JSON Schema next to it", () => {
    const schema = JSON.parse(readFileSync(path.join(ROOT, "public/data/token-deaths.v1.schema.json"), "utf8")) as Record<string, unknown>;
    expect(schema.$id).toBe("token-deaths.v1.schema.json");
    expect(schema.type).toBe("object");
  });

  it("states the repo's rule and records zero provider calls", () => {
    expect(dataset.rule.volumeThresholdUsd).toBe(DEATH_VOLUME_USD);
    expect(dataset.rule.silenceDays).toBe(30);
    expect(dataset.source.providerCalls).toBe(0);
    expect(dataset.source.demoWallets).toBe(4);
  });
});

describe("token-deaths v1: observed, never inferred", () => {
  it("re-running the rule on committed candles gives the same date the Dec 4 bake recorded (Art, ÜBERCAT)", () => {
    expect(byMint.get(ART)).toMatchObject({ evidence: "candles", lastTradingDay: "2026-10-03", observedIn: 1, name: "Artcoin" });
    expect(byMint.get(UBERCAT)).toMatchObject({ evidence: "candles", lastTradingDay: "2026-10-03", observedIn: 1 });
  });

  it("leaves out a token a demo wallet traded after its candle death date, and counts it", () => {
    expect(byMint.has(DOOD)).toBe(false);
    expect(dataset.excluded.find((e) => e.reason === "death-date-before-a-wallet-trade")).toEqual({
      reason: "death-date-before-a-wallet-trade",
      count: 1,
      mints: [DOOD],
    });
  });

  it("no published date sits before a day a demo wallet is proven to have traded the token", () => {
    for (const t of dataset.tokens) expect(t.firstSeenDay <= t.lastTradingDay).toBe(true);
  });

  it("never publishes the synthetic demo deck tokens", () => {
    const synthetic = dataset.excluded.find((e) => e.reason === "synthetic-demo-token");
    expect(synthetic?.count).toBe(3);
    expect(dataset.tokens.some((t) => t.mint.startsWith("DemoMint"))).toBe(false);
  });

  it("judges as of the capture day: WIF is alive, HOMELESS died on its last $100 day (2026-01-17), not its last candle", () => {
    expect(byMint.has(WIF)).toBe(false);
    expect(dataset.excluded.find((e) => e.reason === "not-dead-as-of-capture")?.mints).toEqual([WIF]);
    expect(byMint.get(HOMELESS)).toMatchObject({ lastTradingDay: "2026-01-17", firstSeenDay: "2025-09-14", daysLived: 125, observedIn: 0 });
  });

  it("baked-report rows have no peak volume and candle rows always do", () => {
    for (const t of dataset.tokens) {
      const hasPeak = t.peakVolumeUsd !== null;
      expect(hasPeak).toBe(t.evidence === "candles");
    }
  });

  it("publishes 12 tokens and leaves out 5", () => {
    expect(dataset.tokens).toHaveLength(12);
    expect(dataset.excluded.reduce((n, e) => n + e.count, 0)).toBe(5);
  });
});

describe("deriveTokenDeaths: the rule on hand-made candles", () => {
  it("a token that never had a $100 day is left out as never-reached-threshold", () => {
    const out = deriveTokenDeaths(only([candleFixture("Dust1111111111111111111111111111111111111", [[day("2026-03-01"), 1, 1, 1, 1, 99]])]));
    expect(out.tokens).toHaveLength(0);
    expect(out.excluded[0]).toMatchObject({ reason: "never-reached-threshold", count: 1 });
  });

  it("a $100 day 29 days before capture is not dead yet; 30 days is", () => {
    const mint = "Edge1111111111111111111111111111111111111";
    const alive = deriveTokenDeaths(only([candleFixture(mint, [[day("2026-11-02"), 1, 1, 1, 1, 100]])]));
    expect(alive.tokens).toHaveLength(0);
    const dead = deriveTokenDeaths(only([candleFixture(mint, [[day("2026-11-01"), 1, 1, 1, 1, 100]])]));
    expect(dead.tokens[0]).toMatchObject({ lastTradingDay: "2026-11-01", daysLived: 0, peakVolumeUsd: 100 });
  });

  it("merges the pages of one mint before judging", () => {
    const mint = "Page1111111111111111111111111111111111111";
    const verdicts = judgeCandles([
      candleFixture(mint, [[day("2026-01-01"), 1, 1, 1, 1, 500]]),
      candleFixture(mint, [[day("2026-02-01"), 1, 1, 1, 1, 900]]),
    ]);
    expect(verdicts).toHaveLength(1);
    expect(verdicts[0]).toMatchObject({ kind: "dead", lastTradingDay: "2026-02-01", firstCandleDay: "2026-01-01", peakVolumeUsd: 900 });
  });

  it("throws when two observations of the rule disagree instead of picking one", () => {
    const art = input.candleFixtures.find((f) => f.response.meta.base.address === ART)!;
    const moved = candleFixture(ART, [[day("2026-09-01"), 1, 1, 1, 1, 5000]]);
    expect(() => deriveTokenDeaths({ ...input, candleFixtures: [moved] })).toThrow(/conflicting observed death dates/);
    expect(() => deriveTokenDeaths({ ...input, candleFixtures: [art] })).not.toThrow();
  });
});
