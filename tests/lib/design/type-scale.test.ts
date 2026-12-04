import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { wrappedChrome, wrappedType } from "@/lib/design/tokens";

// The unified type scale (Wave C U1). The three art options converged on it: sentence 17, mono 11, one 24 px margin.
// Every size below is read from lib/design/tokens.ts, so retuning a token and the CSS together keeps this green and
// retuning only one fails it.
const css = readFileSync(join(process.cwd(), "app/globals.css"), "utf8");

function rule(selector: string): string {
  const escaped = selector.replace(/[.]/g, "\\.");
  const m = css.match(new RegExp(`(?:^|\\n)${escaped}\\s*\\{([^}]*)\\}`));
  expect(m, `missing ${selector}`).not.toBeNull();
  return (m as RegExpMatchArray)[1] as string;
}
function px(body: string): number {
  const m = body.match(/font-size:\s*(\d+)px/);
  expect(m).not.toBeNull();
  return Number((m as RegExpMatchArray)[1]);
}

describe("type scale: CSS utilities equal the tokens", () => {
  it("sentence, tag, body, footer, row and numeral sizes", () => {
    expect(px(rule(".type-sentence"))).toBe(wrappedType.sentence.sizePx);
    expect(px(rule(".type-tag"))).toBe(wrappedType.tag.sizePx);
    expect(px(rule(".type-body"))).toBe(wrappedType.body.sizePx);
    expect(px(rule(".type-footer"))).toBe(wrappedType.footer.sizePx);
    expect(px(rule(".type-row"))).toBe(wrappedType.row.sizePx);
    expect(px(rule(".type-row-num"))).toBe(wrappedType.row.numeralSizePx);
  });

  it("nothing on the scale is under 11 px", () => {
    for (const sel of [".type-sentence", ".type-tag", ".type-body", ".type-footer", ".type-row", ".type-row-num"]) {
      expect(px(rule(sel))).toBeGreaterThanOrEqual(11);
    }
  });

  it("the sizes step up: footer and tag, then sentence, then body room, then row, then numeral", () => {
    const sizes = [wrappedType.footer.sizePx, wrappedType.tag.sizePx, wrappedType.sentence.sizePx, wrappedType.row.sizePx, wrappedType.row.numeralSizePx];
    expect(sizes).toEqual([...sizes].sort((a, b) => a - b));
  });

  it("the hero is fitted inside the margins with the height cap and a descender pad", () => {
    const body = rule(".type-hero");
    expect(body).toContain(`${wrappedType.hero.gutterPx}px`);
    expect(body).toContain(`${wrappedType.hero.maxSvh}svh`);
    expect(body).toContain(`padding-bottom: ${wrappedType.hero.padBottomEm}em`);
  });
});

describe("one margin", () => {
  it("--margin is the chrome margin, and the hero gutter is two of them", () => {
    expect(css).toMatch(new RegExp(`--margin:\\s*${wrappedChrome.marginPx}px`));
    expect(wrappedType.hero.gutterPx).toBe(2 * wrappedChrome.marginPx);
  });
});
