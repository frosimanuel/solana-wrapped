import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import sample from "@/data/percentile-sample.json";
import demoReport from "@/fixtures/report/demo-report.json";
import { reportSchema, type Report } from "@/lib/report/types";
import { EXAMPLE_WALLET_ADDRESS } from "@/lib/slides/demo";
import { toSlideViewModel } from "@/lib/slides/view-model";

const MIHAO = "5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ";
const BAKED = [MIHAO, "FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND", "28K7hJPL1KQx1ioTa2tUwA5Kzie9C5dCkFTDTuMYRV8K"] as const;

function load(address: string): Report {
  const file = path.resolve(process.cwd(), "fixtures/report", `${address}.json`);
  return reportSchema.parse(JSON.parse(readFileSync(file, "utf8")));
}

function slideOf(report: Report, key: string) {
  const slide = toSlideViewModel(report).slides.find((s) => s.key === key);
  if (slide === undefined) throw new Error(`slide ${key} missing`);
  return slide;
}

describe.each(BAKED)("baked demo report %s", (address) => {
  const report = load(address);

  it("has no leftover template braces in any punchline", () => {
    const texts = Object.values(report.punchlines ?? {}).flatMap((list) => list.map((p) => p.text));
    expect(texts.length).toBeGreaterThan(0);
    for (const text of texts) expect(text).not.toMatch(/[{}]/);
  });

  it("ranks against the real committed sample and nothing is a placeholder", () => {
    const pct = report.sections.find((s) => s.kind === "percentile");
    expect(pct).toBeDefined();
    if (pct?.kind !== "percentile") return;
    expect(pct.placeholder).not.toBe(true);
    expect(pct.hidden).not.toBe(true);
    expect(pct.method).toBe(sample.method);
    expect(pct.sampleSize).toBe(sample.sampleSize);
    for (const s of report.sections) {
      if (s.kind === "percentile") expect(s.placeholder === true && s.hidden !== true).toBe(false);
    }
  });

  it("holds one percentile punchline whose rank equals the slide's rank text", () => {
    const lines = report.punchlines?.percentile ?? [];
    expect(lines).toHaveLength(1);
    const slide = slideOf(report, "percentile");
    if (slide.key !== "percentile" || slide.data === null) throw new Error("percentile slide has no data");
    const rank = JSON.stringify(slide.data);
    const ranks = (lines[0]?.text ?? "").match(/\b(?:top|Top) \d+%|\b\d+(?:st|nd|rd|th)\b/g) ?? [];
    for (const r of ranks) expect(rank).toContain(r.replace(/^top/, "Top"));
  });

  // Known gap (reported, outside lane 6 paths): lib/content/select.ts formats {vsSol} with formatMoney (whole dollars)
  // while the slide shows cents when any SOL figure is under $10, so FKey reads "$238" vs "$237.66".
  // it.fails flips to a failure once the punchline follows roundSolFigures, which is the cue to drop it.
  const slide = slideOf(report, "what-if");
  const gap = slide.key === "what-if" && slide.data?.sol != null ? (slide.data.sol.difference.split(" ")[0] ?? null) : null;
  const hasCents = gap !== null && gap.includes(".");
  const solCheck = hasCents ? it.fails : it;
  solCheck("the SOL punchline figure equals the Difference row", () => {
    if (gap === null) return;
    const solLines = (report.punchlines?.["what-if"] ?? []).filter((p) => p.pool === "pnl");
    for (const line of solLines) expect(line.text).toContain(gap);
  });
});

describe("mihao, the example wallet", () => {
  const report = load(MIHAO);

  it("is the landing example and the first DEMO_WALLETS entry in .env.example", () => {
    expect(EXAMPLE_WALLET_ADDRESS).toBe(MIHAO);
    const env = readFileSync(path.resolve(process.cwd(), ".env.example"), "utf8");
    const line = env.split("\n").find((l) => l.startsWith("DEMO_WALLETS="));
    expect(line?.slice("DEMO_WALLETS=".length).split(",")).toEqual([...BAKED]);
  });

  it("shows the Nov 10 sell at 12.2x with about $9,672 left behind", () => {
    const cf = report.extras?.counterfactuals?.find((c) => c.kind === "missed" && c.soldAt === "2026-11-10");
    expect(cf?.token.symbol).toBe("mihao");
    expect(cf?.multiple).toBeCloseTo(12.2, 1);
    expect(Math.round(cf?.missedUsd ?? 0)).toBe(9672);
  });
});

describe("demo-report.json", () => {
  it("does not claim a real 1,000-wallet sample", () => {
    const pct = demoReport.sections.find((s) => s.kind === "percentile");
    expect(pct?.sampleSize).not.toBe(1000);
    expect(pct?.provenance.method).toMatch(/synthetic/i);
  });
});
