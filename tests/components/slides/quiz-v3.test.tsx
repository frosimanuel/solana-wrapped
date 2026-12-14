// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { join } from "node:path";
// Lane N2: QUIZ, the interactive screen on the pink field (wave-c.md 2.2, N2 brief).
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PHASE_START_MS } from "@/lib/motion/phases";
import { QuizSlide } from "@/components/slides/QuizSlide";
import { SettleProvider } from "@/components/stage/SettleProvider";
import type { QuizSlide as View } from "@/lib/slides/view-model";

const VIEW: View = {
  key: "quiz",
  label: "Quiz",
  headline: "Quick quiz",
  subline: "",
  source: "Your wallet's swaps",
  provenance: { summary: "", entries: [] },
  punchlines: [],
  emptyText: null,
  setup: "Quick one before the numbers.",
  hero: null,
  thin: false,
  data: {
    kind: "q1",
    question: "Which token did you hold the most of?",
    options: ["BONK", "WIF", "JUP", "POPCAT"],
    correctIndex: 1,
    answer: "WIF",
    rightLine: "Right. WIF was your biggest hold.",
    wrongLine: "Close. It was WIF.",
  },
};
const data = VIEW.data!;

function stubReducedMotion(reduced: boolean): void {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: reduced && query.includes("reduce"),
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
}

