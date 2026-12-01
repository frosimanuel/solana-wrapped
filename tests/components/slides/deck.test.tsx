// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { Deck } from "@/components/slides/Deck";
import demoExtras from "@/fixtures/report/demo-extras.json";
import demoReport from "@/fixtures/report/demo-report.json";
import { reportSchema } from "@/lib/report/types";
import { slideExtrasSchema } from "@/lib/slides/extras";
import { toSlideViewModel } from "@/lib/slides/view-model";
import { ATTRIBUTION_TEXT } from "@/lib/content/attribution";

afterEach(cleanup);

describe("Deck (demo wallet)", () => {
  it("renders all 12 slides one by one, each with the attribution and a drawer trigger", () => {
    const model = toSlideViewModel(reportSchema.parse(demoReport), slideExtrasSchema.parse(demoExtras));
    render(<Deck model={model} />);
    for (let i = 0; i < model.slides.length; i += 1) {
      expect(screen.getByLabelText(ATTRIBUTION_TEXT)).toBeTruthy();
      expect(screen.getByRole("button", { name: "How we computed this" })).toBeTruthy();
      expect(screen.getByTestId("slide-body").textContent?.length).toBeGreaterThan(0);
      fireEvent.keyDown(window, { key: "ArrowRight" });
    }
    expect(model.slides).toHaveLength(12);
  });
});
