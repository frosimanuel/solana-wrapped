// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CardSlide } from "@/components/slides/CardSlide";
import { cardRows } from "@/components/slides/CardFace";
import { reportSchema } from "@/lib/report/types";
import { toSlideViewModel, type CardSlide as CardView } from "@/lib/slides/view-model";

vi.mock("@/lib/art/manifest", async (importOriginal) =>
  (await import("../../helpers/art-all-generated")).allArtGenerated(await importOriginal<typeof import("@/lib/art/manifest")>()),
);

afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
});

const WALLETS = [
  "5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ",
  "FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND",
  "28K7hJPL1KQx1ioTa2tUwA5Kzie9C5dCkFTDTuMYRV8K",
  "HfzGPZXFHfu1qfp73yAhiyY5J4Ah2UR9WoLXPSRpYgMS",
] as const;

function cardViewOf(address: string): CardView {
  const json = JSON.parse(readFileSync(`fixtures/report/${address}.json`, "utf8")) as unknown;
  const found = toSlideViewModel(reportSchema.parse(json)).slides.find((s): s is CardView => s.key === "card");
  if (found === undefined || found.data === null) throw new Error(`card slide missing for ${address}`);
  return found;
}

/**
 * The rule for "no empty block": D-068 hides every art id that is not generated, and the face is flex column. An empty
 * block is a direct child of the face that carries no text. With no art, every flow child of the face (title, facts)
 * must carry text, so nothing is left to hold a flexible empty gap between the title and the facts.
 */
describe("the card face with no generated art is type-led and full (D-068)", () => {
  for (const address of WALLETS) {
    it(`${address.slice(0, 4)}: the title and every fact equal the view, and no direct child of the face is an empty block`, () => {
      vi.stubEnv("ART_GATE", "real");
      const view = cardViewOf(address);
      if (view.data === null) throw new Error("no data");
      const { container } = render(<CardSlide view={view} />);
      const face = container.querySelector(".kit-card");
      if (face === null) throw new Error("face missing");
      expect(face.getAttribute("data-layout")).toBe("type");
      expect(container.querySelector(".kit-card-title")?.textContent).toBe(view.data.archetype.title);
      const shown = Array.from(container.querySelectorAll(".card-v3-row")).map((li) => li.textContent);
      expect(shown).toEqual(cardRows(view.data).map((r) => `${r.num}${r.text}`));
      expect(container.textContent).toContain(view.data.shortAddress);
      const empty = Array.from(face.children).filter((el) => !el.classList.contains("kit-card-comet") && (el.textContent ?? "").trim() === "");
      expect(empty.map((el) => el.className)).toEqual([]);
    });
  }

  it("the rows share the face height (flex: 1 each) and the title is at hero scale, so the stack spans top to bottom", () => {
    const css = readFileSync("components/slides/card-motion.css", "utf8");
    const rowsRule = css.slice(css.indexOf('.card-v3[data-layout="type"] .card-v3-rows'));
    expect(rowsRule.slice(0, rowsRule.indexOf("}"))).toMatch(/flex:\s*1/);
    const rowRule = css.slice(css.indexOf('.card-v3[data-layout="type"] .card-v3-row {'));
    expect(rowRule.slice(0, rowRule.indexOf("}"))).toMatch(/flex:\s*1/);
    const titleRule = css.slice(css.indexOf('.card-v3[data-layout="type"] .kit-card-title'));
    expect(titleRule.slice(0, titleRule.indexOf("}"))).toMatch(/font-size:\s*clamp\([^)]*1[4-9]cqi/);
  });

  it("draws no decorative shape: no svg, no emblem slot, no overlay image on the face", () => {
    vi.stubEnv("ART_GATE", "real");
    const { container } = render(<CardSlide view={cardViewOf(WALLETS[0])} />);
    expect(container.querySelector(".kit-card svg")).toBeNull();
    expect(container.querySelector(".kit-card-emblem")).toBeNull();
    expect(container.querySelector("img")).toBeNull();
  });
});

describe("the card face with generated art keeps today's layout", () => {
  it("keeps the hero wrapper, the emblem slot and the overlay", () => {
    const { container } = render(<CardSlide view={cardViewOf(WALLETS[0])} />);
    expect(container.querySelector('[data-testid="card-hero-wrap"]')).not.toBeNull();
    expect(container.querySelector(".kit-card")?.getAttribute("data-layout")).toBe("art");
    expect(container.querySelector(".kit-card-emblem")).not.toBeNull();
    expect(container.querySelector('img[data-art="card.overlay-1"]')).not.toBeNull();
  });
});
