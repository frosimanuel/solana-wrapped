// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import mihaoJson from "@/fixtures/report/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ.json";
import { CardSlide } from "@/components/slides/CardSlide";
import { EndRow } from "@/components/slides/EndRow";
import { METHOD_BEATS } from "@/components/slides/method-beats";
import { ProvenanceDrawer } from "@/components/slides/ProvenanceDrawer";
import { SettleContext, DEFAULT_SETTLE_STATE } from "@/components/stage/use-settle";
import { reportSchema } from "@/lib/report/types";
import { toSlideViewModel, type CardSlide as CardView } from "@/lib/slides/view-model";

vi.mock("@/lib/art/manifest", async (importOriginal) =>
  (await import("../../helpers/art-all-generated")).allArtGenerated(await importOriginal<typeof import("@/lib/art/manifest")>()),
);

afterEach(cleanup);

const vm = toSlideViewModel(reportSchema.parse(mihaoJson));
const view = vm.slides.find((s): s is CardView => s.key === "card");
if (view === undefined || view.data === null) throw new Error("card slide missing");
const data = view.data;

describe("screen 7 card (direction section 8)", () => {
  it("the card title is the archetype title, in the Anton title slot", () => {
    const { container } = render(<CardSlide view={view} />);
    expect(container.querySelector(".kit-card-title")?.textContent).toBe(data.archetype.title);
  });

  it("draws no scribble over the card, so no stroke crosses the rows (replaces the outline clause: the loop crossed the text at 375)", () => {
    const { container } = render(
      <SettleContext.Provider value={{ ...DEFAULT_SETTLE_STATE, settled: true }}>
        <CardSlide view={view} />
      </SettleContext.Provider>,
    );
    expect(container.querySelector(".card-outline")).toBeNull();
    expect(container.querySelectorAll("[data-testid='card-setup'] ~ * svg path.kit-scribble-path, .card-v4 .kit-scribble").length).toBe(0);
  });

  it("keeps the screen container free of any background (the backdrop shows through, D-051)", () => {
    const { container } = render(<CardSlide view={view} />);
    expect(container.innerHTML).not.toMatch(/bg-\[color:var\(--field\)\]|background/);
  });

  it("never writes a banned word or a hex literal into the screen", () => {
    const { container } = render(<CardSlide view={view} />);
    expect(container.innerHTML).not.toMatch(/spotify/i);
    expect(container.innerHTML).not.toMatch(/#[0-9a-fA-F]{6}\b/);
  });
});

describe("screen 7 card art (Wave C, A1 manifest ids)", () => {
  it("draws card.hero full bleed behind the screen, decorative, outside the face; the face carries the persona still, not the overlay (R1-01)", () => {
    const { container } = render(<CardSlide view={view} />);
    const hero = container.querySelector('img[data-art="card.hero"]');
    expect(hero?.getAttribute("aria-hidden")).toBe("true");
    expect(hero?.getAttribute("alt")).toBe("");
    expect(container.querySelector(".card-v4")?.contains(hero ?? null)).toBe(false);
    expect(container.querySelector('img[data-art="card.overlay-1"]')).toBeNull();
    const still = container.querySelector('[data-slot=card-arrival] [data-testid="card-persona-art"]');
    expect(still?.getAttribute("aria-hidden")).toBe("true");
    expect(still?.querySelector("img")?.getAttribute("src")).toBe(`/card-art/persona/${data.archetype.id}.webp`);
  });

  it("keeps the placeholder hero to a faint edge ring on the aura base: masked clear in the middle, low opacity (no olive wash, D-059)", () => {
    const { container } = render(<CardSlide view={view} />);
    const wrap = container.querySelector('img[data-art="card.hero"]')?.parentElement as HTMLElement;
    // PL2: the ring mask moved from an inline style into `.card-art-fade` (stage.css) so the layer's own edges can fade too.
    expect(wrap.className).toContain("card-art-fade");
    const css = readFileSync(join(process.cwd(), "components/stage/stage.css"), "utf8");
    const rule = css.slice(css.indexOf(".card-art-fade {"), css.indexOf("}", css.indexOf(".card-art-fade {")));
    expect(rule).toContain("radial-gradient(ellipse 62% 56% at 50% 50%, transparent 62%, black 100%)");
    expect(Number(wrap.style.opacity)).toBeGreaterThan(0);
    expect(Number(wrap.style.opacity)).toBeLessThanOrEqual(0.2);
  });

  it("an art id that is not generated renders nothing in every environment: no wrapper, no dimming layer (D-068, was D-066 production only)", () => {
    vi.stubEnv("ART_GATE", "real");
    try {
      const { container } = render(<CardSlide view={view} />);
      expect(container.querySelector('[data-testid="card-hero-wrap"]')).toBeNull();
      expect(container.querySelector('img[data-art="card.hero"]')).toBeNull();
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it("keeps the archetype title and the rows as text on top of the art", () => {
    const { container } = render(<CardSlide view={view} />);
    expect(container.querySelector(".kit-card-title")?.textContent).toBe(data.archetype.title);
    expect(container.querySelectorAll(".card-v3-row").length).toBeGreaterThan(0);
  });

  it("names no green field and no deprecated alias in the card source", () => {
    const src = readFileSync("components/slides/CardSlide.tsx", "utf8") + readFileSync("components/slides/CardFace.tsx", "utf8");
    expect(src).not.toMatch(/\blime\b|\bmint\b/i);
  });
});

describe("End row", () => {
  it("keeps Replay and Try another wallet, and Replay calls back", () => {
    const onWatchAgain = vi.fn();
    render(<EndRow onWatchAgain={onWatchAgain} />);
    fireEvent.click(screen.getByRole("button", { name: "Replay" }));
    expect(onWatchAgain).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("link", { name: "Try another wallet" }).getAttribute("href")).toBe("/?focus=address");
  });

  it("offers Method only when the shell wires it", () => {
    const { rerender } = render(<EndRow onWatchAgain={() => {}} />);
    expect(screen.queryByRole("button", { name: "Method" })).toBeNull();
    const onMethod = vi.fn();
    rerender(<EndRow onWatchAgain={() => {}} onMethod={onMethod} />);
    fireEvent.click(screen.getByRole("button", { name: "Method" }));
    expect(onMethod).toHaveBeenCalledTimes(1);
  });

  it("uses the field variables, not the old tokens", () => {
    const { container } = render(<EndRow onWatchAgain={() => {}} />);
    expect(container.innerHTML).not.toMatch(/text-text|border-line|text-label/);
  });
});

describe("Method drawer, card screen", () => {
  it("shows the archetype why line and the three named profit figures", () => {
    render(
      <ProvenanceDrawer
        title={view.headline}
        provenance={view.provenance}
        open
        onOpenChange={() => {}}
        archetypeWhy={data.archetype.why}
        profitLabels={vm.profitLabels}
      />,
    );
    expect(screen.getByTestId("drawer-archetype-why").textContent).toBe(data.archetype.why);
    const list = screen.getByTestId("drawer-profit-labels");
    for (const entry of Object.values(vm.profitLabels)) {
      expect(list.textContent).toContain(entry.label);
      expect(list.textContent).toContain(entry.method);
    }
    expect(list.querySelectorAll("li")).toHaveLength(3);
  });

  it("shows neither section when the shell passes neither", () => {
    render(<ProvenanceDrawer title="x" provenance={view.provenance} open onOpenChange={() => {}} />);
    expect(screen.queryByTestId("drawer-archetype-why")).toBeNull();
    expect(screen.queryByTestId("drawer-profit-labels")).toBeNull();
  });
});

describe("Method drawer, Wave C beat provenance", () => {
  it("lists every new beat with its endpoint, window and method", () => {
    render(<ProvenanceDrawer title="x" provenance={view.provenance} open onOpenChange={() => {}} />);
    const section = screen.getByTestId("drawer-method-beats");
    const ids = ["rhythm", "held", "busiest", "sells", "solyear", "solmoments", "ticker", "dead", "token-facts"];
    expect(METHOD_BEATS.map((beat) => beat.id)).toEqual(ids);
    for (const beat of METHOD_BEATS) {
      expect(section.textContent).toContain(beat.name);
      for (const entry of beat.entries) {
        expect(section.textContent).toContain(entry.endpoint);
        expect(section.textContent).toContain(entry.method ?? "");
      }
    }
  });

  it("labels the SOL year as SOL's own price and carries the D-018 provenance line there", () => {
    render(<ProvenanceDrawer title="x" provenance={view.provenance} open onOpenChange={() => {}} />);
    const text = screen.getByTestId("drawer-method-beats").textContent ?? "";
    expect(text).toContain("SOL's price, not your chart");
    expect(text).toContain("coins/solana/market_chart/range");
    expect(text).toContain("Jan 1");
  });
});
