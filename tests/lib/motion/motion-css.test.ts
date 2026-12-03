import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const css = readFileSync(new URL("../../../lib/motion/motion.css", import.meta.url), "utf8").replace(
  /\/\*[\s\S]*?\*\//g,
  "",
);

function keyframeBlocks(): { name: string; body: string }[] {
  const blocks: { name: string; body: string }[] = [];
  const re = /@keyframes\s+([\w-]+)\s*\{/g;
  let match = re.exec(css);
  while (match !== null) {
    let depth = 1;
    let i = re.lastIndex;
    while (depth > 0 && i < css.length) {
      if (css[i] === "{") depth += 1;
      if (css[i] === "}") depth -= 1;
      i += 1;
    }
    blocks.push({ name: match[1] ?? "", body: css.slice(re.lastIndex, i - 1) });
    match = re.exec(css);
  }
  return blocks;
}

function declaredProps(body: string): string[] {
  return [...body.matchAll(/([a-z-]+)\s*:/g)].map((m) => m[1] ?? "");
}

describe("motion.css", () => {
  it("never loops", () => {
    expect(css).not.toMatch(/infinite/);
  });
  it("never animates shadow, color or filters", () => {
    expect(css).not.toMatch(/box-shadow|filter|backdrop|background|color\s*:|transition(?!\s*:\s*none)/);
  });
  it("defines nine keyframes (six v1, three v2 data-m) and animates only transform and opacity (clip-path only in draw-clip)", () => {
    const blocks = keyframeBlocks();
    expect(blocks.map((b) => b.name).sort()).toEqual(
      ["m-draw-clip", "m-draw-rule", "m-draw-x", "m-draw-y", "m-fade", "m-rise", "m-rule", "m-settle", "m-stamp"].sort(),
    );
    for (const block of blocks) {
      const allowed = block.name === "m-draw-clip" ? ["clip-path"] : ["transform", "opacity"];
      for (const prop of declaredProps(block.body)) {
        expect(allowed, `${block.name} animates ${prop}`).toContain(prop);
      }
    }
  });
  it("uses the spec durations and easings", () => {
    expect(css).toContain("320ms");
    expect(css).toContain("cubic-bezier(0.2, 0.8, 0.2, 1)");
    expect(css).toContain("220ms");
    expect(css).toContain("cubic-bezier(0.2, 0.9, 0.3, 1.15)");
    expect(css).toContain("cubic-bezier(0.65, 0, 0.35, 1)");
  });
  it("fills both ways and is driven by --d and --stagger", () => {
    expect(css).toContain("animation-fill-mode: both");
    expect(css).toContain("var(--d, 0)");
    expect(css).toContain("var(--stagger, 60)");
  });
  it("shortens beats and the rule to 200 ms for repeats", () => {
    expect(css).toMatch(/\[data-repeat="true"\]\s*\{\s*--beat:\s*200;/);
    expect(css).toMatch(/\[data-repeat="true"\] \.m-draw-rule\s*\{\s*animation-duration:\s*200ms/);
  });
  it("lands every class on its final frame at duration 0 under reduced motion", () => {
    const reduced = css.slice(css.indexOf("@media (prefers-reduced-motion: reduce)"));
    for (const cls of [".m-settle", ".m-stamp", ".m-draw", ".m-draw-y", ".m-draw-rule", ".m-draw-clip"]) {
      expect(reduced).toContain(cls);
    }
    expect(reduced).toMatch(/animation-duration:\s*0s\s*!important/);
    expect(reduced).toMatch(/animation-delay:\s*0s\s*!important/);
  });
});
