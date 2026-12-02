// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import {
  EmptyState,
  ErrorState,
  FallbackBanner,
  LoadingState,
  PartialNotice,
  SharingOffNotice,
  TruncatedNotice,
} from "@/components/slides/states";
import { ERROR_COPY, FALLBACK_BANNER, LOADING_LINES, LOADING_NOTE, SHARING_OFF_NOTICE } from "@/lib/slides/copy";

afterEach(cleanup);

describe("LoadingState", () => {
  it("shows the five honest lines and the note, announced politely", () => {
    const { container } = render(<LoadingState counts={{ transactions: 120, tokens: 41 }} />);
    expect(container.querySelector("[role='status']")).not.toBeNull();
    expect(screen.getByText(LOADING_NOTE)).toBeTruthy();
    expect(container.querySelectorAll("li").length).toBe(LOADING_LINES.length);
    expect(container.textContent).toContain("found 120 so far");
    expect(container.textContent).toContain("Pricing 41 tokens");
    expect(container.textContent).toContain("Comparing you with other wallets");
  });
  it("never invents a count: without one, the placeholder text is dropped", () => {
    const { container } = render(<LoadingState counts={{}} />);
    expect(container.textContent).not.toContain("{N}");
  });
});

describe("ErrorState", () => {
  for (const key of Object.keys(ERROR_COPY) as (keyof typeof ERROR_COPY)[]) {
    it(`renders title, body and action for ${key}`, () => {
      render(<ErrorState error={key} period="2026 so far" onAction={() => undefined} />);
      expect(screen.getByRole("heading", { name: ERROR_COPY[key].title })).toBeTruthy();
      expect(screen.getByRole("button", { name: ERROR_COPY[key].action })).toBeTruthy();
      expect(document.body.textContent).not.toContain("{period}");
    });
  }
});

describe("notices", () => {
  it("renders the empty sentence", () => {
    render(<EmptyState text="No losing trades found. Suspiciously good." />);
    expect(screen.getByText("No losing trades found. Suspiciously good.")).toBeTruthy();
  });
  it("renders the fallback banner", () => {
    render(<FallbackBanner />);
    expect(screen.getByText(FALLBACK_BANNER)).toBeTruthy();
  });
  it("renders the sharing-off notice", () => {
    render(<SharingOffNotice />);
    expect(screen.getByText(SHARING_OFF_NOTICE)).toBeTruthy();
  });
  it("fills the partial and truncated notices", () => {
    render(
      <>
        <PartialNotice count={50} />
        <TruncatedNotice date="September 1" />
      </>,
    );
    expect(document.body.textContent).toContain("We priced the top 50 tokens");
    expect(document.body.textContent).toContain("Jan 1 to September 1 only");
  });
});

describe("states wiring additions", () => {
  it("marks the active loading line and shows the slow note", () => {
    const { container } = render(<LoadingState counts={{}} activeLine={1} slow />);
    const items = container.querySelectorAll("li");
    expect(items[1]?.getAttribute("aria-current")).toBe("step");
    expect(items[0]?.getAttribute("aria-current")).toBeNull();
    expect(container.textContent).toContain("longer than usual");
  });

  it("puts the Retry-After hint in the rate-limit action only", () => {
    render(<ErrorState error="rate-limit" period="2026" onAction={() => {}} retryAfterSeconds={42} />);
    expect(screen.getByRole("button", { name: "Retry in 42 seconds" })).toBeTruthy();
    cleanup();
    render(<ErrorState error="unknown" period="2026" onAction={() => {}} retryAfterSeconds={42} />);
    expect(screen.getByRole("button", { name: ERROR_COPY.unknown.action })).toBeTruthy();
  });

  it("has copy for every new case", () => {
    for (const key of ["job-expired", "not-ready", "budget-exhausted", "wallet-too-large", "busy", "jobs-off", "slow"] as const) {
      expect(ERROR_COPY[key].title.length).toBeGreaterThan(0);
    }
  });
});
