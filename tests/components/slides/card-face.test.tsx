// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import mihaoJson from "@/fixtures/report/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ.json";
import { CARD_FACE_BOX, CARD_FACE_FIT_CLASS, CardFace, cardRows, type CardData } from "@/components/slides/CardFace";
import { reportSchema } from "@/lib/report/types";
import { toSlideViewModel, type CardSlide as CardView } from "@/lib/slides/view-model";

afterEach(cleanup);

const view = toSlideViewModel(reportSchema.parse(mihaoJson)).slides.find((s): s is CardView => s.key === "card");
if (view === undefined || view.data === null) throw new Error("card slide missing");
const data: CardData = view.data;

// Rewritten for direction section 8 (screen 7): the face is the trading card built from the view model, not the share
// image model (the old "CardFace equals the card model" block pinned bg-bg, border-line and text-label classes).
describe("CardFace is the trading card of the view model", () => {
  // R3 minor: the figure was peach in the deck and lavender on the share images; the face now sets the night accent the images use.
  it("scopes the night field, whose accent the share images draw", () => {
    const { container } = render(<CardFace data={data} />);
    const face = container.querySelector<HTMLElement>(".card-v4");
    expect(face?.getAttribute("data-field")).toBe("night");
  });

  it("titles the card with the archetype in the title slot and shows the short address and period", () => {
    const { container } = render(<CardFace data={data} />);
    expect(container.querySelector(".kit-card-title")?.textContent).toBe(data.archetype.title);
    expect(container.textContent).toContain(data.shortAddress);
    expect(container.textContent).toContain(data.period);
  });

  it("shows the rows of cardRows, numbered, three at most", () => {
    const { container } = render(<CardFace data={data} />);
    const rows = cardRows(data);
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.length).toBeLessThanOrEqual(3);
    const shown = Array.from(container.querySelectorAll(".card-v3-row")).map((li) => li.textContent);
    expect(shown).toEqual(rows.map((r) => `${r.num}${r.text}`));
  });

  it("spans the column's full width (R2-04) and its height follows the fold rule", () => {
    render(<CardFace data={data} />);
    expect(CARD_FACE_BOX.width).toBe("100%");
    expect("aspectRatio" in CARD_FACE_BOX).toBe(false);
    expect(CARD_FACE_BOX.height).toBe("min(409px, calc(100dvh - 310px))");
    expect(screen.getByLabelText("Your card").className).toContain("h-full");
  });

  it("shrinks on short screens so the face and Share fit the body (D-044)", () => {
    expect(CARD_FACE_FIT_CLASS).toContain("[@media(max-height:720px)]:max-h-");
    expect(CARD_FACE_FIT_CLASS).toContain("[@media(min-width:768px)_and_(max-height:859px)]:max-h-");
    // R4-04: the 1.15x desktop frame lays out shorter than the viewport, so it has its own fit from the frame's height.
    expect(CARD_FACE_FIT_CLASS).toContain("[@media(min-width:1024px)_and_(min-height:760px)]:max-h-[calc(min(100dvh-32px,900px)/1.15-350px)]!");
  });

  it("draws no hex color and no old-look class: colors come from the field variables", () => {
    const { container } = render(<CardFace data={data} />);
    expect(container.innerHTML).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(container.innerHTML).not.toMatch(/bg-bg|text-text|border-line|text-meta|text-label/);
  });
});

describe("cardRows", () => {
  const base: CardData = { ...data, chips: [], moment: "" };

  it("keeps trades, then the dead tokens, then the lead line", () => {
    const rows = cardRows({
      ...base,
      chips: [
        { key: "trades", text: "14 trades" },
        { key: "dead", text: "3 dead tokens" },
      ],
      moment: "You sold WIF 4 days before a 12x.",
    });
    expect(rows.map((r) => r.text)).toEqual(["14 trades", "3 dead tokens", "You sold WIF 4 days before a 12x."]);
    expect(rows.map((r) => r.num)).toEqual(["01", "02", "03"]);
  });

  it("leaves the percentile chip off the card (D-036)", () => {
    const rows = cardRows({ ...base, chips: [{ key: "rank", text: "Top 5% of 1,000 sampled wallets" }], moment: "x" });
    expect(rows.map((r) => r.text)).toEqual(["x"]);
  });

  it("drops missing rows and repeated lines, never pads", () => {
    expect(cardRows(base)).toEqual([]);
    const rows = cardRows({ ...base, chips: [{ key: "trades", text: "2 trades" }], moment: "2 trades" });
    expect(rows.map((r) => r.text)).toEqual(["2 trades"]);
  });

  it("never shows more than three rows", () => {
    const rows = cardRows({
      ...base,
      chips: [
        { key: "trades", text: "a" },
        { key: "dead", text: "b" },
        { key: "topToken", text: "c" },
      ],
      moment: "d",
    });
    expect(rows).toHaveLength(3);
  });
});
