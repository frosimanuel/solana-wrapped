// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { Backdrop } from "@/components/stage/Backdrop";
import { FIELDS, GLOWS, type FieldName } from "@/lib/design/fields";

afterEach(cleanup);

const NAMES = Object.keys(FIELDS) as FieldName[];
const root = process.cwd();
const stageCss = readFileSync(join(root, "components/stage/stage.css"), "utf8");
const globalsCss = readFileSync(join(root, "app/globals.css"), "utf8");

// Clauses: D-059 (the aura replaces the grainy forms: two plate layers per set, live grain under the text, reduced
// motion still, hold stops every loop, transform and opacity only, no live blur). Plates and calm zone are pinned in
// aura-plates.test.ts; behavior in aura.test.tsx.
describe("Backdrop aura (D-059)", () => {
  it.each(NAMES)("%s renders the aura: two decorative plate images and a grain layer", (name) => {
    render(<Backdrop field={name} />);
    const backdrop = screen.getByTestId("backdrop");
    expect(backdrop.querySelectorAll('[data-testid="aura-layer"] img').length).toBe(2);
    expect(backdrop.querySelector('[data-testid="grain"]')).not.toBeNull();
    backdrop.querySelectorAll("img").forEach((img) => expect(img.getAttribute("alt")).toBe(""));
    expect(backdrop.getAttribute("aria-hidden")).toBe("true");
  });
  it("is decorative: no pointer events, no text, no focusable element", () => {
    render(<Backdrop field="sun" />);
    const el = screen.getByTestId("backdrop");
    expect(el.className).toContain("pointer-events-none");
    expect(el.textContent).toBe("");
    expect(el.querySelectorAll("a,button,input,[tabindex]").length).toBe(0);
  });
  it("shows the old field's aura during a flood, with the bloom of the new one on top", () => {
    render(<Backdrop field="mint" flood={{ dir: "fwd", from: "coral", id: 1 }} />);
    const layer = screen.getByTestId("backdrop").querySelector('[data-testid="aura-layer"]');
    expect(layer?.getAttribute("data-aura-field")).toBe("coral");
    expect(screen.getByTestId("bloom").querySelectorAll("img").length).toBe(2);
  });
  it("keeps the layer count small during a flood (at most 40)", () => {
    render(<Backdrop field="mint" flood={{ dir: "fwd", from: "coral", id: 1 }} />);
    expect(screen.getByTestId("backdrop").querySelectorAll("*").length).toBeLessThanOrEqual(40);
  });
});

describe("glow tokens (D-059)", () => {
  it.each(NAMES)("%s: the CSS tokens mirror the two lead aura hues in lib/design/fields.ts", (name) => {
    const start = globalsCss.indexOf(`[data-field="${name}"] {`);
    const body = globalsCss.slice(start, globalsCss.indexOf("}", start));
    expect(body).toContain(`--glow-a: ${GLOWS[name].a};`);
    expect(body).toContain(`--glow-b: ${GLOWS[name].b};`);
  });
  it.each(NAMES)("%s: the aura stops differ from each other and from the base", (name) => {
    expect(new Set(GLOWS[name].stops).size).toBe(GLOWS[name].stops.length);
    expect(GLOWS[name].stops).not.toContain(FIELDS[name].field);
  });
});

describe("motion rules in the stylesheet (D-059)", () => {
  it("plates, layers, follow and grain are still under prefers-reduced-motion and under data-reduced-motion", () => {
    expect(stageCss).toMatch(/@media \(prefers-reduced-motion: reduce\)\s*\{[^}]*\.sw-aura-plate[^}]*\.sw-grain[^}]*animation:\s*none/);
    expect(stageCss).toMatch(/\[data-reduced-motion="true"\] \.sw-aura-plate,[^{]*\.sw-grain\s*\{\s*animation:\s*none/);
  });
  it("hold to pause stops every loop under the stage root (the aura is CSS, so it pauses for free)", () => {
    expect(stageCss).toMatch(/\[data-paused="true"\] \*[^{]*\{\s*animation-play-state:\s*paused !important/);
    expect(stageCss).toMatch(/\[data-transitioning="true"\] \.sw-aura-plate\s*\{/);
    // The grain keeps boiling through a slide change: freezing it on every tap read as a stutter.
    expect(stageCss).not.toMatch(/\[data-transitioning="true"\] \.sw-grain/);
  });
  it("animates transform and opacity only, with no blur and no hue-rotate", () => {
    const block = stageCss.slice(stageCss.lastIndexOf("/*", stageCss.indexOf("Backdrop aura and motion"))).replace(/\/\*[\s\S]*?\*\//g, "");
    expect(block).not.toMatch(/filter\s*:|backdrop-filter|blur\(|hue-rotate/);
    const keyframes = block.match(/@keyframes sw-(aura-breathe|aura-drift|boil)\s*\{[\s\S]*?\n\}/g) ?? [];
    expect(keyframes.length).toBe(3);
    // The field crossfade is an opacity transition, so a layer that starts leaving mid-fade never restarts at full.
    expect(block).toMatch(/\.sw-aura-layer\s*\{[^}]*transition:\s*opacity var\(--sw-aura-fade\)/);
    expect(block).toMatch(/@starting-style\s*\{\s*\.sw-aura-layer\[data-state="entering"\]\s*\{\s*opacity:\s*0/);
    for (const kf of keyframes) {
      const props = Array.from(kf.matchAll(/([a-z-]+)\s*:/g)).map((m) => m[1]);
      for (const p of props) expect(["transform", "opacity"]).toContain(p);
    }
  });
  it("breathes 1.00 to 1.05 over 8 to 10 s", () => {
    expect(stageCss).toMatch(/@keyframes sw-aura-breathe[\s\S]*scale\(1\);[\s\S]*scale\(1\.05\)/);
    expect(stageCss).toMatch(/sw-aura-plate-a\s*\{\s*animation:\s*sw-aura-breathe (8|9|10)s/);
  });
  it("the boiling grain steps at about 11 fps, is clipped by the Backdrop and sits under the screen", () => {
    expect(stageCss).toMatch(/\.sw-grain\s*\{[^}]*animation:\s*sw-boil 1000ms steps\(1, end\) infinite/);
    const steps = stageCss.match(/@keyframes sw-boil\s*\{[\s\S]*?\n\}/)?.[0].match(/translate3d/g) ?? [];
    expect(steps.length).toBeGreaterThanOrEqual(10);
    expect(steps.length).toBeLessThanOrEqual(12);
    expect(stageCss).toMatch(/\.sw-grain\s*\{[^}]*inset:\s*-48px/);
    expect(stageCss).toContain("/aura/grain.webp");
    expect(render(<Backdrop field="sun" />).getByTestId("backdrop").className).toContain("overflow-hidden");
  });
  it("a surface with a live grain of 0 runs no animation", () => {
    expect(stageCss).toMatch(/@container style\(--grain-live-opacity: 0\)\s*\{\s*\.sw-grain\s*\{[^}]*animation:\s*none/);
  });
  it("the static grain on other .field surfaces uses the generated texture and never gets a negative inset", () => {
    const rule = globalsCss.match(/\.field::after\s*\{[^}]*\}/)?.[0] ?? "";
    expect(rule).toContain("/textures/grain-fine.webp");
    expect(rule).toMatch(/inset:\s*0;/);
    expect(rule).toMatch(/z-index:\s*0/);
    expect(rule).toMatch(/pointer-events:\s*none/);
  });
});
