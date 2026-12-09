import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// R3-06: the desktop frame is CSS only, and every rule of it sits inside a min-width: 1024px media query, so phones
// and tablets lay out exactly as before.
const css = readFileSync(join(process.cwd(), "components/stage/stage.css"), "utf8");
const at = css.indexOf("---- Desktop frame (R3-06)");

describe("desktop frame", () => {
  it("exists, and nothing of it is outside a 1024 px media query", () => {
    expect(at).toBeGreaterThan(0);
    const tail = css.slice(at);
    const outside = tail.replace(/@media \(min-width: 1024px\)[^{]*\{(?:[^{}]*\{[^{}]*\})*\s*\}/g, "");
    expect(outside).not.toMatch(/\.sw-stage/);
  });

  it("draws a rounded border and a soft shadow, and sets the type 1.15x on tall windows", () => {
    const tail = css.slice(at);
    expect(tail).toContain("border-radius");
    expect(tail).toContain("box-shadow");
    expect(tail).toContain("scale(1.15)");
    expect(tail).toContain("(min-height: 760px)");
  });

  it("puts Previous and Next beside the frame", () => {
    expect(css.slice(at)).toMatch(/\.sw-stage-outside \{[^}]*justify-content: space-between/);
  });
});
