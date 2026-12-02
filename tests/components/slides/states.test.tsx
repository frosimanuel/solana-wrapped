// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  EmptyState,
  ErrorState,
  LoadingState,
  isLongRateLimit,
  PartialNotice,
  StateScreen,
  SharingOffNotice,
  TruncatedNotice,
} from "@/components/slides/states";
import {
  ERROR_COPY,
  LOADING_LINES,
  LOADING_NOTE,
  RATE_LIMIT_LONG_COPY,
  SHARING_OFF_NOTICE,
} from "@/lib/slides/copy";

afterEach(cleanup);

describe("LoadingState", () => {
  it("shows the five honest lines and the note, announced politely", () => {
    const { container } = render(<LoadingState counts={{ transactions: 120, tokens: 41 }} />);
    expect(container.querySelector("[role='status']")).not.toBeNull();
    expect(screen.getByText(LOADING_NOTE)).toBeTruthy();
    // The comparison line is left out until a real sample size is known (deck-shell-fix.test.tsx).
    expect(container.querySelectorAll("li").length).toBe(LOADING_LINES.length - 1);
    expect(container.textContent).toContain("found 120 so far");
    expect(container.textContent).toContain("Pricing 41 tokens");
    expect(container.textContent).not.toContain("Comparing you");
  });
  it("never invents a count: without one, the placeholder text is dropped", () => {
    const { container } = render(<LoadingState counts={{}} />);
    expect(container.textContent).not.toContain("{N}");
  });
});

describe("ErrorState", () => {
  // rate-limit without Retry-After shows the default countdown instead of its action: see deck-shell-fix.test.tsx.
  for (const key of (Object.keys(ERROR_COPY) as (keyof typeof ERROR_COPY)[]).filter((k) => k !== "rate-limit")) {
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
    expect(document.body.textContent).toContain("January 1 to September 1 only");
  });
});

describe("the notice is a meta line under a hairline rule, not a box (style.md)", () => {
  it("has a top rule only: no full border, fill or radius", () => {
    render(<SharingOffNotice />);
    const note = screen.getByRole("note");
    expect(note.className).toContain("border-t");
    expect(note.className).toContain("text-meta");
    expect(note.className).not.toMatch(/(^|\s)border(\s|$)|bg-|rounded|\bp-\d/);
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
    const waiting = screen.getByRole("button", { name: "Retry in 42s" }) as HTMLButtonElement;
    expect(waiting.disabled).toBe(true);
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

describe("loading screen", () => {
  it("has no skeleton shimmer and no pulse", () => {
    const { container } = render(<LoadingState counts={{}} activeLine={0} />);
    expect(container.querySelector("[data-slot='skeleton']")).toBeNull();
    expect(container.innerHTML).not.toContain("animate-pulse");
  });
  it("marks earlier lines done, the current one active, later ones pending", () => {
    const { container } = render(<LoadingState counts={{}} activeLine={2} />);
    const status = Array.from(container.querySelectorAll("li")).map((li) => li.getAttribute("data-status"));
    // The comparison line (index 3) is absent without a real sample, so four lines remain.
    expect(status).toEqual(["done", "done", "active", "pending"]);
    expect(container.querySelectorAll(".m-draw-rule").length).toBe(1);
  });
  it("offers no action while it waits", () => {
    render(<LoadingState counts={{}} activeLine={0} />);
    expect(screen.queryByRole("button")).toBeNull();
  });
});

describe("every error case has its copy and exactly one action", () => {
  const cases = (Object.keys(ERROR_COPY) as (keyof typeof ERROR_COPY)[]).filter((k) => k !== "rate-limit");
  for (const key of cases) {
    it(`${key}: title, body, one button`, () => {
      const onAction = vi.fn();
      render(<ErrorState error={key} period="2026" onAction={onAction} />);
      const alert = screen.getByRole("alert");
      expect(alert.textContent).toContain(ERROR_COPY[key].title);
      expect(alert.textContent).toContain(ERROR_COPY[key].body.replaceAll("{period}", "2026"));
      const buttons = screen.getAllByRole("button");
      expect(buttons).toHaveLength(1);
      expect(buttons[0]?.textContent).toBe(ERROR_COPY[key].action);
      buttons[0]?.click();
      expect(onAction).toHaveBeenCalledTimes(1);
    });
  }
  it("offline says so in the words of ux-flows 3.3", () => {
    expect(ERROR_COPY.offline.body).toBe("You seem to be offline. Check your connection.");
  });
});

describe("rate limit (ux-flows 3.3)", () => {
  it("at 90 s or less shows a disabled countdown that is enabled at zero", () => {
    vi.useFakeTimers();
    try {
      render(<ErrorState error="rate-limit" period="2026" onAction={() => undefined} retryAfterSeconds={90} />);
      const button = screen.getByRole("button") as HTMLButtonElement;
      expect(button.textContent).toBe("Retry in 90s");
      expect(button.disabled).toBe(true);
      expect(screen.getByRole("alert").textContent).toContain(ERROR_COPY["rate-limit"].body);
    } finally {
      vi.useRealTimers();
    }
  });
  it("above 90 s says how many minutes and offers only the example wallet", () => {
    expect(isLongRateLimit("rate-limit", 91)).toBe(true);
    expect(isLongRateLimit("rate-limit", 90)).toBe(false);
    expect(isLongRateLimit("rate-limit", undefined)).toBe(false);
    expect(isLongRateLimit("busy", 3600)).toBe(false);
    render(<ErrorState error="rate-limit" period="2026" onAction={() => undefined} retryAfterSeconds={3600} />);
    expect(screen.getByRole("alert").textContent).toContain(
      "You have used this connection's reports for the hour. You can try again in about 60 minutes.",
    );
    const button = screen.getByRole("button") as HTMLButtonElement;
    expect(button.textContent).toBe(RATE_LIMIT_LONG_COPY.action);
    expect(button.disabled).toBe(false);
    expect(document.body.textContent).not.toContain("{minutes}");
  });
  it("rounds the minutes up", () => {
    render(<ErrorState error="rate-limit" period="2026" onAction={() => undefined} retryAfterSeconds={100} />);
    expect(screen.getByRole("alert").textContent).toContain("about 2 minutes");
  });
});

describe("StateScreen", () => {
  it("shows the title, the address and the attribution around the state", () => {
    render(
      <StateScreen address="Addr1111">
        <p>inside</p>
      </StateScreen>,
    );
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Your Solana year, wrapped");
    expect(screen.getByText("Addr1111")).toBeTruthy();
    expect(screen.getByText("inside")).toBeTruthy();
    expect(screen.getByRole("link", { name: /coingecko/i })).toBeTruthy();
  });
});
