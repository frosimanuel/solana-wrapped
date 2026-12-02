import { mkdtempSync, rmSync, writeFileSync, readFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { DEFAULT_LIMITS } from "@/lib/report/constants";
import { loadDemoReport } from "@/lib/report/demo";
import { MIN_SAMPLE_SIZE } from "@/lib/report/percentile/constants";

const FKEY = "FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND";
const K28 = "28K7hJPL1KQx1ioTa2tUwA5Kzie9C5dCkFTDTuMYRV8K";
const MIHAO = "5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ";
const limits = { ...DEFAULT_LIMITS, demoWallets: [FKEY, K28] };
const PROD = { NODE_ENV: "production" } as const;

type Mutable = {
  sections: Array<Record<string, unknown>>;
  extras?: Record<string, unknown>;
};

/**
 * A baked report as it would look once ranked: the committed fixtures carry no percentile section since D-036
 * (59 sampled wallets), so these tests give them one.
 */
function withSection(address: string, over: Record<string, unknown>): Mutable {
  const report = JSON.parse(readFileSync(path.resolve(process.cwd(), "fixtures/report", `${address}.json`), "utf8")) as Mutable;
  report.sections.push({
    kind: "percentile",
    provenance: { source: "coingecko", endpoint: "data/percentile-sample.json", method: "ranked", window: "Jan 1 2026 to 2026-12-02" },
    metric: "Volume",
    percentile: 82,
    collectedAt: "2026-12-02",
    hidden: false,
    ...over,
  });
  report.extras = { ...report.extras, percentileBars: [{ key: "volume", topPct: 18 }], percentileCollectedAt: "2026-12-02" };
  return report;
}

function realSample(address: string): Mutable {
  return withSection(address, { method: "sampled-active-wallets", placeholder: false, sampleSize: MIN_SAMPLE_SIZE });
}

/** A copy of a baked report as it looked when ranked against the 20-wallet placeholder sample. */
function placeholderCopy(address: string): Mutable {
  return withSection(address, { method: "placeholder", placeholder: true, sampleSize: 20 });
}

function percentileOf(report: { sections: ReadonlyArray<{ kind: string }> } | null): Record<string, unknown> {
  const section = report?.sections.find((s) => s.kind === "percentile");
  if (section === undefined) throw new Error("no percentile section");
  return section as Record<string, unknown>;
}

describe("loadDemoReport percentile rule (D-014)", () => {
  let dir: string;
  beforeEach(() => {
    dir = mkdtempSync(path.join(os.tmpdir(), "demo-pct-"));
  });
  afterEach(() => rmSync(dir, { recursive: true, force: true }));

  for (const address of [FKEY, K28]) {
    // Protects: a placeholder percentile in a baked report never reaches a production user.
    it(`hides the placeholder percentile of the baked report ${address.slice(0, 4)} in production`, () => {
      writeFileSync(path.join(dir, `${address}.json`), JSON.stringify(placeholderCopy(address)));
      const report = loadDemoReport(address, limits, { ...PROD, DEMO_REPORT_DIR: dir });
      const pct = percentileOf(report);
      expect(pct.placeholder).toBe(true);
      expect(pct.hidden).toBe(true);
      expect(report?.extras?.percentileBars).toEqual([]);
      expect(report?.extras?.percentileCollectedAt).toBeUndefined();
    });
  }

  it("leaves the placeholder visible outside production, like the fresh path", () => {
    writeFileSync(path.join(dir, `${FKEY}.json`), JSON.stringify(placeholderCopy(FKEY)));
    expect(percentileOf(loadDemoReport(FKEY, limits, { NODE_ENV: "test", DEMO_REPORT_DIR: dir })).hidden).toBe(false);
  });

  it("leaves it visible when ALLOW_PLACEHOLDER_PERCENTILE=1", () => {
    writeFileSync(path.join(dir, `${FKEY}.json`), JSON.stringify(placeholderCopy(FKEY)));
    const env = { NODE_ENV: "production", ALLOW_PLACEHOLDER_PERCENTILE: "1", DEMO_REPORT_DIR: dir };
    expect(percentileOf(loadDemoReport(FKEY, limits, env)).hidden).toBe(false);
  });

  for (const address of [FKEY, K28, MIHAO]) {
    // D-036: the committed sample has fewer than MIN_SAMPLE_SIZE wallets after rule B4, so no baked report carries a rank.
    it(`the baked report ${address.slice(0, 4)} carries no rank in production or in dev (D-036)`, () => {
      const sample = JSON.parse(readFileSync(path.resolve(process.cwd(), "data/percentile-sample.json"), "utf8")) as { sampleSize: number };
      expect(sample.sampleSize).toBeLessThan(MIN_SAMPLE_SIZE);
      const fileLimits = { ...DEFAULT_LIMITS, demoWallets: [address] };
      for (const env of [PROD, { NODE_ENV: "development" }]) {
        const report = loadDemoReport(address, fileLimits, env);
        expect(report?.sections.some((s) => s.kind === "percentile" && s.hidden !== true)).toBe(false);
        expect(report?.extras?.percentileBars).toEqual([]);
        expect(report?.extras?.percentileCollectedAt).toBeUndefined();
        expect(Object.keys(report?.metrics ?? {}).filter((k) => k.startsWith("percentile."))).toEqual([]);
      }
    });
  }

  it("keeps a percentile whose provenance marks a real sample", () => {
    const real = realSample(FKEY);
    writeFileSync(path.join(dir, `${FKEY}.json`), JSON.stringify(real));
    const report = loadDemoReport(FKEY, limits, { ...PROD, DEMO_REPORT_DIR: dir });
    expect(percentileOf(report).hidden).toBe(false);
    expect((report?.extras?.percentileBars as unknown[]).length).toBeGreaterThan(0);
    expect(report?.extras?.percentileCollectedAt).toBeDefined();
  });

  it(`hides a real-method sample smaller than MIN_SAMPLE_SIZE (${MIN_SAMPLE_SIZE})`, () => {
    const small = realSample(FKEY);
    Object.assign(percentileOf(small as never), { sampleSize: MIN_SAMPLE_SIZE - 1 });
    writeFileSync(path.join(dir, `${FKEY}.json`), JSON.stringify(small));
    const report = loadDemoReport(FKEY, limits, { ...PROD, DEMO_REPORT_DIR: dir });
    expect(percentileOf(report).hidden).toBe(true);
  });
});
