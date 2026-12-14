// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const push = vi.fn();
const prefetch = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push, prefetch }) }));

import { SURPRISE_REVEAL_MS, SURPRISE_STORAGE_KEY } from "@/components/landing/surprise";
import { SurpriseMe } from "@/components/landing/SurpriseMe";
import type { DemoPick } from "@/components/landing/demo-wallets";

const POOL: readonly DemoPick[] = [
  { address: "AddrOne", title: "The One", line: "Line one.", featured: true },
  { address: "AddrTwo", title: "The Two", line: "Line two.", featured: false },
  { address: "AddrThree", title: null, line: null, featured: false },
];

beforeEach(() => {
  vi.useFakeTimers();
  window.sessionStorage.clear();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  push.mockReset();
  prefetch.mockReset();
});

function link(): HTMLElement {
  return screen.getByRole("link");
}

describe("SurpriseMe", () => {
  it("renders a plain link to the first pool wallet (the no-JS path)", () => {
    render(<SurpriseMe pool={POOL} />);
    expect(link().getAttribute("href")).toBe("/w/AddrOne");
    expect(link().getAttribute("data-slot")).toBe("demo-surprise");
    expect(link().textContent).toContain("Surprise me");
    expect(link().textContent).toContain("3 real wallets");
  });

  it("renders nothing for an empty pool", () => {
    const { container } = render(<SurpriseMe pool={[]} />);
    expect(container.firstChild).toBeNull();
  });

  it("shows the picked title and line, and pushes only after SURPRISE_REVEAL_MS", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.4); // 3 choices, index 1
    render(<SurpriseMe pool={POOL} />);
    const notPrevented = fireEvent.click(link());
    expect(notPrevented).toBe(false);
    expect(link().textContent).toContain("The Two");
    expect(link().textContent).toContain("Line two.");
    expect(prefetch).toHaveBeenCalledWith("/w/AddrTwo");
    act(() => {
      vi.advanceTimersByTime(SURPRISE_REVEAL_MS - 1);
    });
    expect(push).not.toHaveBeenCalled();
    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(push).toHaveBeenCalledTimes(1);
    expect(push).toHaveBeenCalledWith("/w/AddrTwo");
    expect(window.sessionStorage.getItem(SURPRISE_STORAGE_KEY)).toBe("AddrTwo");
  });

  it("reserves the pick content before clicking and announces only the displayed choice", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.4);
    render(<SurpriseMe pool={POOL} />);
    const size = Array.from(link().querySelectorAll(".surprise-size"));
    expect(size).toHaveLength(POOL.length);
    expect(size.every((item) => item.getAttribute("aria-hidden") === "true")).toBe(true);
    fireEvent.click(link());
    expect(Array.from(link().querySelectorAll(".surprise-size"))).toEqual(size);
    const live = link().querySelector("[aria-live=polite]");
    expect(live?.getAttribute("aria-atomic")).toBe("true");
    expect(live?.textContent).toBe("The TwoLine two.");
  });

  it("falls back to the short address when the pick has no line", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.99);
    render(<SurpriseMe pool={POOL} />);
    fireEvent.click(link());
    expect(link().getAttribute("data-picked")).toBe("AddrThree");
    expect(link().textContent).not.toContain("Surprise me");
  });

  it.each([
    ["ctrl", { ctrlKey: true }],
    ["meta", { metaKey: true }],
    ["shift", { shiftKey: true }],
    ["alt", { altKey: true }],
    ["middle button", { button: 1 }],
  ])("does not intercept a %s click", (_name, init) => {
    render(<SurpriseMe pool={POOL} />);
    const notPrevented = fireEvent.click(link(), init);
    expect(notPrevented).toBe(true);
    act(() => {
      vi.advanceTimersByTime(SURPRISE_REVEAL_MS * 2);
    });
    expect(push).not.toHaveBeenCalled();
    expect(link().textContent).toContain("Surprise me");
  });

  it("never picks the previous wallet from sessionStorage", () => {
    window.sessionStorage.setItem(SURPRISE_STORAGE_KEY, "AddrOne");
    vi.spyOn(Math, "random").mockReturnValue(0); // first of the remaining choices
    render(<SurpriseMe pool={POOL} />);
    fireEvent.click(link());
    act(() => {
      vi.advanceTimersByTime(SURPRISE_REVEAL_MS);
    });
    expect(push).toHaveBeenCalledWith("/w/AddrTwo");
  });

  it("a second click during the reveal does not push twice", () => {
    render(<SurpriseMe pool={POOL} />);
    fireEvent.click(link());
    fireEvent.click(link());
    act(() => {
      vi.advanceTimersByTime(SURPRISE_REVEAL_MS * 2);
    });
    expect(push).toHaveBeenCalledTimes(1);
  });

  it("a second click during the reveal opens the revealed pick immediately", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.4); // 3 choices, index 1: not the first wallet
    render(<SurpriseMe pool={POOL} />);
    expect(fireEvent.click(link())).toBe(false);
    // The fallback href now points at the pick, so even a click the browser followed would not land on the first wallet.
    expect(link().getAttribute("href")).toBe("/w/AddrTwo");
    act(() => {
      vi.advanceTimersByTime(SURPRISE_REVEAL_MS / 2);
    });
    const secondNotPrevented = fireEvent.click(link());
    expect(secondNotPrevented).toBe(false);
    expect(push).toHaveBeenCalledExactlyOnceWith("/w/AddrTwo");
    act(() => {
      vi.advanceTimersByTime(SURPRISE_REVEAL_MS);
    });
    expect(push).toHaveBeenCalledTimes(1);
    expect(push).toHaveBeenCalledWith("/w/AddrTwo");
  });
});
