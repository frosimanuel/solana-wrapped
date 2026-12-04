// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { existsSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { Backdrop, FORMS, FORM_SRC } from "@/components/stage/Backdrop";
import { ACCENT_TEXT_ON_FIELD, FIELDS, GLOWS, type FieldName } from "@/lib/design/fields";
import { contrast } from "../../lib/design/wcag";

afterEach(cleanup);

const NAMES = Object.keys(FIELDS) as FieldName[];
const root = process.cwd();
const stageCss = readFileSync(join(root, "components/stage/stage.css"), "utf8");
const globalsCss = readFileSync(join(root, "app/globals.css"), "utf8");

// Clauses: D-051 items 1 (two or three forms per field), 3 (glow contrast), 4 (live grain, under text), 5 (reduced
// motion static, hold stops every loop, no new client JS), 6 (weight caps).
describe("Backdrop forms (D-051 item 1)", () => {
  it.each(NAMES)("%s renders two or three decorative forms with its glow tokens and a texture mask", (name) => {
    render(<Backdrop field={name} />);
    const forms = screen.getByTestId("backdrop").querySelectorAll<HTMLElement>("[data-form]");
    expect(forms.length).toBeGreaterThanOrEqual(2);
    expect(forms.length).toBeLessThanOrEqual(3);
    forms.forEach((el) => {
      expect(["a", "b"]).toContain(el.getAttribute("data-tone"));
      expect(el.style.background).toContain(`--glow-${el.getAttribute("data-tone")}`);
      expect(el.style.maskImage || el.style.getPropertyValue("-webkit-mask-image")).toContain("/textures/form-");
    });
    expect(screen.getByTestId("backdrop").getAttribute("aria-hidden")).toBe("true");
  });
  it("is decorative: no pointer events, no text, no focusable element", () => {
    render(<Backdrop field="sun" />);
    const el = screen.getByTestId("backdrop");
    expect(el.className).toContain("pointer-events-none");
    expect(el.textContent).toBe("");
    expect(el.querySelectorAll("a,button,input,[tabindex]").length).toBe(0);
  });
  it("shows the old field's forms during a flood and swaps to the new field's afterwards", () => {
    const { rerender } = render(<Backdrop field="mint" flood={{ dir: "fwd", from: "coral", id: 1 }} />);
    const during = Array.from(screen.getByTestId("backdrop").querySelectorAll("[data-form]")).map((e) => e.getAttribute("data-form"));
    expect(during).toEqual(FORMS.coral.map((f) => f.form));
    const before = screen.getByTestId("forms");
    rerender(<Backdrop field="mint" />);
    expect(screen.getByTestId("forms")).not.toBe(before); // remounted, so the swell plays once
  });
  it("keeps every loop in range: turn at most 10 degrees, breathing 0.94 to 1.08, 12 to 24 s, distinct clocks per field", () => {
    for (const name of NAMES) {
      for (const f of FORMS[name]) {
        expect(f.turn).toBeLessThanOrEqual(10);
        expect(f.s0).toBeGreaterThanOrEqual(0.94);
        expect(f.s1).toBeLessThanOrEqual(1.08);
        expect(f.dur).toBeGreaterThanOrEqual(12);
        expect(f.dur).toBeLessThanOrEqual(24);
        expect(Math.abs(f.dx)).toBeLessThanOrEqual(8);
        expect(Math.abs(f.dy)).toBeLessThanOrEqual(8);
      }
      expect(new Set(FORMS[name].map((f) => f.dur)).size).toBe(FORMS[name].length);
    }
  });
  it("adds a grain layer inside the Backdrop and no more than 40 small layers during a flood", () => {
    render(<Backdrop field="mint" flood={{ dir: "fwd", from: "coral", id: 1 }} />);
    expect(screen.getByTestId("backdrop").querySelector('[data-testid="grain"]')).not.toBeNull();
    expect(screen.getByTestId("backdrop").querySelectorAll("*").length).toBeLessThanOrEqual(40);
  });
});

