import { describe, expect, it } from "vitest";
import { reportExtrasSchema } from "@/lib/report/extras-schema";
import { extrasRich, type RichShape } from "@/tests/fixtures/extras-rich";
import demoExtras from "@/fixtures/report/demo-extras.json";
import a from "@/fixtures/report/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ.json";
import b from "@/fixtures/report/FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND.json";
import c from "@/fixtures/report/28K7hJPL1KQx1ioTa2tUwA5Kzie9C5dCkFTDTuMYRV8K.json";

describe("schema, Wave C fields", () => {
  it("parses the three baked reports and the demo extras with every new field absent", () => {
    for (const f of [a, b, c]) {
      const extras = (f as { extras?: unknown }).extras;
      const parsed = reportExtrasSchema.parse(extras);
      expect(parsed.rhythm).toBeUndefined();
      expect(parsed.solYear).toBeUndefined();
      expect(parsed.tokenFacts).toBeUndefined();
    }
    expect(reportExtrasSchema.safeParse(demoExtras).success).toBe(true);
  });

  it("the synthetic rich fixtures parse for every deck shape", () => {
    const shapes: RichShape[] = ["heavy", "degen", "graveyard-heavy", "holder", "thin"];
    for (const s of shapes) expect(extrasRich[s].totals.tokenCount).toBeGreaterThan(0);
  });

  it("rejects caps: 6 top tokens, 13 token facts, 61 sol points", () => {
    const base = extrasRich.heavy;
    const t = base.topTokens![0]!;
    expect(reportExtrasSchema.safeParse({ ...base, topTokens: Array(6).fill(t) }).success).toBe(false);
    expect(reportExtrasSchema.safeParse({ ...base, tokenFacts: Array(13).fill({ mint: "m" }) }).success).toBe(false);
    expect(reportExtrasSchema.safeParse({ ...base, solYear: { ...base.solYear!, points: Array(61).fill(["2026-01-01", 1]) } }).success).toBe(false);
  });
});
