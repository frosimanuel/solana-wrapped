// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import mihaoJson from "@/fixtures/report/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ.json";
import { CardSlide } from "@/components/slides/CardSlide";
import { ShareProvider } from "@/components/slides/share-context";
import { buildSharePayload } from "@/lib/api/share-card";
import { buildCardModel } from "@/lib/card/model";
import { reportSchema } from "@/lib/report/types";
import { toSlideViewModel, type CardSlide as CardView } from "@/lib/slides/view-model";

afterEach(cleanup);

const report = reportSchema.parse(mihaoJson);
const model = buildCardModel(buildSharePayload(report, 0));
const view = toSlideViewModel(report).slides.find((s): s is CardView => s.key === "card");
if (view === undefined) throw new Error("card slide missing");

// Rewritten for direction section 8 (screen 7): the slide is drawn from the view model; the old block pinned the face
// text of the share-image model and the "falls back to the view's own rows" path with SlideFrame and Spec.
describe("CardSlide on the lime field", () => {
  it("shows the setup line and a card titled with the archetype", () => {
    render(<CardSlide view={view} model={model} />);
    expect(screen.getByTestId("card-setup").textContent).toBe(view.setup);
    const data = view.data;
    if (data === null) throw new Error("card data missing");
    expect(screen.getByLabelText("Your card").textContent).toContain(data.archetype.title);
  });

  it("lands the face with Share immediately available outside the animated box", () => {
    const { container } = render(
      <ShareProvider value={async () => "job"}>
        <CardSlide view={view} model={model} />
      </ShareProvider>,
    );
    const card = container.querySelector("[data-slot=card-arrival]");
    expect(card?.contains(screen.getByLabelText("Your card"))).toBe(true);
    const share = screen.getByRole("button", { name: "Share" });
    expect(card?.contains(share)).toBe(false);
    expect(share.closest(".card-stage")).toBeNull();
  });

  it("keeps the privacy disclosure in the drawer notes, not on the face", () => {
    expect(view.provenance.notes).toContain("Only a short address shows on the image.");
    const { container } = render(<CardSlide view={view} model={model} />);
    expect(container.textContent).not.toContain("Only a short address");
  });

  // W1.4 + W1.7: under the face, the closing line, then the receipt block, then Share one rank below the file rows.
  it("closes the card with the receipt line and hands over the file before Share", () => {
    const { container } = render(
      <ShareProvider value={async () => "job"}>
        <CardSlide view={view} model={model} />
      </ShareProvider>,
    );
    const closing = container.querySelector("[data-slot=card-closing]");
    expect(closing?.textContent).toBe("That's the story. Your receipt is next door.");
    const block = container.querySelector("[data-slot=take-it-with-you]");
    expect(block).not.toBeNull();
    const card = container.querySelector("[data-slot=card-arrival]");
    expect(card?.contains(block)).toBe(false);
    const share = screen.getByRole("button", { name: "Share" });
    const follows = (a: Node | null | undefined, b: Node): boolean => a !== null && a !== undefined && (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;
    expect(follows(card, closing as Node)).toBe(true);
    expect(follows(closing, block as Node)).toBe(true);
    expect(follows(block, share)).toBe(true);
    expect(screen.getByRole("link", { name: /download the file/i }).getAttribute("href")).toBe(`/api/receipt/${report.address}?format=md`);
  });

  it("shows the receipt block in demo mode too, where there is nothing to share", () => {
    const { container } = render(<CardSlide view={view} model={model} />);
    expect(container.querySelector("[data-slot=take-it-with-you]")).not.toBeNull();
    expect(screen.queryByRole("button", { name: "Share" })).toBeNull();
  });

  it("with no data shows the empty sentence, with no card", () => {
    const { container } = render(<CardSlide view={{ ...view, data: null, emptyText: "Nothing to wrap yet." }} />);
    expect(container.querySelector("[data-slot=card-arrival]")).toBeNull();
    expect(screen.getByText("Nothing to wrap yet.")).toBeTruthy();
  });
});

describe("cardModelForReport", () => {
  it("is the model the share route builds from the stored payload", async () => {
    const { cardModelForReport } = await import("@/lib/card/slide-model");
    expect(cardModelForReport(report)).toEqual(model);
  });
});
