import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import fkeyJson from "@/fixtures/report/FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND.json";
import wallet28Json from "@/fixtures/report/28K7hJPL1KQx1ioTa2tUwA5Kzie9C5dCkFTDTuMYRV8K.json";
import { MIN_SAMPLE_SIZE, caveatsFor, isRealSample, realSampleProvenance, refreshPercentile, sampleSchema } from "@/lib/report/percentile";
import { reportSchema } from "@/lib/report/types";

const raw: unknown = JSON.parse(readFileSync("data/percentile-sample.json", "utf8"));
const sample = sampleSchema.parse(raw);

describe("committed sample is the real artifact", () => {
  it("is not a placeholder and has at least MIN_SAMPLE_SIZE wallets", () => {
    expect(sample.method).toBe("coingecko-wallet-trades-v1");
    expect(sample.sampleSize).toBe(300);
    expect(sample.sampleSize).toBeGreaterThanOrEqual(MIN_SAMPLE_SIZE);
    expect(sample.sampleSetSha256).toBe("8ea59f52c85f6b8c1dc12588fcd03de06fb545e6fa816f798490bf50917925b2");
  });

  it("reports its provenance from the file, never a literal", () => {
    const p = realSampleProvenance();
    expect(p).not.toBeNull();
    expect(p?.n).toBe(sample.sampleSize);
    expect(p?.collectedAt).toBe(sample.collectedAt);
  });

  it("carries the undercount and overstatement caveats", () => {
    const text = (realSampleProvenance()?.caveats ?? []).join(" ");
    expect(text).toMatch(/undercounted/);
    expect(text).toMatch(/overstated/);
  });

  it("isRealSample is false for a placeholder or a sample under MIN_SAMPLE_SIZE", () => {
    expect(isRealSample("placeholder", 1000)).toBe(false);
    expect(isRealSample("coingecko-wallet-trades-v1", MIN_SAMPLE_SIZE - 1)).toBe(false);
    expect(isRealSample("coingecko-wallet-trades-v1", MIN_SAMPLE_SIZE)).toBe(true);
  });

  it("shows caveats only for a report ranked against this very sample", () => {
    expect(caveatsFor("placeholder", 20)).toEqual([]);
    expect(caveatsFor(sample.method, 299)).toEqual([]);
    expect(caveatsFor(sample.method, sample.sampleSize).length).toBe(sample.caveats?.length);
  });
});

// Expected ranks derived by hand from the sorted arrays (count below + half of ties, over 300), not from the code.
describe("refreshPercentile (offline, pure)", () => {
  it("FKey: 14 trades, $914.74 volume, 6 tokens", () => {
    const out = refreshPercentile(fkeyJson as never, sample) as never as ReturnType<typeof reportSchema.parse>;
    const section = out.sections.find((s) => s.kind === "percentile");
    expect(section).toMatchObject({ metric: "Volume", percentile: 82, sampleSize: 300, method: sample.method, placeholder: false, hidden: false });
    expect(out.extras?.percentileBars).toEqual([
      { key: "trades", topPct: 100 },
      { key: "volume", topPct: 18 },
      { key: "tokens", topPct: 97 },
    ]);
    expect(out.extras?.percentileCollectedAt).toBe("2026-12-02");
  });

  it("28K: 35 trades, 12 tokens", () => {
    const out = refreshPercentile(wallet28Json as never, sample) as never as ReturnType<typeof reportSchema.parse>;
    const bars = out.extras?.percentileBars.map((b) => `${b.key}:${b.topPct}`);
    expect(bars).toEqual(["trades:99", "volume:16", "tokens:96"]);
  });

  it("changes only the percentile parts", () => {
    const out = refreshPercentile(fkeyJson as never, sample) as Record<string, unknown>;
    const before = fkeyJson as Record<string, unknown>;
    expect(out.coverage).toEqual(before.coverage);
    expect(out.punchlines).toEqual(before.punchlines);
    const others = (s: unknown): unknown[] => (s as { kind: string }[]).filter((x) => x.kind !== "percentile");
    expect(others(out.sections)).toEqual(others(before.sections));
  });
});
