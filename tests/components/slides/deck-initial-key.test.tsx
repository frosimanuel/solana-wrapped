// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { Deck } from "@/components/slides/Deck";
import demoExtras from "@/fixtures/report/demo-extras.json";
import demoReport from "@/fixtures/report/demo-report.json";
import { reportSchema } from "@/lib/report/types";
import { slideExtrasSchema } from "@/lib/slides/extras";
import { toSlideViewModel } from "@/lib/slides/view-model";

beforeEach(() => window.localStorage.setItem("sw:reduce-motion", "1"));
afterEach(() => {
  cleanup();
  window.localStorage.clear();
});

const model = toSlideViewModel(reportSchema.parse(demoReport), slideExtrasSchema.parse(demoExtras));

function openedHeadline(initialKey?: string): string {
  render(<Deck model={model} initialKey={initialKey} />);
  return screen.getByTestId("slide-body").textContent ?? "";
}

describe("Deck initialKey (/dev/deck &at=)", () => {
  it("opens on the screen with that key", () => {
    const target = model.slides.find((v) => v.key === "graveyard");
    expect(target).toBeDefined();
    const text = openedHeadline("graveyard");
    cleanup();
    const first = openedHeadline();
    expect(text).not.toBe(first);
  });

  it("an unknown key opens on the first screen", () => {
    const unknown = openedHeadline("nope");
    cleanup();
    expect(unknown).toBe(openedHeadline());
  });
});
