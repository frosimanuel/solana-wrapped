// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ErrorState, LoadingState, StateScreen } from "@/components/slides/states";
import { ERROR_COPY, LOADING_LINES, RATE_LIMIT_LONG_COPY } from "@/lib/slides/copy";
import { BEATS, SHARED } from "@/lib/motion/beats";

afterEach(cleanup);

const visible = LOADING_LINES.map((line, index) => ({ line, index })).filter((l) => !l.line.startsWith("Comparing"));

function currentLine(container: HTMLElement): HTMLElement {
  const el = container.querySelector<HTMLElement>("[data-slot=loading-line]");
  if (el === null) throw new Error("no loading line");
  return el;
}

describe("loading shows one true stage line, not the list", () => {
  it("renders only the active stage's line", () => {
    const { container } = render(<LoadingState counts={{ transactions: 120, tokens: 41 }} activeLine={1} />);
    expect(container.querySelectorAll("[data-slot=loading-line]")).toHaveLength(1);
    expect(container.querySelectorAll("li")).toHaveLength(0);
    expect(currentLine(container).textContent).toContain("Pricing 41 tokens");
    expect(container.textContent).not.toContain("Reading your transactions");
  });

  it("fills the count only from real progress, never a placeholder", () => {
    const { container } = render(<LoadingState counts={{}} activeLine={0} />);
    expect(container.textContent).not.toContain("{N}");
    expect(currentLine(container).textContent).not.toContain("found");
  });

  it("before any progress it shows the first stage, which is the one that is running", () => {
    const { container } = render(<LoadingState counts={{}} />);
    expect(currentLine(container).textContent).toContain("Reading your transactions");
  });

  it("an out-of-range stage index falls back to the last line it has, never to nothing", () => {
    const { container } = render(<LoadingState counts={{}} activeLine={99} />);
    expect(currentLine(container).textContent?.length).toBeGreaterThan(0);
  });

  it("swaps the line: the old one is gone from the DOM when the new one shows, with the 8px rise at 240 ms", () => {
    const { container, rerender } = render(<LoadingState counts={{ transactions: 5 }} activeLine={0} />);
    const first = currentLine(container);
    rerender(<LoadingState counts={{ tokens: 3 }} activeLine={1} />);
    const second = currentLine(container);
    expect(second).not.toBe(first);
    expect(first.isConnected).toBe(false);
    expect(container.querySelectorAll("[data-slot=loading-line]")).toHaveLength(1);
    expect(second.style.getPropertyValue("--swap-ms")).toBe(`${BEATS.loading.lineSwapMs}ms`);
    expect(second.style.getPropertyValue("--swap-px")).toBe(`${BEATS.loading.lineSwapPx}px`);
    expect(second.style.getPropertyValue("--d")).toBe("0");
  });

  // Layout lane: at 375 the line is one or two lines long, and each switch moved the bar and the note by 22 px.
  it("reserves two lines for the status line, so the bar and the note never move when it wraps", () => {
    const { container } = render(<LoadingState counts={{}} activeLine={0} />);
    expect(currentLine(container).className).toContain("min-h-[2lh]");
  });

  it("stages the first line at the no-flash time, later lines at once", () => {
    const { container } = render(<LoadingState counts={{}} activeLine={0} />);
    expect(currentLine(container).style.getPropertyValue("--d")).toBe(String(BEATS.loading.noFlashMs));
  });

  it("steps a flat bar by one stage, transform only, 300 ms", () => {
    const { container, rerender } = render(<LoadingState counts={{}} activeLine={0} />);
    const bar = (): HTMLElement => container.querySelector<HTMLElement>("[data-slot=loading-bar]") as HTMLElement;
    const total = visible.length;
    expect(bar().style.transform).toBe(`scaleX(${1 / total})`);
    expect(bar().style.getPropertyValue("--bar-ms")).toBe(`${BEATS.loading.barStepMs}ms`);
    expect(bar().className).not.toMatch(/transition-\[width\]|w-\[|rounded|shadow/);
    rerender(<LoadingState counts={{}} activeLine={2} />);
    expect(bar().style.transform).toBe(`scaleX(${3 / total})`);
    const track = container.querySelector("[role=progressbar]");
    expect(track?.getAttribute("aria-valuenow")).toBe(String(Math.round((3 / total) * 100)));
  });

  it("turns a settled ring stack one notch per real stage, by transform only", () => {
    const first = render(<LoadingState counts={{}} activeLine={0} />);
    const rings = first.container.querySelector<HTMLElement>("[data-slot=loading-rings]");
    expect(rings?.style.transform).toBe("rotate(0deg)");
    expect(rings?.querySelector(".kit-anim")).toBeNull();
    first.unmount();
    const next = render(<LoadingState counts={{}} activeLine={1} />);
    const turned = next.container.querySelector<HTMLElement>("[data-slot=loading-rings]");
    expect(turned?.getAttribute("data-notch")).toBe("1");
    expect(turned?.style.transform).not.toBe("rotate(0deg)");
    const css = readFileSync("components/slides/states.css", "utf8");
    expect(css).toMatch(/\[data-slot="loading-rings"\][^}]*transition: transform/);
    expect(css).toMatch(/prefers-reduced-motion/);
  });

  it("says nothing it cannot back: no wallet comparison unless a real sample exists", () => {
    const { container } = render(<LoadingState counts={{}} activeLine={3} />);
    expect(container.textContent).not.toContain("Comparing");
  });

  it("keeps the slow note and the retention note, announced politely", () => {
    const { container } = render(<LoadingState counts={{}} activeLine={0} slow />);
    expect(container.querySelector("[role=status]")).not.toBeNull();
    expect(container.textContent).toContain("longer than usual");
  });
});

