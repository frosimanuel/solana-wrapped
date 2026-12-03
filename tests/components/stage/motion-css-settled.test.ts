import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const css = readFileSync(new URL("../../../lib/motion/motion.css", import.meta.url), "utf8");
const bare = css.replace(/\/\*[\s\S]*?\*\//g, "");

describe("motion.css data-m staging", () => {
  it("has the settled rule, verbatim declarations", () => {
    const m = bare.match(/\[data-settled="true"\]\s*\[data-m\]\s*\{([^}]*)\}/);
    expect(m).not.toBeNull();
    const body = (m?.[1] ?? "").replace(/\s+/g, " ").trim();
    expect(body).toBe("animation: none; transition: none; opacity: 1; transform: none;");
  });
  it("defines rise, fade and rule staging by data-m", () => {
    for (const v of ["rise", "fade", "rule"]) expect(bare).toContain(`[data-m="${v}"]`);
  });
  it("rise uses the E_OUT curve and has no overshoot or scale", () => {
    expect(bare).toContain("cubic-bezier(0.16, 1, 0.3, 1)");
    expect(bare).not.toMatch(/@keyframes m-rise[^}]*scale\(1\.[1-9]/);
  });
  it("marks m-stamp and m-draw-clip retired", () => {
    expect(css).toMatch(/retired[\s\S]*m-stamp/i);
    expect(css).toMatch(/m-draw-clip/);
  });
  it("kills data-m under reduced motion", () => {
    const reduced = bare.slice(bare.indexOf("@media (prefers-reduced-motion: reduce)"));
    expect(reduced).toContain("[data-m]");
  });
  it("pauses data-m inside a body that is not running, except the header label (lane F7)", () => {
    const m = bare.match(/\[data-run="false"\]\s*\[data-m\]:not\(([^)]*)\)\s*\{([^}]*)\}/);
    expect(m).not.toBeNull();
    expect(m?.[1]).toContain("header");
    expect(m?.[2]).toContain("animation-play-state: paused");
  });
});
