import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// PL2 (D-059): the stage shows no straight or box edge that is not a component's own border. These are structural
// checks on the layers and gradients; the screenshots in the lane report are the proof on pixels.
const css = readFileSync(join(process.cwd(), "components/stage/stage.css"), "utf8");
const cardSlide = readFileSync(join(process.cwd(), "components/slides/CardSlide.tsx"), "utf8");

function block(selectorStart: string): string {
  const at = css.indexOf(selectorStart);
  expect(at).toBeGreaterThanOrEqual(0);
  return css.slice(at, css.indexOf("}", at) + 1);
}

describe("card hero layer has no box edge", () => {
  it("CardSlide puts the fade class on the hero layer and no longer masks it with the ring alone", () => {
    expect(cardSlide).toContain("card-art-fade");
    expect(cardSlide).not.toMatch(/maskImage:\s*CARD_ART_EDGE_MASK/);
  });
  it("the base rule intersects the radial ring with a vertical fade to transparent at top and bottom", () => {
    const rule = block(".card-art-fade {");
    expect(rule).toContain("radial-gradient");
    expect(rule).toMatch(/linear-gradient\(to bottom, transparent, black/);
    expect(rule).toContain("mask-composite: intersect");
  });
  it("from 768 px the layer also fades at left and right (the frame sits inside the page, no flat panel on the aura)", () => {
    const at = css.indexOf("@media (min-width: 768px)");
    expect(at).toBeGreaterThanOrEqual(0);
    const rule = css.slice(at, css.indexOf("\n}\n", at));
    expect(rule).toContain(".card-art-fade");
    expect(rule).toMatch(/linear-gradient\(to right, transparent, black/);
  });
});