describe("StateScreen", () => {
  it("shows nothing for the first 300 ms: its content fades in at the no-flash time", () => {
    const { container } = render(
      <StateScreen address="5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ">
        <p>child</p>
      </StateScreen>,
    );
    const gate = container.querySelector<HTMLElement>("[data-slot=state-content]");
    expect(gate?.getAttribute("data-m")).toBe("fade");
    expect(gate?.style.getPropertyValue("--d")).toBe(String(BEATS.loading.noFlashMs));
    expect(gate?.style.getPropertyValue("--dur")).toBe(`${BEATS.loading.rimFadeMs}ms`);
    expect(gate?.textContent).toContain("child");
    expect(gate?.textContent).toContain("Powered by");
  });

  it("is hosted by the Stage and the Backdrop (invariant 1, Band replaced)", () => {
    const { container } = render(<StateScreen address="x"><p>child</p></StateScreen>);
    expect(container.querySelector("[data-testid=stage]")).not.toBeNull();
    expect(container.querySelector("[data-testid=backdrop]")).not.toBeNull();
  });
});

describe("error state, staged once, two actions", () => {
  it("stages title, body and actions in order, 250 ms apart, once", () => {
    render(<ErrorState error="unknown" period="2026" onAction={() => undefined} onExample={() => undefined} />);
    const alert = screen.getByRole("alert");
    const parts = Array.from(alert.querySelectorAll<HTMLElement>("[data-m]"));
    expect(parts.map((p) => p.getAttribute("data-m"))).toEqual(["rise", "rise", "rise"]);
    expect(parts.map((p) => p.style.getPropertyValue("--d"))).toEqual(["0", String(SHARED.listStepMs), String(SHARED.listStepMs * 2)]);
    expect(alert.className).not.toContain("m-settle");
  });

  it("offers the example wallet as the second action on every error whose first action is not already it", () => {
    for (const key of Object.keys(ERROR_COPY) as (keyof typeof ERROR_COPY)[]) {
      if (key === "rate-limit") continue;
      cleanup();
      render(<ErrorState error={key} period="2026" onAction={() => undefined} onExample={() => undefined} />);
      const names = screen.getAllByRole("button").map((b) => b.textContent);
      const firstIsExample = ERROR_COPY[key].action === RATE_LIMIT_LONG_COPY.action;
      expect(names, key).toHaveLength(firstIsExample ? 1 : 2);
      expect(names[0]).toBe(ERROR_COPY[key].action);
      if (!firstIsExample) expect(names[1]).toBe(RATE_LIMIT_LONG_COPY.action);
    }
  });

  it("calls onExample from the second action and does not loop", () => {
    const onExample = vi.fn();
    render(<ErrorState error="unknown" period="2026" onAction={() => undefined} onExample={onExample} />);
    fireEvent.click(screen.getByRole("button", { name: RATE_LIMIT_LONG_COPY.action }));
    expect(onExample).toHaveBeenCalledTimes(1);
  });

  it("a countdown tick does not restage the error", () => {
    vi.useFakeTimers();
    render(<ErrorState error="rate-limit" period="2026" onAction={() => undefined} retryAfterSeconds={30} />);
    const before = screen.getByRole("alert").querySelector("[data-m]");
    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(screen.getByRole("alert").querySelector("[data-m]")).toBe(before);
    vi.useRealTimers();
  });
});

describe("StateScreen gutter (lane F5, m6)", () => {
  it("uses the 24 px stage gutter (style.md: 24 px at 375), not 20", () => {
    render(<StateScreen address="ADDR"><p>x</p></StateScreen>);
    const content = document.querySelector("[data-slot=state-content]") as HTMLElement;
    expect(content.className).toContain("px-6");
    expect(content.className).not.toContain("px-5");
  });
});
