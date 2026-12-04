import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import fkeyJson from "@/fixtures/report/FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND.json";
import wallet28Json from "@/fixtures/report/28K7hJPL1KQx1ioTa2tUwA5Kzie9C5dCkFTDTuMYRV8K.json";
import { MIN_SAMPLE_SIZE, caveatsFor, isRealSample, realSampleProvenance, refreshPercentile, sampleSchema, type PercentileSample } from "@/lib/report/percentile";
import { reportSchema } from "@/lib/report/types";

const raw: unknown = JSON.parse(readFileSync("data/percentile-sample.json", "utf8"));
const sample = sampleSchema.parse(raw);

/** 100 wallets with values that make the expected ranks hand-derivable: trades 1..100, volume $10..$1,000, tokens 1..100. */
const syntheticSample: PercentileSample = {
  collectedAt: "2026-12-10",
  method: "coingecko-wallet-trades-v1",
  sampleSize: 100,
  metrics: {
    trades: Array.from({ length: 100 }, (_, i) => i + 1),
    volumeUsd: Array.from({ length: 100 }, (_, i) => (i + 1) * 10),
    distinctTokens: Array.from({ length: 100 }, (_, i) => i + 1),
    deadTokenPct: null,
  },
  sampleSetSha256: "0".repeat(64),
};

describe("committed sample is the real artifact, after rule B4 (D-036)", () => {
  it("is the real method, rebuilt offline: 59 wallets, below MIN_SAMPLE_SIZE on purpose", () => {
    expect(sample.method).toBe("coingecko-wallet-trades-v1");
    expect(sample.sampleSize).toBe(59);
    expect(sample.sampleSize).toBeLessThan(MIN_SAMPLE_SIZE);
    expect(sample.sampleSetSha256).toBe("69cf3b2239aba95cbff2dac3b0936d74d45b50aa35373cc3a598bf4648e847ac");
  });

  it("publishes rule B4 in its constants, its counts and its caveats", () => {
    const counts = sample.counts as { droppedBot: Record<string, number>; probed: number; constants: Record<string, number> };
    expect(counts.constants.BOT_DUST_AVG_TRADE_USD).toBe(1);
    expect(counts.droppedBot).toEqual({ B1: 155, B2: 51, B3: 12, B4: 241 });
    expect(counts.probed).toBe(527);
    expect((sample.caveats ?? []).join(" ")).toContain("under $1");
  });

  it("there is no real sample to report provenance for, so the deck shows no rank and no caveats", () => {
    expect(realSampleProvenance()).toBeNull();
    expect(caveatsFor(sample.method, sample.sampleSize)).toEqual([]);
  });

  it("isRealSample is false for a placeholder or a sample under MIN_SAMPLE_SIZE", () => {
    expect(isRealSample("placeholder", 1000)).toBe(false);
    expect(isRealSample("coingecko-wallet-trades-v1", MIN_SAMPLE_SIZE - 1)).toBe(false);
    expect(isRealSample("coingecko-wallet-trades-v1", MIN_SAMPLE_SIZE)).toBe(true);
  });
});

describe("refreshPercentile against the committed 59-wallet sample hides the rank", () => {
  for (const [name, json] of [["FKey", fkeyJson], ["28K", wallet28Json]] as const) {
    it(`${name}: no percentile section, no bars, no collectedAt, no percentile.* metric, nothing else changed`, () => {
      const before = json as Record<string, unknown>;
      const out = refreshPercentile(before, sample) as Record<string, unknown>;
      const sections = out.sections as { kind: string }[];
      expect(sections.some((s) => s.kind === "percentile")).toBe(false);
      const extras = out.extras as Record<string, unknown>;
      expect(extras.percentileBars).toEqual([]);
      expect(extras.percentileCollectedAt).toBeUndefined();
      expect(Object.keys(out.metrics as object).filter((k) => k.startsWith("percentile."))).toEqual([]);
      const others = (x: unknown): unknown[] => (x as { kind: string }[]).filter((y) => y.kind !== "percentile");
      expect(others(out.sections)).toEqual(others(before.sections));
      expect(out.coverage).toEqual(before.coverage);
      expect(() => reportSchema.parse(out)).not.toThrow();
    });
  }
});

// Expected ranks derived by hand from the synthetic arrays (count below + half of ties, over 100), not from the code.
// FKey after the Wave C re-bake: 24 swaps (23.5 -> top 77), $1,198.99 (above every $10..$1,000 value -> 100, shown as top 1 because the rank is floored at 1), 10 tokens (9.5 -> top 91).
describe("refreshPercentile (offline, pure) with a sample of at least MIN_SAMPLE_SIZE", () => {
  it("FKey: 24 trades, $1,198.99 volume, 10 tokens", () => {
    const out = refreshPercentile(fkeyJson as never, syntheticSample) as never as ReturnType<typeof reportSchema.parse>;
    const section = out.sections.find((s) => s.kind === "percentile");
    expect(section).toMatchObject({ metric: "Volume", percentile: 100, sampleSize: 100, method: syntheticSample.method, placeholder: false, hidden: false });
    expect(out.extras?.percentileBars).toEqual([
      { key: "trades", topPct: 77 },
      { key: "volume", topPct: 1 },
      { key: "tokens", topPct: 91 },
    ]);
    expect(out.extras?.percentileCollectedAt).toBe("2026-12-10");
  });

  it("brings the section back after a hidden refresh (top-up path)", () => {
    const hidden = refreshPercentile(fkeyJson as never, sample);
    const back = refreshPercentile(hidden, syntheticSample) as never as ReturnType<typeof reportSchema.parse>;
    expect(back.sections.some((s) => s.kind === "percentile")).toBe(true);
    expect(back.metrics?.["percentile.bestTopPct"]).toBe(1);
  });

  it("changes only the percentile parts", () => {
    const out = refreshPercentile(fkeyJson as never, syntheticSample) as Record<string, unknown>;
    const before = fkeyJson as Record<string, unknown>;
    expect(out.coverage).toEqual(before.coverage);
    expect(out.punchlines).toEqual(before.punchlines);
    const others = (s: unknown): unknown[] => (s as { kind: string }[]).filter((x) => x.kind !== "percentile");
    expect(others(out.sections)).toEqual(others(before.sections));
  });
});
