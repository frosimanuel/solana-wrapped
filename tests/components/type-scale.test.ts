import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

// style.md: five type styles (display, headline, body, label, meta). No arbitrary pixel sizes and no older alias names.
function sourceFiles(dir: string): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) out.push(...sourceFiles(full));
    else if (full.endsWith(".tsx")) out.push(full);
  }
  return out;
}

const files = [...sourceFiles("components"), ...sourceFiles("app")];

describe("the whole app is on the type scale", () => {
  it("globals.css defines only the five named sizes", () => {
    const css = readFileSync("app/globals.css", "utf8");
    const names = Array.from(css.matchAll(/--text-([a-z]+):/g), (m) => m[1]).sort();
    expect(names).toEqual(["body", "display", "headline", "label", "meta"]);
  });

  it("no component or page uses an alias size class or an arbitrary pixel size", () => {
    const alias = /(^|[\s"'`:])text-(xs|sm|md|lg|xl|hero|base)(?![\w-])/;
    const arbitrary = /text-\[\d+px\]/g;
    const offenders: string[] = [];
    for (const file of files) {
      const text = readFileSync(file, "utf8");
      if (alias.test(text)) offenders.push(`${file}: alias`);
      // The landing headline may grow to 128px at md: style.md lets display reach 128px for a short word.
      const px = (text.match(arbitrary) ?? []).filter((m) => !(file.endsWith("Landing.tsx") && m === "text-[128px]"));
      if (px.length > 0) offenders.push(`${file}: ${px.join(", ")}`);
    }
    expect(offenders).toEqual([]);
  });
});
