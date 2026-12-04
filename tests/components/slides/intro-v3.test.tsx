// @vitest-environment jsdom
import { act, cleanup, render } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import wallet28Json from "@/fixtures/report/28K7hJPL1KQx1ioTa2tUwA5Kzie9C5dCkFTDTuMYRV8K.json";
import mihaoJson from "@/fixtures/report/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ.json";
import fkeyJson from "@/fixtures/report/FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND.json";
import { IntroSlide, splitCta, splitHookToken } from "@/components/slides/IntroSlide";
import { SettleProvider } from "@/components/stage/SettleProvider";
import { INTRO_CTA } from "@/lib/slides/copy";
import { reportSchema } from "@/lib/report/types";
import { toSlideViewModel, type IntroSlide as IntroView } from "@/lib/slides/view-model";

function intro(json: unknown): IntroView {
  const slide = toSlideViewModel(reportSchema.parse(json)).slides.find((s) => s.key === "intro");
  if (slide === undefined) throw new Error("no intro slide");
  return slide as IntroView;
}
const mihao = intro(mihaoJson);
const thinViews = [wallet28Json, fkeyJson].map(intro).filter((v) => v.thin);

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
    expect(container.querySelector(".kit-comet-mask")).toBeNull();
    expect(heroEl(container).style.opacity).toBe("0");
  });

  it("the comet mounts in the beat (900 ms), animated, and the hero lands at reveal (1,800 ms)", () => {
    const { container } = render(<IntroSlide view={mihao} />);
    advance(950);
    expect(container.querySelector(".kit-comet-mask.kit-anim")).not.toBeNull();
    expect(heroEl(container).style.opacity).toBe("0");
    advance(900);
    expect(heroEl(container).style.opacity).toBe("1");
  });

  it("settled (tap, seen screen, reduced motion) shows everything with a static comet and no transitions", () => {
    const { container } = render(
      <SettleProvider settled>
        <IntroSlide view={mihao} />
      </SettleProvider>,
    );
    expect(container.querySelector(".kit-comet-mask")).not.toBeNull();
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

  it("puts the token on a lime tilt slab and keeps the hook sentence whole", () => {
    const hook = splitCta(mihao.data?.teaser ?? "").hook;
    const token = splitHookToken(hook);
    expect(token).not.toBeNull();
    const { container } = render(<IntroSlide view={mihao} />);
    const slab = container.querySelector(".kit-slab");
    expect(slab?.textContent).toBe(token?.token);
    const sentence = container.querySelector(".type-sentence");
    expect(sentence?.textContent).toBe(hook);
    expect((slab as HTMLElement).style.background).toBe("var(--accent)");
  });

  it("puts the call to action on its own body line", () => {
    const { container } = render(<IntroSlide view={mihao} />);
    const cta = Array.from(container.querySelectorAll("p")).find((p) => p.textContent === INTRO_CTA);
    expect(cta?.className).toContain("type-body");
  });
});

describe("Intro v3: a thin wallet gets the same screen, full strength", () => {
  it("has a thin fixture to drive", () => {
    expect(thinViews.length).toBeGreaterThan(0);
  });
  it.each(thinViews.map((v, i) => [i, v] as const))("thin #%i: hero is the trade count, same hero class, comet present, no slab", (_i, view) => {
    expect(view.hero?.format.kind).toBe("count");
    const { container } = render(
      <SettleProvider settled>
        <IntroSlide view={view} />
      </SettleProvider>,
    );
    expect(heroEl(container).textContent).toBe(view.hero?.text);
    expect(container.querySelector(".kit-comet-mask")).not.toBeNull();
    expect(container.querySelector(".kit-slab")).toBeNull();
    expect(container.querySelector(".type-sentence")?.textContent).toBe(view.data?.teaser);
  });
});

describe("Intro v3: splitHookToken", () => {
  it("finds the token in both missed-sale wordings and ignores count teasers", () => {
    expect(splitHookToken("You sold WIF 5 days before a 12x.")).toEqual({ before: "You sold ", token: "WIF", after: " 5 days before a 12x." });
    expect(splitHookToken("The part of BONK you sold on May 1 was 5 days before a 12x.")?.token).toBe("BONK");
    expect(splitHookToken("14 trades, 6 tokens, and 3 of them didn't make it.")).toBeNull();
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
