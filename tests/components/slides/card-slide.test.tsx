// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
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

  // Wave 2 share-loop: under the face, three actions (Share, Post on X, Challenge a friend), then "More", which holds
  // the closing line, the receipt block and everything else that used to sit under the card. Nothing is removed.
  it("puts the three actions right under the card and keeps the receipt and closing line under More", () => {
    const { container } = render(
      <ShareProvider value={async () => "job"}>
        <CardSlide view={view} model={model} />
      </ShareProvider>,
    );
    const card = container.querySelector("[data-slot=card-arrival]");
    const share = screen.getByTestId("share-primary");
    const follows = (a: Node | null | undefined, b: Node): boolean => a !== null && a !== undefined && (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;
    expect(follows(card, share)).toBe(true);
    expect(follows(share, screen.getByTestId("post-on-x"))).toBe(true);
    expect(follows(screen.getByTestId("post-on-x"), screen.getByTestId("challenge-friend"))).toBe(true);
    expect(container.querySelector("[data-slot=take-it-with-you]")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /More/ }));
    const closing = container.querySelector("[data-slot=card-closing]");
    expect(closing?.textContent).toBe("That's the story. Your receipt is next door.");
    const block = container.querySelector("[data-slot=take-it-with-you]");
    expect(block).not.toBeNull();
    expect(card?.contains(block)).toBe(false);
    expect(follows(share, block as Node)).toBe(true);
    expect(screen.getByRole("link", { name: /download the file/i }).getAttribute("href")).toBe(`/api/receipt/${report.address}?format=md`);
    expect(screen.getByRole("link", { name: "Try another wallet" }).getAttribute("href")).toBe("/?focus=address");
  });

  it("offers Share in demo mode too, with no job: the deck link", () => {
    const { container } = render(<CardSlide view={view} model={model} />);
    expect(screen.getByTestId("share-primary")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /More/ }));
    expect(container.querySelector("[data-slot=take-it-with-you]")).not.toBeNull();
  });

  it("the mihao card leads with the dollars: $9,672 left behind, 12x once in the line under it", () => {
    const { container } = render(<CardSlide view={view} model={model} />);
    const hero = container.querySelector(".card-v3-row[data-hero=true]");
    expect(hero?.querySelector(".card-v4-figure")?.textContent).toBe("$9,672");
    expect(hero?.querySelector(".card-v4-rest")?.textContent).toBe("left behind");
    const line = hero?.querySelector("[data-testid=card-hero-line]")?.textContent ?? "";
    expect(line).toMatch(/^Sold .*MIHAO .* before it went 12x\.$/);
    expect(hero?.textContent?.match(/12x/g)).toHaveLength(1);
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
