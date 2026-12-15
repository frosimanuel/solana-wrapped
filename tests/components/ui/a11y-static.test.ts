import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const root = process.cwd();
const css = readFileSync(join(root, "app/globals.css"), "utf8");
const uiDir = join(root, "components/ui");
const uiFiles = readdirSync(uiDir).filter((f) => f.endsWith(".tsx"));
const read = (f: string): string => readFileSync(join(uiDir, f), "utf8");

function blockAfter(source: string, opener: string): string {
  const start = source.indexOf(opener);
  expect(start, `${opener} not found`).toBeGreaterThanOrEqual(0);
  const open = source.indexOf("{", start);
  let depth = 0;
  for (let i = open; i < source.length; i += 1) {
    if (source[i] === "{") depth += 1;
    if (source[i] === "}") depth -= 1;
    if (depth === 0) return source.slice(open + 1, i);
  }
  throw new Error(`unbalanced block after ${opener}`);
}

describe("focus-visible", () => {
  it("global rule is a plain 2px ink outline", () => {
    const rule = blockAfter(css, ":focus-visible");
    expect(rule).toMatch(/outline:\s*2px solid var\(--ring\)/);
    expect(rule).not.toMatch(/box-shadow/);
    expect(blockAfter(css, ":root")).toMatch(/--ring:\s*var\(--ink\)/);
  });

  it.each(uiFiles)("%s uses no ring or shadow focus style and never removes the outline without replacing it", (file) => {
    const src = read(file);
    expect(src).not.toMatch(/focus(-visible)?:(ring|shadow)/);
    expect(src).not.toMatch(/\bring-\d/);
    const removesOutline = /(^|[\s"`])outline-none/.test(src.replace(/focus-visible:outline-none/g, "FVNONE"));
    const hasFocusFallback = /focus-visible:outline-2/.test(src);
    const stripsFocusOutline = /focus-visible:outline-none/.test(src);
    expect(stripsFocusOutline, `${file} strips the focus outline`).toBe(false);
    if (removesOutline) {
      // A bare `outline-none` only silences the UA default; the 2px outline must be set back on :focus-visible.
      expect(hasFocusFallback, `${file} has outline-none without focus-visible:outline-2`).toBe(true);
    }
  });
});

/**
 * Tailwind 4: `outline-none` sets `--tw-outline-style: none`, and `focus-visible:outline-2` only sets the width while
 * drawing with `var(--tw-outline-style)`. The pair draws nothing unless the class string also sets a style back
 * (`focus-visible:outline-solid`). This hid the focus ring on the landing's nav link and its "Show my year" button.
 */
describe("outline-none is never paired with a width-only focus outline", () => {
  function tsxUnder(dir: string): string[] {
    return readdirSync(join(root, dir), { recursive: true, encoding: "utf8" })
      .filter((f) => f.endsWith(".tsx"))
      .map((f) => join(dir, f));
  }
  const files = [...tsxUnder("components"), ...tsxUnder("app")];
  const classStrings = (src: string): string[] => src.match(/(["'`])(?:(?!\1)[^\\\n]|\\.)*\1/g) ?? [];

  it("finds the component sources", () => {
    expect(files.length).toBeGreaterThan(20);
  });

  it.each(files)("%s", (file) => {
    const src = readFileSync(join(root, file), "utf8");
    for (const literal of classStrings(src)) {
      const silences = /(^|[\s"'`])outline-none(?=[\s"'`])/.test(literal);
      const setsWidthOnFocus = /focus-visible:-?outline-(\d|offset)/.test(literal);
      if (!silences || !setsWidthOnFocus) continue;
      const setsStyleOnFocus = /focus-visible:outline-(solid|dashed|dotted|double)/.test(literal);
      expect(setsStyleOnFocus, `${file}: ${literal.slice(0, 90)}`).toBe(true);
    }
  });
});

describe("reduced motion", () => {
  const getBlock = (): string => blockAfter(css, "@media (prefers-reduced-motion: reduce)");

  it("has a reduce block that stops every animation and transition", () => {
    const block = getBlock();
    expect(block).toMatch(/animation:\s*none\s*!important/);
    expect(block).toMatch(/transition:\s*none\s*!important/);
    expect(block).toMatch(/\*/);
  });

  it("covers the animated parts: skeleton rule, settle, sheet slide, progress width", () => {
    const block = getBlock();
    // Universal selector covers every class; also nothing in the motion-welcome block leaks into reduce.
    expect(block).toMatch(/\*,\s*\*::before,\s*\*::after/);
    expect(css).toMatch(/lib\/motion\/motion\.css/);
    expect(css).not.toMatch(/\.enter\b|\.draw-in/);
    expect(block).not.toMatch(/@keyframes/);
  });

  it("no part adds a looping or always-on animation class", () => {
    for (const f of uiFiles) {
      expect(read(f), f).not.toMatch(/animate-(spin|pulse|bounce|ping)/);
    }
  });
});

describe("/dev/parts semantics", () => {
  const page = readFileSync(join(root, "app/dev/parts/page.tsx"), "utf8");

  it("has one h1 and a main landmark", () => {
    expect(page.match(/<h1[\s>]/g)).toHaveLength(1);
    expect(page.match(/<main[\s>]/g)).toHaveLength(1);
  });

  it("has a labelled nav landmark", () => {
    expect(page).toMatch(/<Nav\s+aria-label=/);
  });

  it("has no div or span with a click handler", () => {
    expect(page).not.toMatch(/<(div|span|li|td|tr|p)\b[^>]*\bonClick/);
    expect(page).not.toMatch(/role="button"/);
  });
});
