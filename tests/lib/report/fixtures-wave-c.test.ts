// Wave C (D2, docs/plans/wave-c.md 3.4): the baked fixtures carry the new fields and a meta that logs the calls.
// Red until the bake lands: the three old reports predate every new field, the two new wallets do not exist yet.
// Reads the fixture directory, never a constant list of chips, so a missing fixture fails here per wallet.
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { reportSchema, type Report } from "@/lib/report/types";

const DIR = path.resolve(process.cwd(), "fixtures/report");
const BAKE_STARTED = "2026-12-04T00:00:00.000Z";
const TOTAL_CEILING = 300;

interface Meta {
  readonly address: string;
  readonly bakedAt: string;
  readonly calls: { readonly coingecko: number; readonly helius: number };
  readonly byStage?: Readonly<Record<string, Readonly<Record<string, number>>>>;
  readonly cacheMode: string;
}

type Field = "firstSwap" | "lastSwap" | "solYear" | "rhythm" | "topTokens" | "holds" | "moves" | "tokenFacts" | "holdings";

interface Wanted {
  readonly name: string;
  readonly address: string;
  /** Cost-model estimate (docs/research/cost-model.md section 6); the cap is 1.25x. */
  readonly estimate: number;
  readonly fields: readonly Field[];
}

const SHARED: readonly Field[] = ["firstSwap", "lastSwap", "solYear"];
// 5FZf has 5,000+ transactions: the history window is truncated, so its real first swap is unknown and firstSwap is honestly absent.
const SHARED_TRUNCATED: readonly Field[] = ["lastSwap", "solYear"];

// Set after the C3 scout probe (docs/research/cost-model.md section 6). null: no scouted wallet had an unrealized share of 0.5
// or more, so the holder shape is covered by the synthetic fixture only (reported, not hidden).
const HOLDER: string | null = null;

const WANTED: readonly Wanted[] = [
  { name: "thin", address: "HfzGPZXFHfu1qfp73yAhiyY5J4Ah2UR9WoLXPSRpYgMS", estimate: 20, fields: [...SHARED, "holdings"] },
  { name: "FKey", address: "FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND", estimate: 20, fields: [...SHARED, "rhythm", "topTokens", "holds", "moves", "tokenFacts"] },
  { name: "28K7", address: "28K7hJPL1KQx1ioTa2tUwA5Kzie9C5dCkFTDTuMYRV8K", estimate: 33, fields: [...SHARED, "rhythm", "topTokens", "holds", "moves", "tokenFacts"] },
  { name: "5FZf", address: "5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ", estimate: 134, fields: [...SHARED_TRUNCATED, "rhythm", "topTokens", "holds", "moves", "tokenFacts"] },
  ...(HOLDER === null ? [] : [{ name: "holder", address: HOLDER, estimate: 40, fields: [...SHARED, "holdings"] as readonly Field[] }]),
];

function loadReport(address: string): Report {
  return reportSchema.parse(JSON.parse(readFileSync(path.join(DIR, `${address}.json`), "utf8")));
}

function loadMeta(address: string): Meta {
  return JSON.parse(readFileSync(path.join(DIR, `${address}.meta.json`), "utf8")) as Meta;
}

describe.each(WANTED)("baked fixture $name", ({ address, estimate, fields }) => {
  it("exists as a pair: report and meta", () => {
    expect(existsSync(path.join(DIR, `${address}.json`))).toBe(true);
    expect(existsSync(path.join(DIR, `${address}.meta.json`))).toBe(true);
  });

  it("parses with the report schema and is this wallet's", () => {
    const report = loadReport(address);
    expect(report.address).toBe(address);
    expect(loadMeta(address).address).toBe(address);
  });

  it.each(fields)("carries extras.%s", (field) => {
    const extras = loadReport(address).extras as Record<string, unknown> | undefined;
    expect(extras?.[field]).toBeDefined();
  });

  it("lacks firstSwap only when the window was truncated", () => {
    const report = loadReport(address);
    const extras = report.extras as Record<string, unknown> | undefined;
    const truncated = (report as unknown as { coverage?: { truncated?: boolean } }).coverage?.truncated === true;
    expect(extras?.firstSwap === undefined).toBe(truncated);
  });

  it("was baked in the Wave C bake, with the calls logged and under 1.25x its estimate", () => {
    const meta = loadMeta(address);
    expect(meta.bakedAt >= BAKE_STARTED).toBe(true);
    expect(meta.calls.coingecko).toBeGreaterThan(0);
    expect(meta.calls.coingecko).toBeLessThanOrEqual(Math.ceil(estimate * 1.25));
    expect(meta.byStage).toBeDefined();
  });

  it("a realized win means the top_traders call was made and counted", () => {
    const report = loadReport(address);
    const meta = loadMeta(address);
    const hasWin = report.extras?.win !== undefined;
    const families = Object.keys(meta.byStage?.metrics ?? {});
    const hasTopTradersCall = families.some((f) => f.includes("/top_traders"));
    expect(hasTopTradersCall).toBe(hasWin);
  });
});

describe("the bake as a whole", () => {
  it("stays at or under the 300-call ceiling", () => {
    const total = WANTED.reduce((sum, w) => sum + loadMeta(w.address).calls.coingecko, 0);
    expect(total).toBeLessThanOrEqual(TOTAL_CEILING);
  });
});
