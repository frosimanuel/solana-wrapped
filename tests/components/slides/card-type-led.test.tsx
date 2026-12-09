// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CardFace, cardFaceContent, cardRows, type CardData } from "@/components/slides/CardFace";
import { CardSlide } from "@/components/slides/CardSlide";
import { ARCHETYPE_TITLES, type ArchetypeId } from "@/lib/slides/archetype";
import { reportSchema } from "@/lib/report/types";
import { toSlideViewModel, type CardSlide as CardView } from "@/lib/slides/view-model";

// R1-01 replaces the D-068 type-led cream face: the face is the night card with the persona's chrome object (a shipped
// still per archetype, not a manifest placeholder, so it shows under the real art gate too), the title, one hero line
// and the other rows. The D-068 rules that stay: no empty block, nothing drawn by code, every fact equals the view.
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

function block(css: string, selector: string): string {
  const at = css.indexOf(`${selector} {`);
  if (at < 0) throw new Error(`no rule for ${selector}`);
  return css.slice(at, css.indexOf("}", at));
}

describe("the persona card face (R1-01)", () => {
  for (const address of WALLETS) {
    it(`${address.slice(0, 4)}: the persona still, the title, every fact of the view, one hero, and no empty block`, () => {
      vi.stubEnv("ART_GATE", "real");
      const view = cardViewOf(address);
      if (view.data === null) throw new Error("no data");
      const { container } = render(<CardSlide view={view} />);
      const face = container.querySelector(".card-v4");
      if (face === null) throw new Error("face missing");
      expect(face.getAttribute("data-persona")).toBe(view.data.archetype.id);
      expect(container.querySelector('[data-testid="card-persona-art"] img')?.getAttribute("src")).toBe(`/card-art/persona/${view.data.archetype.id}.webp`);
      expect(container.querySelector(".kit-card-title")?.textContent).toBe(view.data.archetype.title);
      const rows = Array.from(container.querySelectorAll(".card-v3-row"));
      expect(rows.map((li) => li.textContent)).toEqual(cardRows(view.data).map((r) => `${r.num}${r.text}`));
      expect(rows.filter((li) => li.getAttribute("data-hero") === "true")).toHaveLength(1);
      expect(container.textContent).toContain(view.data.shortAddress);
      // The art band is decorative and holds only the image; every other child of the face carries text.
      const empty = Array.from(face.children).filter((el) => el.getAttribute("data-testid") !== "card-persona-art" && (el.textContent ?? "").trim() === "");
      expect(empty.map((el) => el.className)).toEqual([]);
    });
  }

  it("shows each archetype's own still", () => {
    const data = cardViewOf(WALLETS[0]).data as CardData;
    for (const id of Object.keys(ARCHETYPE_TITLES) as ArchetypeId[]) {
      const { container, unmount } = render(<CardFace data={{ ...data, archetype: { ...data.archetype, id, title: ARCHETYPE_TITLES[id] } }} />);
      expect(container.querySelector('[data-testid="card-persona-art"] img')?.getAttribute("src")).toBe(`/card-art/persona/${id}.webp`);
      expect(container.querySelector('[data-testid="card-persona-art"]')?.getAttribute("aria-hidden")).toBe("true");
      unmount();
    }
  });

  it("the fallback hero is the view's moment, the lead line", () => {
    const data = cardViewOf(WALLETS[0]).data as CardData;
    const content = cardFaceContent(data, null);
    const hero = content.rows[content.heroIndex];
    expect(data.moment === "" ? content.heroIndex : hero?.text).toBe(data.moment === "" ? 0 : data.moment);
  });

  it("the hero row's figure is set in the display face, and its text stays the row's text", () => {
    const data = cardViewOf(WALLETS[2]).data as CardData;
    const { container } = render(<CardFace data={data} />);
    const hero = container.querySelector('.card-v3-row[data-hero="true"]');
    const { rows, heroIndex } = cardFaceContent(data, null);
    expect(hero?.textContent).toBe(`${rows[heroIndex]?.num}${rows[heroIndex]?.text}`);
  });

  it("CSS: the art band takes the leftover height, the hero moves first and drops its number, the figure is big in the accent", () => {
    const css = readFileSync("components/slides/card-motion.css", "utf8");
    expect(block(css, ".card-v4-art")).toMatch(/flex:\s*1 1 auto/);
    expect(block(css, ".card-v4-art")).toMatch(/min-height:\s*0/);
    expect(block(css, ".card-v4-art img")).toMatch(/object-fit:\s*contain/);
    expect(block(css, ".card-v4-art img")).toMatch(/mask-image/);
    expect(block(css, '.card-v3-row[data-hero="true"]')).toMatch(/order:\s*-1/);
    expect(block(css, '.card-v3-row[data-hero="true"] .card-v3-num')).toMatch(/display:\s*none/);
    expect(block(css, ".card-v4-figure")).toMatch(/color:\s*var\(--accent\)/);
    expect(block(css, ".card-v4-figure")).toMatch(/font-size:\s*clamp\([^)]*cqi/);
    expect(block(css, ".card-v4")).toMatch(/background:\s*var\(--field\)/);
  });

  it("draws no decorative shape: no svg, no emblem slot, no overlay; the only image is the persona still", () => {
    vi.stubEnv("ART_GATE", "real");
    const { container } = render(<CardSlide view={cardViewOf(WALLETS[0])} />);
    expect(container.querySelector(".card-v4 svg")).toBeNull();
    expect(container.querySelector(".kit-card-emblem")).toBeNull();
    expect(container.querySelector('img[data-art="card.overlay-1"]')).toBeNull();
    expect(Array.from(container.querySelectorAll("img")).map((img) => img.getAttribute("src"))).toEqual([`/card-art/persona/${cardViewOf(WALLETS[0]).data?.archetype.id}.webp`]);
  });
});
