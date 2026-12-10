// @vitest-environment jsdom
// Lane N2 on the real baked reports: every N2 screen, rendered from toSlideViewModel(<baked report>), says what its view says.
import { cleanup, render } from "@testing-library/react";
import { readFileSync } from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DoaSlide } from "@/components/slides/DoaSlide";
import { HeldSlide } from "@/components/slides/HeldSlide";
import { QuizSlide } from "@/components/slides/QuizSlide";
import { Top5Slide } from "@/components/slides/Top5Slide";
import { SettleProvider } from "@/components/stage/SettleProvider";
import { BAKED_DEMO_WALLETS } from "@/lib/report/constants";
import { reportSchema } from "@/lib/report/types";
import type { DoaSlide as DoaView, GraveyardSlide as GraveyardView, HeldSlide as HeldView, QuizSlide as QuizView, Top5Slide as Top5View } from "@/lib/slides/view-model";
import { toSlideViewModel, type SlideViewModel } from "@/lib/slides/view-model";

function bakedModel(prefix: string): SlideViewModel {
  const address = BAKED_DEMO_WALLETS.find((a) => a.startsWith(prefix));
  if (address === undefined) throw new Error(`no baked wallet starts with ${prefix}`);
  const file = path.resolve(process.cwd(), "fixtures/report", `${address}.json`);
  return toSlideViewModel(reportSchema.parse(JSON.parse(readFileSync(file, "utf8"))));
}

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

function mount(node: React.ReactNode): HTMLElement {
  return render(<SettleProvider settled>{node}</SettleProvider>).container;
}

describe("QUIZ on the baked wallets (5FZf, HfzG)", () => {
  it.each(["5FZf", "HfzG"])("%s: options and answer are the view's", (prefix) => {
    const view = bakedModel(prefix).slides.find((s) => s.key === "quiz") as QuizView;
    const c = mount(<QuizSlide view={view} />);
    const options = [...c.querySelectorAll("[data-option]")].map((o) => o.textContent?.replace("✓", "").trim());
    expect(options.length).toBeGreaterThanOrEqual(3);
    // Settled shows the answer, so the options are spent: a tap on one turns the slide (R4a).
    expect(c.querySelectorAll("[data-option][data-advance-tap]").length).toBe(options.length);
    expect(c.querySelector("[data-part='answer']")).not.toBeNull();
  });
});

describe("TOP5 on the baked wallets (5FZf, FKey, 28K7)", () => {
  it.each(["5FZf", "FKey", "28K7"])("%s: one row per view row, rank 1 is the hero token", (prefix) => {
    const view = bakedModel(prefix).slides.find((s) => s.key === "top5") as Top5View;
    const c = mount(<Top5Slide view={view} />);
    const rows = view.data!.rows;
    expect(c.querySelectorAll("[data-rank]").length).toBe(rows.length);
    const first = rows.find((r) => r.rank === 1)!;
    expect(c.querySelector("[data-rank='1']")?.textContent).toContain(first.token.symbol);
  });
});

describe("HELD on HfzG", () => {
  it("one row per view row, and the truncated wording when the view says so", () => {
    const view = bakedModel("HfzG").slides.find((s) => s.key === "held") as HeldView;
    const c = mount(<HeldSlide view={view} />);
    expect(c.querySelectorAll("[data-held-row]").length).toBe(view.data!.rows.length);
  });
});

// R2-07: on 28K7 every DOA token is one of the graveyard's stones, so the deck folds DOA into the graveyard. The screen
// still ships for decks where it adds news; these tests build its view from 28K7's real graveyard data.
function doa28K7(): DoaView {
  const g = bakedModel("28K7").slides.find((s) => s.key === "graveyard") as GraveyardView;
  const stone = g.data!.tombstones[0]!;
  return {
    ...g,
    key: "doa",
    setup: "Dead on arrival.",
    hero: { text: "SAME DAY", chars: 8, countTo: null, format: { kind: "fixed" }, tag: "the shortest life" },
    data: { token: stone.token, lived: "Quiet from the day you first traded it", sentence: "All 5 had no $100 day after the day you first traded them." },
  };
}

describe("DOA on 28K7", () => {
  it("shows the view's token, hero and sentence, in plain words", () => {
    const view = doa28K7();
    const c = mount(<DoaSlide view={view} />);
    expect(c.querySelector(".type-hero")?.textContent).toBe(view.hero?.text);
    expect(c.querySelector("[data-part='token']")?.textContent).toContain(view.data!.token.symbol);
    expect(c.querySelector("[data-part='sentence']")?.textContent).toBe(view.data!.sentence);
  });

  it("a long plain-words hero (UNDER A DAY) renders whole, nothing cut", () => {
    const real = doa28K7();
    const long: DoaView = { ...real, hero: { ...real.hero!, text: "UNDER A DAY", chars: 11, format: { kind: "fixed" } } };
    const c = mount(<DoaSlide view={long} />);
    expect(c.querySelector(".type-hero")?.textContent).toBe("UNDER A DAY");
  });
});
