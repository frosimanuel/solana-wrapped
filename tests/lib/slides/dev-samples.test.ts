import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";
import { SAMPLE_KEYS, sampleFor } from "@/lib/slides/dev-samples";
import { renderNewScreen } from "@/components/slides/screen-registry";

const ROOT = join(__dirname, "../../..");
const SKIP = new Set(["node_modules", ".next", ".git", "coverage", "tests", "docs", ".claude"]);

function sourceFiles(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    if (SKIP.has(name)) continue;
    const full = join(dir, name);
    if (statSync(full).isDirectory()) sourceFiles(full, out);
    else if (/\.(ts|tsx|mjs|js)$/.test(name)) out.push(full);
  }
  return out;
}

describe("dev-samples", () => {
  it("is imported only from app/dev (and tests)", () => {
    const offenders = sourceFiles(ROOT)
      .filter((f) => !relative(ROOT, f).startsWith(join("app", "dev")) && !relative(ROOT, f).endsWith("dev-samples.ts"))
      .filter((f) => /dev-samples/.test(readFileSync(f, "utf8")))
      .map((f) => relative(ROOT, f));
    expect(offenders).toEqual([]);
  });

  it("has a view for each of the four keys, each with a renderer", () => {
    expect([...SAMPLE_KEYS]).toEqual(["longhold", "fees", "solmoments", "survivors"]);
    for (const key of SAMPLE_KEYS) {
      const view = sampleFor(key);
      expect(view?.key).toBe(key);
      if (view !== null && view.key !== "intro" && view.key !== "totals" && view.key !== "trades" && view.key !== "graveyard" && view.key !== "what-if" && view.key !== "percentile" && view.key !== "card") {
        expect(renderNewScreen(view)).not.toBeNull();
      }
    }
    expect(sampleFor("nope")).toBeNull();
  });
});
