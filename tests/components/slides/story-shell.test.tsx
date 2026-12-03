// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { StoryShell, type StorySlide } from "@/components/slides/StoryShell";
import { ATTRIBUTION_TEXT } from "@/lib/content/attribution";

afterEach(cleanup);

const prov = { summary: "How we did it.", entries: [{ source: "coingecko" as const, endpoint: "/x", method: "m", window: "w" }] };
const slides: readonly StorySlide[] = ["Intro", "Totals", "Biggest win"].map((title, i) => ({
  id: `s${i}`,
  title,
  mood: "neutral" as const,
  provenance: prov,
  children: <p>{`body ${title}`}</p>,
}));

function current(): string {
  return screen.getByTestId("slide-body").textContent ?? "";
}

describe("StoryShell", () => {
  it("starts on the first slide, with a labelled progress step", () => {
    render(<StoryShell slides={slides} />);
    expect(current()).toContain("body Intro");
    const step = screen.getByRole("button", { name: "Slide 1 of 3: Intro" });
    expect(step.getAttribute("aria-current")).toBe("step");
  });

  it("moves with ArrowRight, Space, Enter and ArrowLeft, and clamps at the ends", () => {
    render(<StoryShell slides={slides} />);
    fireEvent.keyDown(window, { key: "ArrowRight" });
    expect(current()).toContain("Totals");
    fireEvent.keyDown(window, { key: " " });
    expect(current()).toContain("Biggest win");
    fireEvent.keyDown(window, { key: "Enter" });
    expect(current()).toContain("Biggest win");
    fireEvent.keyDown(window, { key: "ArrowLeft" });
    expect(current()).toContain("Totals");
    fireEvent.keyDown(window, { key: "Home" });
    expect(current()).toContain("Intro");
    fireEvent.keyDown(window, { key: "ArrowLeft" });
    expect(current()).toContain("Intro");
    fireEvent.keyDown(window, { key: "End" });
    expect(current()).toContain("Biggest win");
  });

  it("tap zones: right side goes next, left side goes previous, buttons are ignored", () => {
    render(<StoryShell slides={slides} />);
    fireEvent.click(screen.getByTestId("tap-next"));
    expect(current()).toContain("Totals");
    fireEvent.click(screen.getByTestId("tap-prev"));
    expect(current()).toContain("Intro");
    fireEvent.click(screen.getByRole("button", { name: "Slide 3 of 3: Biggest win" }));
    expect(current()).toContain("Biggest win");
  });

  it("the slide body receives touch and wheel itself (it scrolls) and a bare tap on it still turns the slide", () => {
    render(<StoryShell slides={slides} />);
    const body = screen.getByTestId("slide-body");
    expect(body.className).not.toContain("pointer-events-none");
    expect(body.className).toContain("overflow-y-auto");
    fireEvent.click(body.querySelector("p") as HTMLElement);
    expect(current()).toContain("Totals");
  });

  it("announces the slide change politely and does not steal focus", () => {
    render(<StoryShell slides={slides} />);
    const live = screen.getByTestId("live-region");
    expect(live.getAttribute("aria-live")).toBe("polite");
    const before = document.activeElement;
    fireEvent.keyDown(window, { key: "ArrowRight" });
    expect(live.textContent).toBe("Slide 2 of 3: Totals");
    expect(document.activeElement).toBe(before);
  });

  it("swipes: a left swipe goes next, a right swipe goes previous, a short one does nothing", () => {
    render(<StoryShell slides={slides} />);
    const area = screen.getByTestId("swipe-area");
    fireEvent.touchStart(area, { touches: [{ clientX: 300, clientY: 100 }] });
    fireEvent.touchEnd(area, { changedTouches: [{ clientX: 100, clientY: 104 }] });
    expect(current()).toContain("Totals");
    fireEvent.touchStart(area, { touches: [{ clientX: 100, clientY: 100 }] });
    fireEvent.touchEnd(area, { changedTouches: [{ clientX: 120, clientY: 100 }] });
    expect(current()).toContain("Totals");
    fireEvent.touchStart(area, { touches: [{ clientX: 100, clientY: 100 }] });
    fireEvent.touchEnd(area, { changedTouches: [{ clientX: 300, clientY: 100 }] });
    expect(current()).toContain("Intro");
  });

  it("shows the attribution on every slide and opens the drawer with the info button or i", () => {
    render(<StoryShell slides={slides} />);
    expect(screen.getByLabelText(ATTRIBUTION_TEXT)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "How we computed this" }));
    expect(screen.getByText("How we did it.")).toBeTruthy();
    expect(screen.getByText("/x")).toBeTruthy();
  });

  it("does not navigate while the drawer is open", () => {
    render(<StoryShell slides={slides} />);
    fireEvent.keyDown(window, { key: "i" });
    expect(screen.getByText("How we did it.")).toBeTruthy();
    fireEvent.keyDown(window, { key: "ArrowRight" });
    expect(current()).toContain("Intro");
  });

  describe("end of the deck", () => {
    it("offers Watch again and Try another wallet only on the last slide", () => {
      render(<StoryShell slides={slides} />);
      expect(screen.queryByRole("button", { name: "Watch again" })).toBeNull();
      expect(screen.queryByRole("link", { name: "Try another wallet" })).toBeNull();
      fireEvent.keyDown(window, { key: "End" });
      expect(screen.getAllByRole("button", { name: "Watch again" }).length).toBeGreaterThan(0);
      expect(screen.getByRole("link", { name: "Try another wallet" }).getAttribute("href")).toBe("/?focus=address");
    });

    it("Watch again returns to the first slide", () => {
      render(<StoryShell slides={slides} />);
      fireEvent.keyDown(window, { key: "End" });
      fireEvent.click(screen.getAllByRole("button", { name: "Watch again" })[0] as HTMLElement);
      expect(current()).toContain("body Intro");
      expect(screen.queryByRole("link", { name: "Try another wallet" })).toBeNull();
    });

    it("ArrowRight on the last slide moves focus to Watch again instead of doing nothing, and does not loop", () => {
      render(<StoryShell slides={slides} />);
      fireEvent.keyDown(window, { key: "End" });
      fireEvent.keyDown(window, { key: "ArrowRight" });
      expect(current()).toContain("Biggest win");
      const focused = document.activeElement as HTMLElement;
      expect(focused.textContent).toBe("Watch again");
    });

    it("the desktop Next control is not a dead end on the last slide", () => {
      render(<StoryShell slides={slides} />);
      fireEvent.keyDown(window, { key: "End" });
      expect(screen.queryByRole("button", { name: "Next slide" })).toBeNull();
    });

    it("a bare tap on the last slide does not loop back to the start", () => {
      render(<StoryShell slides={slides} />);
      fireEvent.keyDown(window, { key: "End" });
      fireEvent.click(screen.getByTestId("tap-next"));
      expect(current()).toContain("Biggest win");
    });
  });
});
