import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { SLIDE_METRIC_KEYS } from "@/lib/report/metrics-keys";

function whenKeys(markdown: string): readonly string[] {
  const keys = new Set<string>();
  for (const line of markdown.split("\n")) {
    const isTemplateRow = line.startsWith("| ") && line.includes("`");
    if (!isTemplateRow) continue;
    const expr = line.split("|")[3] ?? "";
    for (const match of expr.matchAll(/[A-Za-z_][A-Za-z0-9_]*(?:\.[A-Za-z0-9_]+)+/g)) keys.add(match[0]);
  }
  return [...keys].sort();
}

describe("SLIDE_METRIC_KEYS", () => {
  const found = whenKeys(readFileSync("docs/content/punchlines.md", "utf8"));

  it("finds the when-expression keys in punchlines.md", () => {
    expect(found.length).toBeGreaterThanOrEqual(39);
  });

  it("covers every when key in the markdown", () => {
    const missing = found.filter((k) => !(SLIDE_METRIC_KEYS as readonly string[]).includes(k));
    expect(missing).toEqual([]);
  });

  it("has no duplicates and no keys the markdown does not use", () => {
    expect(new Set(SLIDE_METRIC_KEYS).size).toBe(SLIDE_METRIC_KEYS.length);
    const extra = SLIDE_METRIC_KEYS.filter((k) => !found.includes(k));
    expect(extra).toEqual([]);
  });
});
