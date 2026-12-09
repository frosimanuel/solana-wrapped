// @vitest-environment jsdom
// Lane B4: screen 4 "The graveyard", night field (docs/design/wrapped-direction.md section 8, invariants 2, 6, 7, 11).
import { act, cleanup, render } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PHASE_START_MS } from "@/lib/motion/phases";
import demoExtras from "@/fixtures/report/demo-extras.json";
import demoReport from "@/fixtures/report/demo-report.json";
import { GraveyardSlide } from "@/components/slides/GraveyardSlide";
import { SettleProvider } from "@/components/stage/SettleProvider";
import { reportSchema } from "@/lib/report/types";
import { slideExtrasSchema } from "@/lib/slides/extras";
import { toSlideViewModel, type GraveyardSlide as View } from "@/lib/slides/view-model";

const model = toSlideViewModel(reportSchema.parse(demoReport), slideExtrasSchema.parse(demoExtras));
const found = model.slides.find((s) => s.key === "graveyard");
if (found === undefined || found.key !== "graveyard") throw new Error("demo has no graveyard slide");
const graveyard: View = found;
const data = graveyard.data;
if (data === null) throw new Error("demo graveyard has no data");

function withTombstones(count: number, moreCount: number): View {
  const base = data!.tombstones;
  const all = Array.from({ length: count }, (_, i) => {
    const src = base[i % base.length]!;
    return i < base.length ? src : { ...src, token: { ...src.token, symbol: `${src.token.symbol}${i}`, mint: `${src.token.mint ?? "m"}-${i}` } };
  });
  return { ...graveyard, thin: count === 1, data: { ...data!, tombstones: all, moreCount } };
}
const brag: View = { ...graveyard, thin: false, data: { ...data!, allAlive: true, tombstones: [], moreCount: 0, hero: "All 12 still trading", heroNote: "Every token you held is still trading." } };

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
function mount(view: View, state: { settled?: boolean } = {}): HTMLElement {
  return render(
    <SettleProvider {...state}>
      <GraveyardSlide view={view} />
    </SettleProvider>,
  ).container;
}
function tombs(c: HTMLElement): HTMLElement[] {
  return Array.from(c.querySelectorAll<HTMLElement>("[data-tomb]"));
}
function rows(c: HTMLElement): HTMLElement[] {
  return Array.from(c.querySelectorAll<HTMLElement>("[data-grave-row]"));
}

describe("setup and beat", () => {
  it("shows the setup line as the Anton display word", () => {
    const c = mount(graveyard);
    const word = c.querySelector(".type-display-word");
    expect(word?.textContent).toBe(graveyard.setup);
    expect(word?.tagName).toBe("H2");
  });

  it("the display word exits when the beat starts, before the hero lands (exit before enter)", () => {
    const c = mount(graveyard);
    const word = c.querySelector<HTMLElement>(".type-display-word")!;
    expect(word.style.opacity).toBe("1");
    advance(PHASE_START_MS.beat + 50);
    expect(word.style.opacity).toBe("0");
    expect(c.querySelector<HTMLElement>(".type-hero")!.style.opacity).toBe("0");
  });

  it("raises the dot-grid soil in the beat (hidden in setup, shown from the beat), as a transform", () => {
    const c = mount(graveyard);
    const soil = c.querySelector<HTMLElement>("[data-soil]")!;
    expect(soil.style.opacity).toBe("0");
    expect(soil.style.transform).toBe("translateY(100%)");
    advance(PHASE_START_MS.beat + 50);
    expect(soil.style.opacity).toBe("1");
    expect(soil.style.transform).toMatch(/^translateY\(0(px)?\)$/);
  });

  it("keeps the hero slot and the tombstones hidden until the reveal", () => {
    const c = mount(graveyard);
    advance(PHASE_START_MS.beat + 50);
    expect(c.querySelector<HTMLElement>(".type-hero")!.style.opacity).toBe("0");
    expect(tombs(c).every((t) => t.style.opacity === "0")).toBe(true);
    advance(PHASE_START_MS.reveal - PHASE_START_MS.beat);
    expect(c.querySelector<HTMLElement>(".type-hero")!.style.opacity).toBe("1");
    expect(tombs(c).every((t) => t.style.opacity === "1")).toBe(true);
  });
});

