// @vitest-environment jsdom
import { act, cleanup, render } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PHASE_START_MS } from "@/lib/motion/phases";
import wallet28Json from "@/fixtures/report/28K7hJPL1KQx1ioTa2tUwA5Kzie9C5dCkFTDTuMYRV8K.json";
import mihaoJson from "@/fixtures/report/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ.json";
import fkeyJson from "@/fixtures/report/FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND.json";
import hfzgJson from "@/fixtures/report/HfzGPZXFHfu1qfp73yAhiyY5J4Ah2UR9WoLXPSRpYgMS.json";
import { IntroSlide } from "@/components/slides/IntroSlide";
import { SettleProvider } from "@/components/stage/SettleProvider";
import { fitChars } from "@/components/slides/WrappedHero";
import { reportSchema } from "@/lib/report/types";
import { toSlideViewModel, type IntroSlide as IntroView } from "@/lib/slides/view-model";

vi.mock("@/lib/art/manifest", async (importOriginal) =>
  (await import("../../helpers/art-all-generated")).allArtGenerated(await importOriginal<typeof import("@/lib/art/manifest")>()),
);

// These tests pin the comet band, the intro without a generated clip. The clip path is intro-clip.test.tsx.
vi.mock("@/components/motion/motion-assets", () => ({ getMotionAsset: () => null }));

function intro(json: unknown): IntroView {
  const slide = toSlideViewModel(reportSchema.parse(json)).slides.find((s) => s.key === "intro");
  if (slide === undefined) throw new Error("no intro slide");
  return slide as IntroView;
}
const mihao = intro(mihaoJson);
// HfzG (one token, still held) has no sale or trade to open on, so its intro is the year: the thin variant.
const thinViews = [wallet28Json, fkeyJson, hfzgJson].map(intro).filter((v) => v.thin);

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

function advance(ms: number): void {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
}
function heroEl(c: HTMLElement): HTMLElement {
  const el = c.querySelector<HTMLElement>(".type-hero");
  if (el === null) throw new Error("no hero");
  return el;
}

describe("Intro v3: setup, beat, reveal (direction section 8, screen 1)", () => {
  it("setup shows the tag line and the display word, with the comet and the hero not yet there", () => {
    const { container } = render(<IntroSlide view={mihao} />);
    const tag = container.querySelector(".type-tag");
    expect(tag?.textContent).toBe(`${mihao.data?.period} · ${mihao.data?.shortAddress}`);
    expect(container.querySelector(".type-display-word")?.textContent).toBe(mihao.setup);
    expect(container.querySelector('img[src^="/art/kit/"]')).toBeNull();
    expect(heroEl(container).style.opacity).toBe("0");
  });

  it("the comet mounts in the beat, animated, and the hero lands at reveal (PHASE_START_MS)", () => {
    const { container } = render(<IntroSlide view={mihao} />);
    advance(PHASE_START_MS.beat + 50);
    expect(container.querySelector('img[src^="/art/kit/"].kit-anim')).not.toBeNull();
    expect(heroEl(container).style.opacity).toBe("0");
    advance(PHASE_START_MS.reveal - PHASE_START_MS.beat);
    expect(heroEl(container).style.opacity).toBe("1");
  });

  it("settled (tap, seen screen, reduced motion) shows everything with a static comet and no transitions", () => {
    const { container } = render(
      <SettleProvider settled>
        <IntroSlide view={mihao} />
      </SettleProvider>,
    );
    expect(container.querySelector('img[src^="/art/kit/"]')).not.toBeNull();
    expect(container.querySelector(".kit-anim")).toBeNull();
    expect(heroEl(container).style.opacity).toBe("1");
    const sentence = container.querySelector<HTMLElement>(".type-sentence");
    expect(sentence?.style.opacity).toBe("1");
    expect(sentence?.style.transition).toBe("none");
  });
});

