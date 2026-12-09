import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// R2: a wallet with 3 active days in one week got a one-column calendar whose `1fr` column filled the 28rem grid, so
// seven dots stacked to ~1,500 px and the slide scrolled. jsdom has no layout, so this reads the stylesheet: every
// column track carries a fixed upper bound, and the dot never grows past its column.
const css = readFileSync("components/slides/rhythm.css", "utf8");

function rule(selector: string): string {
  const start = css.indexOf(`${selector} {`);
  expect(start).toBeGreaterThanOrEqual(0);
  return css.slice(start, css.indexOf("}", start));
}

describe("rhythm calendar dot size", () => {
  it("caps each week column, so a short window never scales the dots up", () => {
    const columns = /grid-template-columns:\s*repeat\(var\(--rhythm-cols[^)]*\),\s*minmax\(0,\s*(\d+(?:\.\d+)?)rem\)\)/.exec(rule(".rhythm-grid"));
    expect(columns).not.toBeNull();
    const maxRem = Number(columns?.[1]);
    // Seven rows of dots at the cap stay well inside a 812 px screen (16 px per rem, 2 px gaps).
    expect(maxRem).toBeLessThanOrEqual(1.5);
    expect(7 * maxRem * 16 + 6 * 2).toBeLessThan(200);
  });
  it("has no unbounded 1fr column", () => {
    expect(rule(".rhythm-grid")).not.toMatch(/repeat\([^)]*\),\s*1fr\)/);
  });
});
