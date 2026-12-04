import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = process.cwd();

function walk(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)],
  );
}

describe("docs/design/art.md (A1 provenance lint)", () => {
  const doc = readFileSync(join(ROOT, "docs/design/art.md"), "utf8");
  const files = walk(join(ROOT, "public/art"))
    .map((f) => f.slice(join(ROOT, "public/").length))
    .filter((f) => !f.startsWith("art/share/"));

  it("lists every file under public/art with a status", () => {
    for (const f of files) {
      const row = doc.split("\n").find((l) => l.includes(`\`${f}\``));
      expect(row, f).toBeDefined();
      expect(row, f).toMatch(/\| (placeholder|generated) \|/);
    }
  });
});