describe("Intro v3: the missed-sale wallet", () => {
  it("the hero is the view model's hero, in Anton through WrappedHero, never parsed from the sentence", () => {
    expect(mihao.hero).not.toBeNull();
    const { container } = render(<IntroSlide view={mihao} />);
    expect(heroEl(container).textContent).toBe(mihao.hero?.text);
    expect(heroEl(container).className).toContain("type-hero");
  });

  it("puts the token on an accent tilt slab from data.token and keeps the hook sentence whole, no parsing", () => {
    const d = mihao.data;
    expect(d?.token).not.toBeNull();
    expect(d?.hook).not.toBeNull();
    const { container } = render(<IntroSlide view={mihao} />);
    const slab = container.querySelector(".kit-slab");
    expect(slab?.textContent).toBe(d?.token?.symbol);
    const sentence = container.querySelector(".type-sentence");
    expect(sentence?.textContent).toBe(`${d?.hook?.before}${d?.token?.symbol}${d?.hook?.after}`);
    expect((slab as HTMLElement).style.background).toBe("var(--accent)");
  });

  it("draws the intro hero art layer behind the text (placeholder until the art pick)", () => {
    const { container } = render(<IntroSlide view={mihao} />);
    expect(container.querySelector('img[data-art="intro.hero"]')).not.toBeNull();
  });

  it("puts the call to action on its own body line", () => {
    const { container } = render(<IntroSlide view={mihao} />);
    const cta = Array.from(container.querySelectorAll("p")).find((p) => p.textContent === mihao.data?.hook?.cta);
    expect(cta?.className).toContain("type-body");
  });
});

describe("Intro v3: a thin wallet gets the same screen, full strength", () => {
  it("has a thin fixture to drive", () => {
    expect(thinViews.length).toBeGreaterThan(0);
  });
  it.each(thinViews.map((v, i) => [i, v] as const))("thin #%i: hero is the view model hero (a word under D-058), same hero class, comet present, no slab", (_i, view) => {
    expect(view.hero).not.toBeNull();
    const { container } = render(
      <SettleProvider settled>
        <IntroSlide view={view} />
      </SettleProvider>,
    );
    expect(heroEl(container).textContent).toBe(view.hero?.text);
    expect(container.querySelector('img[src^="/art/kit/"]')).not.toBeNull();
    expect(container.querySelector(".kit-slab")).toBeNull();
    expect(container.querySelector(".type-sentence")?.textContent).toBe(view.data?.teaser);
  });
});

describe("Intro v3: tap hint only without a call to action", () => {
  it("the missed-sale wallet has its own CTA, so no generic hint; a thin wallet shows the hint", () => {
    const a = render(<IntroSlide view={mihao} />);
    expect(a.container.textContent).not.toContain("Tap to continue");
    cleanup();
    const thin = thinViews[0] as IntroView;
    const b = render(<IntroSlide view={thin} />);
    expect(b.container.querySelector("[data-testid=tap-hint]")).not.toBeNull();
  });
});

describe("Intro v3: a word hero (D-058) takes the same hero slot", () => {
  it.each(["MIHAO", "WIF", "FARTCOIN", "2026"])("hero %s renders through WrappedHero with its char count feeding the fit", (word) => {
    const view: IntroView = {
      ...mihao,
      hero: { text: word, chars: word.length, countTo: null, format: { kind: "count" }, tag: "the sale that stings" },
    };
    const { container } = render(
      <SettleProvider settled>
        <IntroSlide view={view} />
      </SettleProvider>,
    );
    const el = heroEl(container);
    expect(el.textContent).toBe(word);
    // The count feeds the fit, raised for Anton's wide glyphs ("M" in MIHAO) so the word never runs past the edge.
    expect(el.style.getPropertyValue("--hero-chars")).toBe(String(fitChars(word, word.length)));
    expect(Number(el.style.getPropertyValue("--hero-chars"))).toBeGreaterThanOrEqual(word.length);
  });
});

describe("Intro v3: empty and honesty", () => {
  it("renders the empty sentence when there is no data", () => {
    const empty: IntroView = { ...mihao, data: null, hero: null, emptyText: "Nothing here yet." };
    const { container } = render(<IntroSlide view={empty} />);
    expect(container.textContent).toContain("Nothing here yet.");
    expect(container.querySelector(".type-hero")).toBeNull();
  });
  it("keeps the container transparent and the source free of hex colors and the banned word", () => {
    const src = readFileSync("components/slides/IntroSlide.tsx", "utf8");
    expect(src).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(src).not.toMatch(/spotify/i);
    expect(src).not.toMatch(/\bbg-(?!transparent)/);
  });
  it("gives screen readers one heading", () => {
    const { container } = render(<IntroSlide view={mihao} />);
    expect(container.querySelectorAll("h2")).toHaveLength(1);
  });
});