beforeEach(() => {
  vi.useFakeTimers();
  stubReducedMotion(false);
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

function advance(ms: number): void {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
}
function mount(view: View = VIEW, props: { settled?: boolean; onSettle?: () => void } = {}): HTMLElement {
  return render(
    <SettleProvider {...props}>
      <QuizSlide view={view} />
    </SettleProvider>,
  ).container;
}
function options(c: HTMLElement): HTMLButtonElement[] {
  return Array.from(c.querySelectorAll<HTMLButtonElement>("[data-option]"));
}
function answerBlock(c: HTMLElement): HTMLElement | null {
  return c.querySelector<HTMLElement>("[data-part='answer']");
}

describe("the question and the options", () => {
  it("shows the setup line and the question from the view", () => {
    const c = mount();
    expect(c.textContent).toContain(VIEW.setup);
    expect(c.querySelector("h2")?.textContent).toBe(data.question);
  });

  it("the options are real buttons, in the view's order, each carrying data-no-advance (the shell skips them)", () => {
    const c = mount(VIEW, { settled: false });
    const list = options(c);
    expect(list.map((o) => o.textContent)).toEqual(expect.arrayContaining(data.options.map((o) => expect.stringContaining(o))));
    expect(list).toHaveLength(data.options.length);
    list.forEach((o, i) => {
      expect(o.tagName).toBe("BUTTON");
      expect(o.type).toBe("button");
      expect(o.hasAttribute("data-no-advance")).toBe(true);
      expect(o.textContent).toContain(data.options[i]!);
    });
  });

  // R4a: an answered quiz's options are spent, so a tap on one turns the slide like a tap on the body.
  it("once answered, the options swap data-no-advance for data-advance-tap", () => {
    const c = mount(VIEW, { settled: false });
    advance(1000);
    fireEvent.click(options(c)[0]!);
    for (const o of options(c)) {
      expect(o.hasAttribute("data-no-advance")).toBe(false);
      expect(o.hasAttribute("data-advance-tap")).toBe(true);
    }
  });

  it("three options render three buttons", () => {
    const three: View = { ...VIEW, data: { ...data, options: ["A", "B", "C"], correctIndex: 2, answer: "C" } };
    expect(options(mount(three))).toHaveLength(3);
  });

  it("the options come in during the beat, not before", () => {
    const c = mount();
    const group = c.querySelector<HTMLElement>("[data-part='options']")!;
    expect(group.style.opacity).toBe("0");
    advance(PHASE_START_MS.beat + 50);
    expect(group.style.opacity).toBe("1");
  });
});

describe("the answer waits for the tap", () => {
  it("shows no answer block and no right or wrong mark before a tap", () => {
    const c = mount();
    advance(4000);
    expect(answerBlock(c)).toBeNull();
    expect(c.querySelector("[data-result]")).toBeNull();
    expect(options(c).every((o) => o.getAttribute("data-state") === "open")).toBe(true);
  });

  // Prod check (Dec 14): the quiz used to answer itself about 2.5 s in, before anyone could guess.
  it("waits for a guess: the screen never settles or spoils the answer by itself", () => {
    const onSettle = vi.fn();
    const c = mount(VIEW, { onSettle });
    advance(PHASE_START_MS.settled);
    advance(10_000);
    expect(onSettle).not.toHaveBeenCalled();
    expect(answerBlock(c)?.textContent ?? "").not.toContain(data.answer);
    expect(options(c).every((o) => !o.disabled)).toBe(true);
  });
  it("a tap on the right option reveals the real answer and the right line, and asks the shell to settle", () => {
    const onSettle = vi.fn();
    const c = mount(VIEW, { onSettle });
    fireEvent.click(options(c)[data.correctIndex]!);
    expect(onSettle).toHaveBeenCalledTimes(1);
    expect(answerBlock(c)?.textContent).toContain(data.answer);
    const result = c.querySelector("[data-result]")!;
    expect(result.getAttribute("data-result")).toBe("right");
    expect(result.textContent).toBe(data.rightLine);
    expect(options(c)[data.correctIndex]!.getAttribute("data-state")).toBe("correct");
  });

  it("a tap on a wrong option shows the wrong line, marks it, and still marks the real answer", () => {
    const c = mount();
    fireEvent.click(options(c)[0]!);
    const result = c.querySelector("[data-result]")!;
    expect(result.getAttribute("data-result")).toBe("wrong");
    expect(result.textContent).toBe(data.wrongLine);
    expect(options(c)[0]!.getAttribute("data-state")).toBe("wrong");
    expect(options(c)[data.correctIndex]!.getAttribute("data-state")).toBe("correct");
    expect(answerBlock(c)?.textContent).toContain(data.answer);
  });

  it("the result is announced politely to screen readers", () => {
    const c = mount();
    fireEvent.click(options(c)[2]!);
    expect(c.querySelector("[aria-live='polite']")?.textContent).toContain(data.answer);
  });

  it("the first pick is final: a second tap on another option changes nothing", () => {
    const onSettle = vi.fn();
    const c = mount(VIEW, { onSettle });
    fireEvent.click(options(c)[0]!);
    fireEvent.click(options(c)[data.correctIndex]!);
    expect(c.querySelector("[data-result]")!.getAttribute("data-result")).toBe("wrong");
    expect(onSettle).toHaveBeenCalledTimes(1);
  });

  it("a tap outside the options (the shell settles the screen) reveals the answer without a right or wrong verdict", () => {
    const c = mount(VIEW, { settled: true });
    expect(answerBlock(c)?.textContent).toContain(data.answer);
    expect(c.querySelector("[data-result]")).toBeNull();
    expect(options(c)[data.correctIndex]!.getAttribute("data-state")).toBe("correct");
  });
});

describe("reduced motion", () => {
  it("shows the question and every option at once, without transitions, and does not spoil the answer", () => {
    stubReducedMotion(true);
    const c = mount(VIEW, { settled: true });
    const group = c.querySelector<HTMLElement>("[data-part='options']")!;
    expect(group.style.opacity).toBe("1");
    expect(group.style.transition).toBe("none");
    expect(answerBlock(c)).toBeNull();
    expect(options(c)).toHaveLength(data.options.length);
  });

  it("a pick still reveals the answer", () => {
    stubReducedMotion(true);
    const c = mount(VIEW, { settled: true });
    fireEvent.click(options(c)[1]!);
    expect(answerBlock(c)?.textContent).toContain(data.answer);
  });
});

// Jitter lane (2026-12-09): the screen is centered (justify-center-safe), so inserting the answer under the options moved
// the question and the options up by 43 to 56 px at 375x812 the instant the answer appeared. The space the answer and the
// longer verdict take is now held from the first frame by an invisible copy, so the reveal moves nothing.
describe("the reveal does not move the screen", () => {
  function space(c: HTMLElement): HTMLElement | null {
    return c.querySelector<HTMLElement>("[data-part='answer-space']");
  }

  it("holds the verdict's space before the reveal, hidden from sight and from screen readers", () => {
    const c = mount();
    const held = space(c);
    expect(held).not.toBeNull();
    expect(held!.getAttribute("aria-hidden")).toBe("true");
    expect(held!.className).toContain("invisible");
    expect(held!.textContent).toContain(data.rightLine);
    expect(held!.textContent).toContain(data.wrongLine);
    expect(held!.closest("[aria-live]")).toBeNull();
  });

  // Layout lane: the shell's More measure skips aria-hidden text, so the held space has to say it is content. Without it
  // the answer landed under the share pill and the footer at 1280x800.
  // Layout lane: at 1280x800 the stage is phone-wide (414 px) but the headline took its 44 px desktop size, so the
  // question ran five lines and the revealed answer fell below the fold. The question keeps the phone size, and the
  // screen has no extra bottom padding of its own (the shell already pads past the footer).
  it("keeps the question at the phone headline size and adds no bottom padding of its own", () => {
    const c = mount();
    const question = c.querySelector("h2");
    expect(question!.className).toContain("quiz-question");
    expect((c.firstElementChild as HTMLElement).className).not.toMatch(/\bpb-/);
    // 16 px between blocks: at 1280x800 the 20 px step left the verdict 9 px past the fold, under the More cue.
    expect((c.firstElementChild as HTMLElement).className).toContain("gap-4");
    const css = readFileSync(join(process.cwd(), "components/slides/quiz.css"), "utf8");
    expect(css).toMatch(/\.type-headline\.quiz-question\s*\{[^}]*font-size:\s*var\(--headline-size\)/);
  });

  it("marks the held space data-keep-clear so the shell keeps it above the footer", () => {
    expect(space(mount())!.hasAttribute("data-keep-clear")).toBe(true);
  });

  it("the held space and the live answer share one grid cell, before and after a pick", () => {
    const c = mount();
    const before = space(c)!;
    fireEvent.click(options(c)[0]!);
    const after = space(c)!;
    expect(after).toBe(before);
    const live = c.querySelector<HTMLElement>("[aria-live='polite']")!;
    expect(live.parentElement).toBe(after.parentElement);
    expect(after.parentElement!.className).toContain("grid");
    for (const cell of [after, live]) expect(cell.className).toContain("[grid-area:1/1]");
  });
});

describe("house rules", () => {
  it("draws no SVG (D-054) and uses no green or teal", () => {
    const c = mount(VIEW, { settled: true });
    fireEvent.click(options(c)[0]!);
    expect(c.querySelector("svg")).toBeNull();
    expect(c.innerHTML).not.toMatch(/green|lime|teal|emerald/i);
  });

  it("does not repeat the CoinGecko attribution: the stage Chrome carries it on every slide", () => {
    expect(mount().textContent).not.toContain("Powered by");
  });
});

// R1-08 (critic round 1): at 375x667 the answer block under the options ("THE ANSWER 471") sat below the More cue. The
// answer now lands inside the right option, which is on screen by construction, and nothing is added below the options.
describe("the answer lands inside the right option (R1-08)", () => {
  const RANGE: View = {
    ...VIEW,
    data: {
      kind: "q1",
      topic: "trades",
      question: "How many trades did you make?",
      options: ["Under 300", "300 to 499", "500 to 999", "1,000 or more"],
      correctIndex: 1,
      answer: "471",
      rightLine: "Right on.",
      wrongLine: "Not quite. It was 471.",
    },
  };

  it("a range chip shows the exact figure inside it, after a pick", () => {
    const c = mount(RANGE);
    fireEvent.click(options(c)[0]!);
    const right = options(c)[1]!;
    const exact = right.querySelector<HTMLElement>("[data-part='answer']");
    expect(exact?.textContent).toBe("471");
    expect(right.textContent).toContain("300 to 499");
    expect(c.querySelectorAll("[data-part='answer']")).toHaveLength(1);
  });

  it("a chip that already is the answer is not repeated", () => {
    const c = mount();
    fireEvent.click(options(c)[0]!);
    const right = options(c)[data.correctIndex]!;
    expect(right.querySelector("[data-part='answer']")?.textContent).toBe(data.answer);
    expect(right.textContent!.split(data.answer)).toHaveLength(2);
  });

  it("adds nothing visible below the options: only the held verdict line and the live verdict", () => {
    const c = mount(RANGE);
    fireEvent.click(options(c)[2]!);
    const group = c.querySelector<HTMLElement>("[data-part='options']")!;
    expect(group.contains(c.querySelector("[data-part='answer']"))).toBe(true);
    expect(c.querySelector(".type-display-word")).toBeNull();
    expect(c.textContent).not.toMatch(/The answer(?!:)/);
  });
});
