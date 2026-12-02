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

  function renderAt(key: string, extrasOverride: Record<string, unknown> = {}): void {
    const model = toSlideViewModel(reportSchema.parse(demoReport), slideExtrasSchema.parse({ ...demoExtras, ...extrasOverride }));
    render(<Deck model={model} />);
    const index = model.slides.findIndex((x) => x.key === key);
    for (let i = 0; i < index; i += 1) fireEvent.keyDown(window, { key: "ArrowRight" });
  }

  it("shows the SOL provenance line on the SOL slide, visibly", () => {
    renderAt("sol-story");
    expect(screen.getByText("SOL/USD daily prices from CoinGecko")).toBeTruthy();
  });

  it("never renders a Tips tile when tips are 0, and renders it when positive", () => {
    renderAt("airdrops-and-fees", { fees: { usd: 84, sol: 0.42, failedCount: 12, tipsUsd: 0 } });
    expect(screen.queryByText("Tips")).toBeNull();
    cleanup();
    renderAt("airdrops-and-fees", { fees: { usd: 84, sol: 0.42, failedCount: 12, tipsUsd: 75 } });
    expect(screen.getByText("Tips")).toBeTruthy();
  });
});
