import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { SLIDE_COPY } from "@/lib/slides/copy";

const doc = readFileSync("docs/content/slides-copy.md", "utf8");

describe("slides-copy.md label table follows the code", () => {
  it.each(Object.entries(SLIDE_COPY))("row for %s carries its label", (key, copy) => {
    const row = doc.split("\n").find((line) => line.startsWith("|") && line.includes(`\`${key}\``));
    expect(row, `no table row for ${key}`).toBeDefined();
    expect(row).toContain(`| ${copy.label} |`);
  });

  it("has exactly one table row per slide id", () => {
    const rows = doc.split("\n").filter((line) => /^\| \d+ \| `/.test(line));
    expect(rows).toHaveLength(Object.keys(SLIDE_COPY).length);
  });
});