describe("reveal", () => {
  it("the hero is the view model's 'N of M' through WrappedHero, with its tag", () => {
    const c = mount(graveyard, { settled: true });
    expect(graveyard.hero).not.toBeNull();
    expect(c.querySelector(".type-hero")?.textContent).toBe(graveyard.hero!.text);
    expect(graveyard.hero!.text).toMatch(/^\d+ of \d+$/);
    expect(c.textContent).toContain(graveyard.hero!.tag);
  });

  it("the top three dead tokens are tombstones with the short life line and the death date, 120 ms apart (R1-03)", () => {
    const c = mount(graveyard, { settled: false });
    const stones = tombs(c);
    expect(stones).toHaveLength(Math.min(3, data.tombstones.length));
    stones.forEach((stone, i) => {
      const t = data.tombstones[i]!;
      expect(stone.textContent).toContain(t.lastActive);
      expect(stone.textContent).toContain(t.livedShort);
      expect(stone.style.transition).toContain(`ease-out ${i * 120}ms`);
      expect(stone.style.transform).toBe("translateY(2rem)");
    });
    advance(1900);
    stones.forEach((stone) => expect(stone.style.transform).toMatch(/^translateY\(0(px)?\)$/));
  });

  it("the rest is a ruled, numbered list of up to five rows, then '+N more' pointing to Method", () => {
    const view = withTombstones(5, 4);
    const c = mount(view, { settled: true });
    expect(tombs(c)).toHaveLength(3);
    const list = rows(c);
    expect(list).toHaveLength(2);
    expect(list[0]!.textContent).toContain("4");
    expect(list[1]!.textContent).toContain("5");
    expect(list[0]!.textContent).toContain(view.data!.tombstones[3]!.token.symbol);
    expect(list.length + tombs(c).length).toBeLessThanOrEqual(5);
    expect(c.textContent).toContain("+4 more");
    expect(c.textContent).toContain("Method");
  });

  it("a list row that died on day one says so next to its date, like the stones; other rows show the date only", () => {
    const base = withTombstones(5, 0);
    const tombstones = base.data!.tombstones.map((t, i) => {
      if (i === 3) return { ...t, livedShort: "Dead on day one", diedOnDayOne: true };
      return { ...t, livedShort: "Dead after 4 days", diedOnDayOne: false };
    });
    const view: View = { ...base, data: { ...base.data!, tombstones } };
    const c = mount(view, { settled: true });
    const list = rows(c);
    expect(list).toHaveLength(2);
    expect(list[0]!.textContent).toContain(`Dead on day one, ${tombstones[3]!.lastActive}`);
    expect(list[1]!.textContent).not.toContain("Dead on day one");
    expect(list[1]!.textContent).not.toContain("Dead after");
    expect(list[1]!.textContent).toContain(tombstones[4]!.lastActive);
  });

  it("drops the list and the more line when there is nothing left", () => {
    const c = mount(withTombstones(3, 0), { settled: true });
    expect(tombs(c)).toHaveLength(3);
    expect(rows(c)).toHaveLength(0);
    expect(c.textContent).not.toContain("more");
  });

  it("one dead token: one centered tombstone at 1.4x, no list", () => {
    const view = withTombstones(1, 0);
    const c = mount(view, { settled: true });
    expect(tombs(c)).toHaveLength(1);
    expect(rows(c)).toHaveLength(0);
    const scaled = c.querySelector<HTMLElement>("[data-thin-scale]")!;
    expect(scaled.style.transform).toBe("scale(1.4)");
    expect(tombs(c)[0]!.className).toContain("justify-center");
  });

  it("every dead token the view model gives is shown once, none invented or padded", () => {
    for (const n of [1, 2, 3, 4, 5]) {
      const c = mount(withTombstones(n, 0), { settled: true });
      expect(tombs(c).length + rows(c).length).toBe(n);
      cleanup();
    }
  });

  it("all tokens alive: the hero and the one sentence, no tombstones, no list", () => {
    const c = mount(brag, { settled: true });
    expect(c.querySelector(".type-hero")?.textContent).toBe(brag.hero!.text);
    expect(c.querySelector(".type-sentence")?.textContent).toBe("Every token you held is still trading.");
    expect(tombs(c)).toHaveLength(0);
    expect(rows(c)).toHaveLength(0);
  });
});

describe("settle and reduced motion", () => {
  it("settled mounts final: no transitions, no timers, everything shown", () => {
    const c = mount(withTombstones(5, 2), { settled: true });
    expect(vi.getTimerCount()).toBe(0);
    const moving = [c.querySelector<HTMLElement>("[data-soil]")!, ...tombs(c), ...rows(c)];
    moving.forEach((el) => {
      expect(el.style.opacity).toBe("1");
      expect(el.style.transition.startsWith("none")).toBe(true);
    });
    expect(c.querySelector<HTMLElement>(".type-display-word")!.style.opacity).toBe("0");
  });

  it("only transform and opacity animate", () => {
    const c = mount(withTombstones(5, 0));
    const transitions = Array.from(c.querySelectorAll<HTMLElement>("[data-soil], [data-tomb], [data-grave-row]")).map((e) => e.style.transition);
    expect(transitions.every((t) => /^(transform|opacity)/.test(t))).toBe(true);
    expect(transitions.join(" ")).not.toMatch(/all|filter|blur|cubic-bezier\([^)]*-/);
  });
});

describe("source rules", () => {
  const src = readFileSync("components/slides/GraveyardSlide.tsx", "utf8");
  it("uses only field variables: no hex literals, no attribution of its own, no old HeroNumber", () => {
    expect(src).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(src).not.toMatch(/HeroNumber|SlideFrame|CoinGecko/);
    expect(src.split("\n").filter((line) => (line.match(/ \? /g) ?? []).length > 1)).toEqual([]);
  });
  it("never says the forbidden brand word", () => {
    expect(src.toLowerCase()).not.toContain("spot" + "ify");
  });
});
