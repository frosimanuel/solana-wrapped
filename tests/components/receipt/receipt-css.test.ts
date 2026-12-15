import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

function rule(css: string, selector: string): string {
  const start = css.indexOf(`${selector} {`);
  expect(start).toBeGreaterThanOrEqual(0);
  return css.slice(start, css.indexOf("}", start));
}

describe("receipt.css", () => {
  const css = readFileSync(join(process.cwd(), "components/receipt/receipt.css"), "utf8");

  it("balances the display title, so no single word is left on its own line at 375", () => {
    expect(rule(css, ".receipt-h1")).toMatch(/text-wrap:\s*balance;/);
  });
});