describe("glow tokens (D-051 item 3)", () => {
  it.each(NAMES)("%s: ink is at least 4.5 on both glows, accent text at least 3", (name) => {
    for (const tone of ["a", "b"] as const) {
      const glow = GLOWS[name][tone];
      expect(contrast(FIELDS[name].ink, glow)).toBeGreaterThanOrEqual(4.5);
      const accentText = ACCENT_TEXT_ON_FIELD[name];
      if (accentText !== undefined) {
        expect(contrast(accentText, glow)).toBeGreaterThanOrEqual(3);
      }
    }
  });
  it.each(NAMES)("%s: the CSS tokens mirror lib/design/fields.ts", (name) => {
    const start = globalsCss.indexOf(`[data-field="${name}"] {`);
    const body = globalsCss.slice(start, globalsCss.indexOf("}", start));
    expect(body).toContain(`--glow-a: ${GLOWS[name].a};`);
    expect(body).toContain(`--glow-b: ${GLOWS[name].b};`);
  });
  it.each(NAMES)("%s: the two glows differ from each other and from the field", (name) => {
    expect(GLOWS[name].a).not.toBe(GLOWS[name].b);
    expect(GLOWS[name].a).not.toBe(FIELDS[name].field);
    expect(GLOWS[name].b).not.toBe(FIELDS[name].field);
  });
});

describe("texture files (D-051 item 6)", () => {
  const files = [...Object.values(FORM_SRC), "/textures/grain-fine.webp", "/textures/grain-soft.webp"];
  it.each(files)("%s exists, is WebP and is at most 80 KB", (src) => {
    const path = join(root, "public", src);
    expect(existsSync(path)).toBe(true);
    expect(statSync(path).size).toBeLessThanOrEqual(80 * 1024);
    const head = readFileSync(path).subarray(0, 12).toString("latin1");
    expect(head.startsWith("RIFF")).toBe(true);
    expect(head.endsWith("WEBP")).toBe(true);
  });
  it("totals at most 300 KB and every file is documented in docs/design/textures.md", () => {
    const total = files.reduce((sum, src) => sum + statSync(join(root, "public", src)).size, 0);
    expect(total).toBeLessThanOrEqual(300 * 1024);
    const doc = readFileSync(join(root, "docs/design/textures.md"), "utf8");
    for (const src of files) {
      expect(doc).toContain(src.replace("/textures/", ""));
    }
  });
});

describe("motion rules in the stylesheet (D-051 items 4 and 5)", () => {
  it("forms and grain are static under prefers-reduced-motion and under data-reduced-motion", () => {
    expect(stageCss).toMatch(/@media \(prefers-reduced-motion: reduce\)\s*\{[^}]*\.sw-form[^}]*\.sw-grain[^}]*animation:\s*none/);
    expect(stageCss).toMatch(/\[data-reduced-motion="true"\] \.sw-form,[^{]*\.sw-grain\s*\{\s*animation:\s*none/);
  });
  it("hold to pause stops every loop under the stage root", () => {
    expect(stageCss).toMatch(/\[data-paused="true"\] \*[^{]*\{\s*animation-play-state:\s*paused !important/);
  });
  it("animates transform and opacity only, with no blur", () => {
    const block = stageCss.slice(stageCss.indexOf("Backdrop texture and motion"));
    expect(block).not.toMatch(/filter\s*:|backdrop-filter|blur\(/);
    const keyframes = block.match(/@keyframes sw-(drift|swell|boil)\s*\{[\s\S]*?\n\}/g) ?? [];
    expect(keyframes.length).toBe(3);
    for (const kf of keyframes) {
      const props = Array.from(kf.matchAll(/([a-z-]+)\s*:/g)).map((m) => m[1]);
      for (const p of props) {
        expect(["transform", "opacity"]).toContain(p);
      }
    }
  });
  it("the boiling grain steps (a few offsets per second), is clipped by the Backdrop and sits under the screen", () => {
    expect(stageCss).toMatch(/\.sw-grain\s*\{[^}]*animation:\s*sw-boil 800ms steps\(1, end\) infinite/);
    expect(stageCss).toMatch(/@keyframes sw-boil[\s\S]*83\.33%/);
    expect(stageCss).toMatch(/\.sw-grain\s*\{[^}]*inset:\s*-48px/);
    const el = render(<Backdrop field="sun" />).getByTestId("backdrop");
    expect(el.className).toContain("overflow-hidden");
  });
  it("a surface with a live grain of 0 runs no animation", () => {
    expect(stageCss).toMatch(/@container style\(--grain-live-opacity: 0\)\s*\{\s*\.sw-grain\s*\{[^}]*animation:\s*none/);
  });
  it("the static grain on other .field surfaces uses the generated texture and never gets a negative inset", () => {
    const rule = globalsCss.match(/\.field::after\s*\{[^}]*\}/)?.[0] ?? "";
    expect(rule).toContain("/textures/grain-fine.webp");
    expect(rule).toMatch(/inset:\s*0;/);
    expect(rule).not.toContain("feTurbulence");
    expect(rule).toMatch(/z-index:\s*0/);
    expect(rule).toMatch(/pointer-events:\s*none/);
  });
});
