import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { parsePunchlines } from "@/lib/content/parse-punchlines";
import { FALLBACKS, TEMPLATES } from "@/lib/content/templates.generated";

const md = readFileSync(join(process.cwd(), "docs/content/punchlines.md"), "utf8");

describe("parsePunchlines", () => {
  const parsed = parsePunchlines(md);

  it("finds the 59 templates and 66 fallbacks the document promises", () => {
    expect(parsed.templates).toHaveLength(59);
    expect(parsed.fallbacks).toHaveLength(66);
  });

  it("reads every column of a template row", () => {
    const t = parsed.templates.find((x) => x.id === "pnl-break-even");
    expect(t).toEqual({
      id: "pnl-break-even",
      pool: "pnl",
      when: "abs(pnl.totalUsd) < 25 && totals.swaps >= 5",
      text: "{swaps} trades and the scoreboard says zero. You finished almost exactly even, which takes real effort.",
      priority: 2,
      tone: "roast",
    });
  });

  it("reads fallbacks with their pool", () => {
    const f = parsed.fallbacks.find((x) => x.id === "fb-closing-3");
    expect(f).toEqual({ id: "fb-closing-3", pool: "closing", text: "One year down. On to the next." });
  });

  it("keeps ids unique and priorities in 1..3", () => {
    const ids = [...parsed.templates.map((t) => t.id), ...parsed.fallbacks.map((f) => f.id)];
    expect(new Set(ids).size).toBe(ids.length);
    for (const t of parsed.templates) expect([1, 2, 3]).toContain(t.priority);
  });

  it("every pool has six fallbacks", () => {
    const counts = new Map<string, number>();
    for (const f of parsed.fallbacks) counts.set(f.pool, (counts.get(f.pool) ?? 0) + 1);
    for (const n of counts.values()) expect(n).toBe(6);
  });

  it("the committed generated file is in sync with the markdown (run `pnpm tsx scripts/gen-punchlines.ts`)", () => {
    expect(TEMPLATES).toEqual(parsed.templates);
    expect(FALLBACKS).toEqual(parsed.fallbacks);
  });
});
