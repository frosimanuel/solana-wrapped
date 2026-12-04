// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { handoffAttrs, measureIns, measureOuts, receiveAttrs } from "@/lib/motion/transitions/handoff";

// Clauses: S3 section 2.3 (attributes, no runtime registry) and 2.4 step 1 and 2 (measure both ends in stage space).
function rect(left: number, top: number, width: number, height: number): DOMRect {
  return { left, top, width, height, right: left + width, bottom: top + height, x: left, y: top, toJSON: () => ({}) };
}
function place(node: HTMLElement, box: DOMRect): void {
  node.getBoundingClientRect = (): DOMRect => box;
}
afterEach(() => {
  document.body.innerHTML = "";
});

describe("attribute helpers", () => {
  it("handoffAttrs writes id, kind, value and numeric as data-handoff-* strings", () => {
    expect(handoffAttrs({ id: "hero", kind: "text", value: "1,204", numeric: 1204 })).toEqual({
      "data-handoff-out": "hero",
      "data-handoff-kind": "text",
      "data-handoff-value": "1,204",
      "data-handoff-numeric": "1204",
    });
  });
  it("omits value and numeric when absent", () => {
    expect(Object.keys(handoffAttrs({ id: "ring", kind: "shape" }))).toEqual(["data-handoff-out", "data-handoff-kind"]);
  });
  it("receiveAttrs writes id, accepted kinds and land mode", () => {
    expect(receiveAttrs({ id: "hero", accepts: ["text", "token"], land: "become" })).toEqual({
      "data-handoff-in": "hero",
      "data-handoff-accepts": "text token",
      "data-handoff-land": "become",
    });
  });
});

describe("measureOuts and measureIns", () => {
  function setup(): { stage: HTMLElement; body: HTMLElement } {
    document.body.innerHTML = `<div id="stage"><div id="body" data-field="sun">
      <p id="hero" data-handoff-out="hero" data-handoff-kind="text" data-handoff-value="14" data-handoff-numeric="14">14</p>
      <i id="ring" data-handoff-out="ring" data-handoff-kind="shape"></i>
      <b id="slot" data-handoff-in="hero" data-handoff-accepts="text token" data-handoff-land="become"></b>
      <u id="junk" data-handoff-out="x" data-handoff-kind="nonsense"></u>
    </div></div>`;
    const stage = document.getElementById("stage") as HTMLElement;
    const body = document.getElementById("body") as HTMLElement;
    place(stage, rect(100, 50, 400, 700));
    place(document.getElementById("hero") as HTMLElement, rect(124, 250, 352, 120));
    place(document.getElementById("ring") as HTMLElement, rect(150, 400, 80, 80));
    place(document.getElementById("slot") as HTMLElement, rect(124, 500, 180, 48));
    return { stage, body };
  }

  it("measureOuts returns stage-space rects, the declared spec, the field and the live node; an invalid kind is skipped", () => {
    const { stage, body } = setup();
    const outs = measureOuts(body, stage);
    expect(outs.map((o) => o.id)).toEqual(["hero", "ring"]);
    const hero = outs[0];
    expect(hero?.rect).toEqual({ x: 24, y: 200, w: 352, h: 120 });
    expect(hero).toMatchObject({ kind: "text", value: "14", numeric: 14, field: "sun" });
    expect(hero?.node).toBe(document.getElementById("hero"));
    expect(outs[1]?.style).toBeNull();
    expect(hero?.style).not.toBeNull();
  });

  it("measureIns returns the accepted kinds, the land mode and the rect", () => {
    const { stage, body } = setup();
    const ins = measureIns(body, stage);
    expect(ins).toHaveLength(1);
    expect(ins[0]).toMatchObject({ id: "hero", accepts: ["text", "token"], land: "become", rect: { x: 24, y: 450, w: 180, h: 48 } });
  });

  it("an empty or missing root yields no hand-offs", () => {
    expect(measureOuts(null, document.body)).toEqual([]);
    expect(measureIns(document.createElement("div"), document.body)).toEqual([]);
  });
});
