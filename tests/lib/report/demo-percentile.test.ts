import { mkdtempSync, rmSync, writeFileSync, readFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { DEFAULT_LIMITS } from "@/lib/report/constants";
import { loadDemoReport } from "@/lib/report/demo";
import { MIN_SAMPLE_SIZE } from "@/lib/report/percentile/constants";

const FKEY = "FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND";
const K28 = "28K7hJPL1KQx1ioTa2tUwA5Kzie9C5dCkFTDTuMYRV8K";
const limits = { ...DEFAULT_LIMITS, demoWallets: [FKEY, K28] };
const PROD = { NODE_ENV: "production" } as const;

type Mutable = {
  sections: Array<Record<string, unknown>>;
  extras?: Record<string, unknown>;
};

function realSample(address: string): Mutable {
  const report = JSON.parse(readFileSync(path.resolve(process.cwd(), "fixtures/report", `${address}.json`), "utf8")) as Mutable;
  const pct = report.sections.find((s) => s.kind === "percentile");
  if (pct === undefined) throw new Error("fixture has no percentile section");
  Object.assign(pct, { method: "sampled-active-wallets", placeholder: false, sampleSize: MIN_SAMPLE_SIZE, hidden: false });
  return report;
}

/** A copy of a baked report as it looked when ranked against the 20-wallet placeholder sample. */
function placeholderCopy(address: string): Mutable {
  const report = JSON.parse(readFileSync(path.resolve(process.cwd(), "fixtures/report", `${address}.json`), "utf8")) as Mutable;
  const pct = report.sections.find((s) => s.kind === "percentile");
  if (pct === undefined) throw new Error("fixture has no percentile section");
  Object.assign(pct, { method: "placeholder", placeholder: true, sampleSize: 20, hidden: false });
  return report;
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

  for (const address of [FKEY, K28]) {
    it(`keeps the committed real percentile of the baked report ${address.slice(0, 4)} in production`, () => {
      const sample = JSON.parse(readFileSync(path.resolve(process.cwd(), "data/percentile-sample.json"), "utf8")) as { method: string; sampleSize: number };
      const report = loadDemoReport(address, limits, PROD);
      const pct = percentileOf(report);
      expect(pct.hidden).toBe(false);
      expect(pct.placeholder).toBe(false);
      expect(pct.method).toBe(sample.method);
      expect(pct.sampleSize).toBe(sample.sampleSize);
      expect((report?.extras?.percentileBars as unknown[]).length).toBeGreaterThan(0);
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
