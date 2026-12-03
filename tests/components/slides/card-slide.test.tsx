// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import mihaoJson from "@/fixtures/report/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ.json";
import { CardSlide } from "@/components/slides/CardSlide";
import { ShareProvider } from "@/components/slides/share-context";
import { buildSharePayload } from "@/lib/api/share-card";
import { buildCardModel } from "@/lib/card/model";
import { BEATS } from "@/lib/motion/beats";
import { reportSchema } from "@/lib/report/types";
import { toSlideViewModel, type CardSlide as CardView } from "@/lib/slides/view-model";

afterEach(cleanup);

const report = reportSchema.parse(mihaoJson);
const model = buildCardModel(buildSharePayload(report, 0));
const view = toSlideViewModel(report).slides.find((s): s is CardView => s.key === "card");
if (view === undefined) throw new Error("card slide missing");

describe("CardSlide with the card model", () => {
  it("shows the face of the model: the card slide and the share image say the same thing", () => {
    render(<CardSlide view={view} model={model} />);
    const face = screen.getByLabelText("Your card");
    expect(face.textContent).toContain(model.headline);
    expect(face.textContent).toContain(model.label);
    expect(model.moment).toBe("missed");
  });

  it("turns the card, then stages Share at 1,800 ms", () => {
    render(
      <ShareProvider value={async () => "job"}>
        <CardSlide view={view} model={model} />
      </ShareProvider>,
    );
    expect(screen.getByTestId("turn-reveal")).toBeTruthy();
    const share = screen.getByTestId("share-reveal");
    expect(share.style.getPropertyValue("--d")).toBe(String(BEATS.card.shareStartMs));
    expect(share.querySelector("button")?.textContent).toBe("Share");
  });

  it("keeps the privacy disclosure in the drawer notes, not on the face or as a subline", () => {
    expect(view.provenance.notes).toContain("Only a short address shows on the image.");
    const { container } = render(<CardSlide view={view} model={model} />);
    expect(container.textContent).not.toContain("Only a short address");
    expect(container.querySelector("header p")).toBeNull();
  });

  it("falls back to the view's own rows when no model is given", () => {
    render(<CardSlide view={view} />);
    expect(screen.queryByTestId("turn-reveal")).toBeNull();
    expect(screen.getByText("Wallet")).toBeTruthy();
  });
});

describe("cardModelForReport", () => {
  it("is the model the share route builds from the stored payload", async () => {
    const { cardModelForReport } = await import("@/lib/card/slide-model");
    expect(cardModelForReport(report)).toEqual(model);
  });
});
