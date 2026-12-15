// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { isValidElement, type ReactElement, type ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CardSlide } from "@/components/slides/CardSlide";
import { cardModelForReport } from "@/lib/card/slide-model";
import { heroDisplay, heroRow } from "@/lib/card/model";
import { CardTree } from "@/lib/card/render";
import { reportSchema, type Report } from "@/lib/report/types";
import { toSlideViewModel, type CardSlide as CardView } from "@/lib/slides/view-model";

// D-058 one owner per fact: the card on screen and the share PNG read the same share model, so a user who taps Share
// gets the card they were looking at.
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

function reportOf(address: string): Report {
  return reportSchema.parse(JSON.parse(readFileSync(`fixtures/report/${address}.json`, "utf8")) as unknown);
}

function cardViewOf(report: Report): CardView {
  const found = toSlideViewModel(report).slides.find((s): s is CardView => s.key === "card");
  if (found === undefined || found.data === null) throw new Error("card slide missing");
  return found;
}

type Props = { children?: ReactNode } & Record<string, unknown>;
function texts(node: ReactNode, out: string[] = []): string[] {
  if (typeof node === "string" || typeof node === "number") out.push(String(node));
  else if (Array.isArray(node)) for (const c of node) texts(c, out);
  else if (isValidElement(node)) {
    const el = node as ReactElement<Props>;
    if (typeof el.type === "function") texts((el.type as (p: Props) => ReactNode)(el.props), out);
    else texts(el.props.children, out);
  }
  return out;
}

describe("the card on screen shows exactly what Share renders", () => {
  for (const address of WALLETS) {
    it(`${address.slice(0, 4)}: rows, title, address and period on screen equal the share model's`, () => {
      vi.stubEnv("ART_GATE", "real");
      const report = reportOf(address);
      const model = cardModelForReport(report);
      const { container } = render(<CardSlide view={cardViewOf(report)} model={model} />);
      const shown = Array.from(container.querySelectorAll(".card-v3-row")).map((li) => li.textContent);
      // R2-04: the hero row reads as its big figure and short label (the model's split); the others are the rows verbatim.
      const hero = heroDisplay(model);
      // Wave 2: a missed sale's hero adds its line ("Sold MIHAO 5 days before it went 12x.") under the label.
      const heroLine = hero?.line === undefined ? "" : ` ${hero.line}`;
      const heroText = hero === null ? "" : `${hero.figure === null ? "" : `${hero.figure} `}${hero.rest}${heroLine}`;
      expect(shown).toEqual(model.rows.map((text, i) => `0${i + 1}${i === model.heroIndex ? heroText : text}`));
      expect(container.querySelector(".kit-card-title")?.textContent).toBe(model.archetype);
      expect(container.querySelector(".card-v3-meta")?.textContent).toBe(`${model.handle} · ${model.period}`);
      const heroes = Array.from(container.querySelectorAll(".card-v3-row")).map((li) => li.getAttribute("data-hero"));
      expect(heroes.indexOf("true")).toBe(model.heroIndex);
      expect(heroes.filter((h) => h === "true")).toHaveLength(1);
      expect(container.querySelector('[data-testid="card-persona-art"] img')?.getAttribute("src")).toBe(`/card-art/persona/${model.archetypeId}.webp`);
    });

    it(`${address.slice(0, 4)}: the share PNG's element tree carries the same rows, the hero first and the rest in order`, () => {
      const model = cardModelForReport(reportOf(address));
      const all = texts(<CardTree model={model} variant="poster" />);
      // R1-01: the hero row is the big line (its figure, then its words); the other rows keep their order under it.
      const hero = heroRow(model);
      const heroAt = hero === null ? -1 : all.indexOf(heroDisplay(model)?.rest ?? "");
      if (hero !== null) expect(heroAt).toBeGreaterThanOrEqual(0);
      const others = model.rows.filter((_, i) => i !== model.heroIndex);
      const positions = others.map((row) => all.indexOf(row));
      expect(positions.every((p) => p > heroAt)).toBe(true);
      expect(positions.every((p) => p >= 0)).toBe(true);
      expect([...positions].sort((a, b) => a - b)).toEqual(positions);
      expect(all).toContain(model.archetype ?? "");
    });
  }

  it("with no share model the slide falls back to the view's chips and moment", () => {
    const view = cardViewOf(reportOf(WALLETS[0]));
    const { container } = render(<CardSlide view={view} model={null} />);
    expect(container.querySelectorAll(".card-v3-row").length).toBeGreaterThan(0);
    expect(container.querySelector(".kit-card-title")?.textContent).toBe(view.data?.archetype.title);
  });

  it("a generic or row-less model never blanks the card: the view's rows stand in", () => {
    const view = cardViewOf(reportOf(WALLETS[0]));
    const model = { ...cardModelForReport(reportOf(WALLETS[0])), rows: [] };
    const { container } = render(<CardSlide view={view} model={model} />);
    expect(container.querySelectorAll(".card-v3-row").length).toBeGreaterThan(0);
  });
});
