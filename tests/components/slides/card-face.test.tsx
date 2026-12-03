// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import mihaoJson from "@/fixtures/report/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ.json";
import { CARD_FACE_BOX, CARD_FACE_FIT_CLASS, CardFace } from "@/components/slides/CardFace";
import { buildSharePayload } from "@/lib/api/share-card";
import { buildCardModel, genericCardModel } from "@/lib/card/model";
import { ATTRIBUTION_TEXT } from "@/lib/content/attribution";
import { reportSchema } from "@/lib/report/types";

afterEach(cleanup);

const model = buildCardModel(buildSharePayload(reportSchema.parse(mihaoJson), 0));

describe("CardFace equals the card model", () => {
  it("shows the headline, label, lines, period, handle and attribution of the model, as the share image does", () => {
    const { container } = render(<CardFace model={model} />);
    const text = container.textContent ?? "";
    expect(text).toContain(model.headline);
    expect(text).toContain(model.label);
    for (const line of model.lines) expect(text).toContain(line.text);
    expect(text).toContain(model.period);
    expect(text).toContain(model.handle);
    expect(text).toContain(ATTRIBUTION_TEXT);
  });

  it("keeps the missed sale: the face leads with the same multiple the image leads with (D-042)", () => {
    expect(model.moment).toBe("missed");
    render(<CardFace model={model} />);
    expect(screen.getByTestId("card-face-headline").textContent).toBe(model.headline);
  });

  it("is a 4:5 box whose height follows the fold rule", () => {
    const { container } = render(<CardFace model={model} />);
    expect(CARD_FACE_BOX.aspectRatio.replace(/\s/g, "")).toBe("4/5");
    expect(CARD_FACE_BOX.height).toBe("min(409px, calc(100dvh - 310px))");
    expect((container.firstElementChild as HTMLElement).className).toContain("h-full");
  });

  it("stages its label on the card beat", () => {
    render(<CardFace model={model} />);
    const label = screen.getByTestId("card-face-label");
    expect(label.getAttribute("data-m")).toBe("fade");
    expect(label.style.getPropertyValue("--d")).toBe("720");
  });

  it("renders the generic model without a handle row or tokens", () => {
    const { container } = render(<CardFace model={genericCardModel()} />);
    expect(container.textContent).toContain(genericCardModel().headline);
  });

  it("has one accent block and no radius, shadow or gradient classes", () => {
    const { container } = render(<CardFace model={model} />);
    expect(container.querySelectorAll(".bg-accent")).toHaveLength(1);
    expect(container.innerHTML).not.toMatch(/rounded|shadow|gradient/);
  });

  it("puts the brand and handle on one line and the period on its own, neither may wrap (F2, m4)", () => {
    const { container } = render(<CardFace model={model} />);
    const header = container.querySelector("section > div") as HTMLElement;
    expect(header.className).toContain("flex-col");
    expect(header.children).toHaveLength(2);
    const kicker = header.children[0] as HTMLElement;
    const period = header.children[1] as HTMLElement;
    expect(kicker.textContent).toBe(`Solana Wrapped / ${model.handle}`);
    expect(period.textContent).toBe(model.period);
    expect(kicker.className).toContain("whitespace-nowrap");
    expect(period.className).toContain("whitespace-nowrap");
  });

  it("shrinks on short screens so the face and Share fit the body (F2, M1 and m8)", () => {
    expect(CARD_FACE_FIT_CLASS).toContain("[@media(max-height:720px)]:max-h-");
    expect(CARD_FACE_FIT_CLASS).toContain("[@media(min-width:768px)_and_(max-height:859px)]:max-h-");
  });
});
