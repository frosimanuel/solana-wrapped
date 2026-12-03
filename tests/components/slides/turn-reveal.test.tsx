// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { ShareReveal } from "@/components/slides/ShareReveal";
import { EndRow } from "@/components/slides/EndRow";
import { TurnReveal } from "@/components/slides/TurnReveal";
import { SettleProvider } from "@/components/stage/SettleProvider";
import { BEATS, EASE } from "@/lib/motion/beats";

afterEach(cleanup);

const timing = {
  edgeStartMs: BEATS.card.edgeStartMs,
  edgeMs: BEATS.card.edgeMs,
  faceStartMs: BEATS.card.faceStartMs,
  faceMs: BEATS.card.faceMs,
  faceFadeMs: BEATS.card.faceFadeMs,
};

function vars(el: HTMLElement): Record<string, string> {
  const out: Record<string, string> = {};
  for (const name of ["--turn-edge-d", "--turn-edge", "--turn-face-d", "--turn-face", "--turn-fade", "--turn-ease-edge", "--turn-ease-face"]) {
    out[name] = el.style.getPropertyValue(name);
  }
  return out;
}

describe("TurnReveal", () => {
  it("takes every time from beats.ts: edge 120/360, face 480/480, fade 600", () => {
    render(
      <TurnReveal timing={timing}>
        <p>face</p>
      </TurnReveal>,
    );
    const root = screen.getByTestId("turn-reveal");
    expect(vars(root)).toEqual({
      "--turn-edge-d": `${BEATS.card.edgeStartMs}ms`,
      "--turn-edge": `${BEATS.card.edgeMs}ms`,
      "--turn-face-d": `${BEATS.card.faceStartMs}ms`,
      "--turn-face": `${BEATS.card.faceMs}ms`,
      "--turn-fade": `${BEATS.card.faceFadeMs}ms`,
      "--turn-ease-edge": EASE.in,
      "--turn-ease-face": EASE.face,
    });
    expect(BEATS.card.edgeStartMs).toBe(120);
    expect(BEATS.card.faceStartMs).toBe(480);
  });

  it("puts the face behind a flat back and keeps the back out of the reading order", () => {
    render(
      <TurnReveal timing={timing}>
        <p>face</p>
      </TurnReveal>,
    );
    expect(screen.getByTestId("turn-back").getAttribute("aria-hidden")).toBe("true");
    expect(screen.getByText("face").closest("[data-testid=turn-face]")).not.toBeNull();
  });

  it("runs while the screen is active, waits while the wipe is still bringing it in, waits when paused", () => {
    const { rerender } = render(
      <SettleProvider active={false}>
        <TurnReveal timing={timing}>x</TurnReveal>
      </SettleProvider>,
    );
    expect(screen.getByTestId("turn-reveal").getAttribute("data-run")).toBe("false");
    rerender(
      <SettleProvider active>
        <TurnReveal timing={timing}>x</TurnReveal>
      </SettleProvider>,
    );
    expect(screen.getByTestId("turn-reveal").getAttribute("data-run")).toBe("true");
    rerender(
      <SettleProvider active>
        <TurnReveal timing={timing} paused>
          x
        </TurnReveal>
      </SettleProvider>,
    );
    expect(screen.getByTestId("turn-reveal").getAttribute("data-run")).toBe("false");
  });

  it("goes to the face at once when the screen is settled", () => {
    render(
      <SettleProvider settled>
        <TurnReveal timing={timing}>x</TurnReveal>
      </SettleProvider>,
    );
    expect(screen.getByTestId("turn-reveal").getAttribute("data-settled")).toBe("true");
  });
});

describe("Share row and end row beats", () => {
  it("Share fades in at 1,800 ms for 200 ms", () => {
    render(
      <ShareReveal>
        <button type="button">Share</button>
      </ShareReveal>,
    );
    const el = screen.getByTestId("share-reveal");
    expect(el.style.getPropertyValue("--d")).toBe(String(BEATS.card.shareStartMs));
    expect(el.style.getPropertyValue("--dur")).toBe(`${BEATS.card.shareFadeMs}ms`);
    expect(BEATS.card.shareStartMs).toBe(1800);
    expect(screen.getByRole("button", { name: "Share" })).toBeTruthy();
  });

  it("the end row stages at 2,200 ms and keeps both ways to start again", () => {
    render(
      <SettleProvider>
        <EndRow onWatchAgain={() => {}} />
      </SettleProvider>,
    );
    const row = screen.getByTestId("end-actions");
    expect(row.style.getPropertyValue("--d")).toBe(String(BEATS.card.endRowStartMs));
    expect(row.style.getPropertyValue("--dur")).toBe(`${BEATS.card.endRowFadeMs}ms`);
    expect(screen.getByRole("button", { name: "Watch again" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Try another wallet" }).getAttribute("href")).toBe("/?focus=address");
  });

  it("both go final when settled", () => {
    render(
      <SettleProvider settled>
        <ShareReveal>x</ShareReveal>
        <EndRow onWatchAgain={() => {}} />
      </SettleProvider>,
    );
    expect(screen.getByTestId("share-reveal").getAttribute("data-settled")).toBe("true");
    expect(screen.getByTestId("end-actions").getAttribute("data-settled")).toBe("true");
  });
});
