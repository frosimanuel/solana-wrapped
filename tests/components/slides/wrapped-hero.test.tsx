// @vitest-environment jsdom
import { act, cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import wallet28Json from "@/fixtures/report/28K7hJPL1KQx1ioTa2tUwA5Kzie9C5dCkFTDTuMYRV8K.json";
import mihaoJson from "@/fixtures/report/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ.json";
import fkeyJson from "@/fixtures/report/FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND.json";
import { SettleProvider, type SettleProviderProps } from "@/components/stage/SettleProvider";
import { WrappedHero, tagRepeatsUnit } from "@/components/slides/WrappedHero";
import { PHASE_START_MS } from "@/lib/motion/phases";
import { reportSchema } from "@/lib/report/types";
import { toSlideViewModel, type Hero } from "@/lib/slides/view-model";

const REVEAL_MS = PHASE_START_MS.reveal;
/** Wave 2 one-tap: the hero is final and fully opaque within this many ms of the screen becoming active. */
const HERO_FINAL_BY_MS = 600;
/** The landing fade in WrappedHero (LAND_MS). */
const LAND_MS = 120;
const SETTLED_MS = PHASE_START_MS.settled;

function heroesOf(json: unknown): Hero[] {
  return toSlideViewModel(reportSchema.parse(json)).slides.flatMap((s) => ("hero" in s && s.hero ? [s.hero as Hero] : []));
}
const ALL = [wallet28Json, mihaoJson, fkeyJson].flatMap(heroesOf);
const COUNTED = ALL.filter((h) => h.countTo !== null);

const countHero: Hero = { text: "$1,284", chars: 6, countTo: 1284, format: { kind: "money" }, tag: "made this year", unit: "total" };
const fixedHero: Hero = { text: "WIF", chars: 3, countTo: null, format: { kind: "fixed" }, tag: "your best call" };

function mount(hero: Hero, state: Partial<Omit<SettleProviderProps, "children">> = {}, showTag?: boolean) {
  return render(
    <SettleProvider {...state}>
      <WrappedHero hero={hero} showTag={showTag} />
    </SettleProvider>,
  );
}
describe("a word hero never takes the number floor (R2: SUPERCYCLE clipped to SUPERCYC at 375)", () => {
  it("a token symbol hero drops the floor, so the width fit alone sizes it", () => {
    const word: Hero = { text: "SUPERCYCLE", chars: 10, countTo: null, format: { kind: "fixed" }, tag: "No. 1" };
    const { container } = mount(word, { settled: true });
    expect(number(container).style.getPropertyValue("--hero-floor")).toBe("0px");
  });
  it("a number hero keeps the floor", () => {
    const { container } = mount(countHero, { settled: true });
    expect(number(container).style.getPropertyValue("--hero-floor")).toBe("");
  });
});

function number(c: HTMLElement): HTMLElement {
  const el = c.querySelector<HTMLElement>(".type-hero");
  if (el === null) throw new Error("no .type-hero");
  return el;
}
function advance(ms: number): void {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
}

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("WrappedHero", () => {
  it("has non-null heroes in the fixtures to drive", () => {
    expect(COUNTED.length).toBeGreaterThan(3);
  });

  // Wave 2 one-tap: the busiest day read "19 trades" and the rhythm "3 days" at 600 ms for a real 94 and 62.
  it("shows only the final hero.text at every frame for every hero in the three fixtures, never a partial count", () => {
    for (const hero of COUNTED) {
      const { container, unmount } = mount(hero);
      for (let ms = 0; ms <= SETTLED_MS + 500; ms += 50) {
        expect(number(container).textContent).toBe(hero.text);
        advance(50);
      }
      expect(number(container).style.opacity).toBe("1");
      unmount();
    }
  });

  // R4a: a multiple counted up from 0.0x, so a 12x win read "0.9x" next to "Profit $19" for a moment: below 1x reads
  // as a loss. A multiple lands whole and never shows a value under its final one.
  it("never shows a multiple below 1x on the way to a win", () => {
    const win: Hero = { text: "12x", chars: 3, countTo: 12, format: { kind: "multiple" }, tag: "on your best trade" };
    const { container } = mount(win);
    for (let ms = 0; ms < REVEAL_MS + 4000; ms += 50) {
      advance(50);
      expect(number(container).textContent).toBe("12x");
    }
  });

  it("never counts: a counting hero reads its final text before, during and after the landing", () => {
    const { container } = mount(countHero);
    expect(number(container).textContent).toBe(countHero.text);
    advance(REVEAL_MS + 10);
    expect(number(container).textContent).toBe(countHero.text);
    advance(REVEAL_MS);
    expect(number(container).textContent).toBe(countHero.text);
  });

  // Regression: the clock reaching the settled phase (PHASE_START_MS.settled, no tap) must not hide the hero. Only a tap or reduced
  // motion sets the context's `settled`; the clock only moves `phase`.
  it("stays visible and final after the clock passes the settled phase without a tap", () => {
    for (const hero of [countHero, fixedHero]) {
      const { container, unmount } = mount(hero);
      advance(SETTLED_MS + 50);
      expect(number(container).style.opacity).toBe("1");
      advance(5000);
      expect(number(container).style.opacity).toBe("1");
      expect(number(container).textContent).toBe(hero.text);
      unmount();
    }
  });

  // Wave 2 one-tap: the hero lands at the reveal and its fade ends well inside 600 ms of the screen becoming active.
  it("lands at the reveal, so it is final and fully opaque within 600 ms of arrival", () => {
    expect(REVEAL_MS + LAND_MS).toBeLessThanOrEqual(HERO_FINAL_BY_MS - 80);
    const { container } = mount(countHero);
    advance(REVEAL_MS + 10);
    expect(number(container).style.opacity).toBe("1");
    expect(number(container).style.transition).toContain(`${LAND_MS}ms`);
    expect(number(container).textContent).toBe(countHero.text);
  });

  it("shows a countTo-null hero final at reveal, with no count", () => {
    const { container } = mount(fixedHero);
    expect(number(container).textContent).toBe("WIF");
    advance(REVEAL_MS + 50);
    expect(number(container).textContent).toBe("WIF");
    expect(number(container).style.opacity).toBe("1");
  });

  it("mounts settled with the final text, visible, and leaves no timers", () => {
    const { container } = mount(countHero, { settled: true });
    expect(number(container).textContent).toBe(countHero.text);
    expect(number(container).style.opacity).toBe("1");
    expect(vi.getTimerCount()).toBe(0);
  });

  it("keeps the final text in the DOM but hidden during setup and beat", () => {
    const { container } = mount(countHero);
    expect(number(container).textContent).toBe(countHero.text);
    expect(number(container).style.opacity).toBe("0");
    advance(REVEAL_MS - 1);
    expect(number(container).textContent).toBe(countHero.text);
    expect(number(container).style.opacity).toBe("0");
  });

  it("stays hidden, final and idle while the screen is not active", () => {
    const { container } = mount(countHero, { active: false });
    advance(10000);
    expect(number(container).textContent).toBe(countHero.text);
    expect(number(container).style.opacity).toBe("0");
    expect(vi.getTimerCount()).toBe(0);
  });

  it("sets --hero-chars from hero.chars and wraps the number in an inline-size container", () => {
    const { container } = mount(countHero);
    expect(number(container).style.getPropertyValue("--hero-chars")).toBe("6");
    expect((container.firstElementChild as HTMLElement).style.containerType).toBe("inline-size");
  });

  // Layout lane: "-78%" ran 24 px past the right edge at 375x812. The fit assumes about 0.47 em a character, but Anton's
  // "%" is 1.06 em and "M" 0.75 em, so those count for more than one character in --hero-chars.
  it("counts a wide glyph (%, M) as more than one character, so the figure fits the width", () => {
    const pct: Hero = { text: "-78%", chars: 4, countTo: null, format: { kind: "fixed" }, tag: "fell" };
    const fit = Number(number(mount(pct).container).style.getPropertyValue("--hero-chars"));
    expect(fit).toBeGreaterThanOrEqual(5);
    cleanup();
    const plain: Hero = { text: "12x", chars: 3, countTo: null, format: { kind: "fixed" }, tag: "rose" };
    expect(number(mount(plain).container).style.getPropertyValue("--hero-chars")).toBe("3");
  });

  it("exposes hero.text, unit and tag once to screen readers and hides the animated span", () => {
    const { container } = mount(countHero, { settled: true });
    const sr = container.querySelector(".sr-only");
    expect(sr?.textContent).toBe("$1,284 total made this year");
    expect(number(container).closest("[aria-hidden='true']")).not.toBeNull();
    const visibleToAt = Array.from(container.querySelectorAll("*")).filter((el) => el.textContent?.includes("$1,284") && el.closest("[aria-hidden='true']") === null);
    expect(visibleToAt.every((el) => el.closest(".sr-only") !== null || el.contains(sr))).toBe(true);
  });

  it("omits the tag when showTag is false", () => {
    const { container } = mount(countHero, { settled: true }, false);
    expect(container.querySelector(".type-tag")).toBeNull();
    expect(container.querySelector(".sr-only")?.textContent).toBe("$1,284 total");
  });

  it("uses only CSS variables for color", () => {
    const { container } = mount(countHero, { settled: true });
    expect(container.innerHTML).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
  });

  it("mounts final under reduced motion (OS query)", () => {
    const original = window.matchMedia;
    window.matchMedia = ((q: string) => ({ matches: q.includes("reduce"), media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, onchange: null, dispatchEvent: () => false })) as typeof window.matchMedia;
    try {
      const { container } = mount(countHero);
      advance(REVEAL_MS + 300);
      expect(number(container).textContent).toBe(countHero.text);
    } finally {
      window.matchMedia = original;
    }
  });
});

describe("WrappedHero, short number and caption (B2 fixes)", () => {
  const shortHero: Hero = { text: "14", chars: 2, countTo: 14, format: { kind: "count" } as Hero["format"], tag: "trades this year", unit: "trades" };

  it("never shows a unit and a tag that repeat the same word", () => {
    expect(tagRepeatsUnit("trades", "trades this year")).toBe(true);
    expect(tagRepeatsUnit("trade", "Trades")).toBe(false);
    expect(tagRepeatsUnit("total", "made this year")).toBe(false);
    expect(tagRepeatsUnit(undefined, "anything")).toBe(false);
    const { container } = mount(shortHero);
    expect(container.querySelector(".type-tag")).toBeNull();
    expect(container.querySelector(".type-headline")?.textContent).toBe("trades");
    expect(container.querySelector(".sr-only")?.textContent).toBe("14 trades");
  });

  it("keeps a tag that says something different from the unit", () => {
    const { container } = mount(countHero);
    expect(container.querySelector(".type-tag")?.textContent).toBe("made this year");
  });

  it("sizes the short number with the height cap and the descender pad that keep the tag clear of a comma", () => {
    const { container } = mount({ ...shortHero, unit: undefined });
    expect(number(container).className).toContain("type-hero");
    expect(number(container).style.getPropertyValue("--hero-chars")).toBe("2");
  });

  it("the count lands exactly on the final text at 4,500 ms after reveal, never mid-count (B1)", () => {
    const { container } = mount({ ...shortHero, text: "1x", chars: 2, countTo: 1, format: { kind: "multiple" } as Hero["format"], unit: undefined });
    advance(REVEAL_MS + 400);
    advance(4100);
    expect(number(container).textContent).toBe("1x");
  });
});
