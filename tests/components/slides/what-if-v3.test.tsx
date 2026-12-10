// @vitest-environment jsdom
import { act, cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import mihaoJson from "@/fixtures/report/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ.json";
import fkeyJson from "@/fixtures/report/FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND.json";
import { WhatIfSlide } from "@/components/slides/WhatIfSlide";
import { SettleProvider } from "@/components/stage/SettleProvider";
import { PHASE_START_MS } from "@/lib/motion/phases";
import { reportSchema } from "@/lib/report/types";
import { toSlideViewModel, type WhatIfSlide as WhatIfView } from "@/lib/slides/view-model";

vi.mock("@/lib/art/manifest", async (importOriginal) =>
  (await import("../../helpers/art-all-generated")).allArtGenerated(await importOriginal<typeof import("@/lib/art/manifest")>()),
);

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

function view(json: unknown, withItems = true): WhatIfView {
  const report = reportSchema.parse(json);
  const extras = withItems ? report.extras! : { ...report.extras!, counterfactuals: [] };
  const slide = toSlideViewModel(report, extras).slides.find((s) => s.key === "what-if");
  if (!slide || slide.key !== "what-if") throw new Error("what-if missing");
  return slide;
}
const mihao = view(mihaoJson);
const fkey = view(fkeyJson);
const fkeySolOnly = view(fkeyJson, false);

function advance(ms: number): void {
  act(() => void vi.advanceTimersByTime(ms));
}
function root(c: HTMLElement): HTMLElement {
  return c.querySelector<HTMLElement>("[data-testid=what-if]")!;
}

describe("WhatIfSlide v3 (direction section 8, screen 5)", () => {
  it("has a fixture with a real hero to drive", () => {
    expect(mihao.hero).not.toBeNull();
    expect(mihao.data?.items.length).toBeGreaterThan(0);
  });

  it("R4-14: on desktop the block is centred in a frame that fills the slide; phones keep it top-aligned", () => {
    const { container } = render(<WhatIfSlide view={mihao} />);
    const frame = container.querySelector<HTMLElement>("[data-slot=what-if-frame]")!;
    expect(frame.contains(root(container))).toBe(true);
    const classes = frame.className.split(/\s+/);
    expect(classes).toEqual(expect.arrayContaining(["lg:min-h-full", "lg:flex-1", "lg:justify-center-safe"]));
    expect(classes.filter((c) => c.startsWith("justify-"))).toEqual([]);
  });

  it("setup line is the view model's, and the hero goes through WrappedHero (.type-hero) with the engine text", () => {
    const { container } = render(<WhatIfSlide view={mihao} />);
    expect(container.textContent).toContain(mihao.setup);
    const heroes = container.querySelectorAll(".type-hero");
    expect(heroes).toHaveLength(1);
    expect(heroes[0]!.textContent).toBe(mihao.hero!.text);
  });

  it("the sentence is the view model's, and it is hidden until the reveal", () => {
    const { container } = render(<WhatIfSlide view={mihao} />);
    const sentence = Array.from(container.querySelectorAll<HTMLElement>("p")).find((p) => p.textContent === mihao.data!.hero)!;
    expect(sentence.style.opacity).toBe("0");
    advance(PHASE_START_MS.reveal);
    expect(sentence.style.opacity).toBe("1");
  });

  it("the ring stack (a raster, D-054) appears at the beat, is static until the reveal, and is decorative", () => {
    const { container } = render(<WhatIfSlide view={mihao} />);
    const ring = container.querySelector<HTMLImageElement>('img[src^="/art/kit/"]')!;
    expect(ring.getAttribute("aria-hidden")).toBe("true");
    expect(ring.getAttribute("alt")).toBe("");
    expect(container.querySelector("svg")).toBeNull();
    const holder = ring.parentElement!;
    expect(holder.style.opacity).toBe("0");
    advance(PHASE_START_MS.beat);
    expect(holder.style.opacity).toBe("1");
    expect(container.querySelectorAll(".kit-anim")).toHaveLength(0);
    advance(PHASE_START_MS.reveal - PHASE_START_MS.beat);
    expect(container.querySelectorAll(".kit-anim").length).toBeGreaterThan(0);
  });

  it("halves cover the slot at the beat and are gone after the reveal", () => {
    const { container } = render(<WhatIfSlide view={mihao} />);
    advance(PHASE_START_MS.beat);
    expect(container.querySelectorAll("[data-halves-panel]")).toHaveLength(2);
    advance(PHASE_START_MS.reveal - PHASE_START_MS.beat);
    advance(800);
    expect(container.querySelectorAll("[data-halves-panel]")).toHaveLength(0);
  });

  it("settled: everything shown, no panels, rings static, no transitions", () => {
    const { container } = render(
      <SettleProvider settled>
        <WhatIfSlide view={mihao} />
      </SettleProvider>,
    );
    expect(container.querySelectorAll("[data-halves-panel]")).toHaveLength(0);
    expect(container.querySelectorAll(".kit-anim")).toHaveLength(0);
    const faded = Array.from(container.querySelectorAll<HTMLElement>("p")).filter((p) => p.style.opacity === "0");
    expect(faded).toHaveLength(0);
  });

  it("SOL rows appear only when solStory is complete; without it there are none and the screen still stands", () => {
    const noSol: WhatIfView = { ...mihao, data: { ...mihao.data!, sol: null } };
    const { container } = render(<WhatIfSlide view={noSol} />);
    expect(container.querySelectorAll("dt")).toHaveLength(0);
    expect(container.querySelectorAll(".type-hero")).toHaveLength(1);
  });

  it("no component hex literals: colors come from the field variables", () => {
    const { container } = render(<WhatIfSlide view={mihao} />);
    expect(container.innerHTML).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
  });

  it("keeps the SOL provenance line visible when the slide shows the SOL comparison (D-018)", () => {
    const { container } = render(<WhatIfSlide view={fkeySolOnly} />);
    expect(container.textContent).toContain("SOL/USD daily prices from CoinGecko");
  });

  // R1-06: the missed sale without the SOL comparison had no method line at all, while the SOL variant had one.
  it("a missed sale without the SOL comparison still shows its method line: the peak day and what Left behind means", () => {
    const report = reportSchema.parse(mihaoJson);
    const noSol = toSlideViewModel(report, { ...report.extras!, solStory: undefined }).slides.find((s) => s.key === "what-if");
    if (!noSol || noSol.key !== "what-if") throw new Error("what-if missing");
    expect(noSol.data?.sol).toBeNull();
    expect(noSol.data?.kind).toBe("missed");
    const peakOn = noSol.data!.items[0]!.peakOn!;
    expect(noSol.source).toContain(`the highest daily close in the 30 days after you sold, on ${peakOn}.`);
    expect(noSol.source).toContain("Left behind: what you sold, valued at that peak, minus what you got for it.");
    expect(noSol.source).toContain("CoinGecko daily prices.");
    const { container } = render(<WhatIfSlide view={noSol} />);
    const line = container.querySelector<HTMLElement>("p.type-footer");
    expect(line?.textContent).toBe(noSol.source);
  });

  it("a sale with no fall to count still has the dollars as its hero (R3-02), the sentence and the sale line", () => {
    const { container } = render(<WhatIfSlide view={fkey} />);
    expect(container.querySelectorAll(".type-hero")).toHaveLength(1);
    expect(container.querySelector(".type-hero")!.textContent).toBe(fkey.hero!.text);
    expect(container.textContent).toContain(fkey.data!.hero);
  });

  it("sol only: the signed difference is the hero with its caption and the setup is the SOL line", () => {
    const { container } = render(<WhatIfSlide view={fkeySolOnly} />);
    expect(root(container).textContent).toContain(fkeySolOnly.setup);
    expect(container.querySelector(".type-hero")!.textContent).toBe(fkeySolOnly.data!.sol!.differenceSigned);
  });

  it("never writes the forbidden brand word", () => {
    const { container } = render(<WhatIfSlide view={mihao} />);
    expect(container.innerHTML.toLowerCase()).not.toContain("spotify");
  });

  it("a missing counterfactual renders nothing", () => {
    const empty: WhatIfView = { ...mihao, data: null };
    const { container } = render(<WhatIfSlide view={empty} />);
    expect(container.firstChild).toBeNull();
  });
});
