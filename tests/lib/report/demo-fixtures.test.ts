import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import sample from "@/data/percentile-sample.json";
import demoReport from "@/fixtures/report/demo-report.json";
import { BAKED_DEMO_WALLETS } from "@/lib/report/constants";
import { MIN_SAMPLE_SIZE } from "@/lib/report/percentile/constants";
import { reportSchema, type Report } from "@/lib/report/types";
import { EXAMPLE_WALLET_ADDRESS } from "@/lib/slides/demo";
import { toSlideViewModel } from "@/lib/slides/view-model";

const MIHAO = "5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ";
const BAKED = [
  MIHAO,
  "FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND",
  "28K7hJPL1KQx1ioTa2tUwA5Kzie9C5dCkFTDTuMYRV8K",
  // Heavy wallets added 2026-12-15 (6rq8, 3YNc, HEHu, 5anm).
  "6rq8QHA89oeaPix1jUP7raHJ9HwNejUVCzwdwmpqcMhe",
  "3YNcxtK6X1yfRRtrvXNeUgit2dNLg3qziWn6ikSrBB3N",
  "HEHuAEtncBvNrojE3UBUpnWN8R6UWfqBTbra8vjXpmpb",
  "5anmkDHciDB9uVfMVNy1pckYyow3pe7wyhV5bWzwCG6J",
] as const;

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

  it("carries no rank: the committed sample is under MIN_SAMPLE_SIZE after rule B4 (D-036)", () => {
    expect(sample.sampleSize).toBeLessThan(MIN_SAMPLE_SIZE);
    expect(report.sections.some((s) => s.kind === "percentile")).toBe(false);
    expect(report.extras?.percentileBars).toEqual([]);
    expect(report.extras?.percentileCollectedAt).toBeUndefined();
    expect(Object.keys(report.metrics ?? {}).filter((k) => k.startsWith("percentile."))).toEqual([]);
    const keys = toSlideViewModel(report).slides.map((x) => x.key);
    expect(keys).not.toContain("percentile");
    // Was 7 (the old eight without a percentile); the beats now reach the deck (docs/plans/wave-c.md 2.3):
    // 5FZf 12, FKey 12, 28K7 12 (R1-07: the receipt owns fees and failed, so the small print drops; R2-07: 28K7's DOA
    // folds into the graveyard, whose stones already say "Quiet after your trade"). The exact key lists
    // are pinned in tests/lib/slides/deck-real.test.ts.
    // Wave 3 (deck-utility): every deck gained the utility screen after the card, so each count is one more.
    const deckLength: Record<string, number> = { "5FZf": 13, FKey: 13, "28K7": 13, "6rq8": 15, "3YNc": 13, HEHu: 14, "5anm": 13 };
    expect(keys).toHaveLength(deckLength[address.slice(0, 4)] ?? -1);
  });

  // Needs `pnpm demo:rerender` after the percentile section was removed (lane 23); fails for the right reason before that.
  it("holds a percentile punchline only when the percentile slide has data, and then its rank equals the slide's rank text", () => {
    const lines = report.punchlines?.percentile ?? [];
    const slide = toSlideViewModel(report).slides.find((x) => x.key === "percentile");
    if (slide === undefined || slide.key !== "percentile" || slide.data === null) {
      expect(lines).toHaveLength(0);
      return;
    }
    expect(lines).toHaveLength(1);
    const rank = JSON.stringify(slide.data);
    const ranks = (lines[0]?.text ?? "").match(/\b(?:top|Top) \d+%|\b\d+(?:st|nd|rd|th)\b/g) ?? [];
    for (const r of ranks) expect(rank).toContain(r.replace(/^top/, "Top"));
  });

  const slide = slideOf(report, "what-if");
  const gap = slide.key === "what-if" && slide.data?.sol != null ? (slide.data.sol.difference.split(" ")[0] ?? null) : null;
  it("the SOL punchline figure equals the Difference row", () => {
    if (gap === null) return;
    const solLines = (report.punchlines?.["what-if"] ?? []).filter((p) => p.pool === "pnl");
    for (const line of solLines) expect(line.text).toContain(gap);
  });
});

describe("mihao, the example wallet", () => {
  const report = load(MIHAO);

  it("is the landing example and the first pool wallet; .env.example leaves DEMO_WALLETS empty (additive, D-085)", () => {
    expect(BAKED_DEMO_WALLETS[0]).toBe(MIHAO);
    expect(EXAMPLE_WALLET_ADDRESS).toBe(MIHAO);
    const env = readFileSync(path.resolve(process.cwd(), ".env.example"), "utf8");
    const line = env.split("\n").find((l) => l.startsWith("DEMO_WALLETS="));
    expect(line).toBe("DEMO_WALLETS=");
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
