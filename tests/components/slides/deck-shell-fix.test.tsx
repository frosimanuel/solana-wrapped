// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { StoryShell, type StorySlide } from "@/components/slides/StoryShell";
import { ErrorState, LoadingState, RATE_LIMIT_DEFAULT_WAIT_SECONDS } from "@/components/slides/states";
import { LOADING_LINES, RATE_LIMIT_LONG_COPY } from "@/lib/slides/copy";

vi.mock("@/components/slides/ProvenanceDrawer", () => ({ ProvenanceDrawer: () => null }));
vi.mock("@/components/slides/AttributionLink", () => ({ AttributionLink: () => null }));

afterEach(cleanup);

const provenance = { source: "x", endpoint: "y", method: "z", window: "w" } as never;

function slide(id: string): StorySlide {
  return { id, title: id, mood: "neutral", provenance, children: <p>{id}</p> };
}

// Rewritten for wrapped-direction.md invariant 1 and section 3: the field owns the whole viewport, and a dark field
// (night, ultraviolet) puts the dark scope on the page root, not only on the phone-ratio column.
describe("a dark field owns the whole viewport (invariant 1)", () => {
  it("puts the dark scope on the page root, not only on the 520px column", () => {
    render(<StoryShell slides={[slide("totals"), slide("graveyard")]} initialIndex={1} />);
    const root = screen.getByTestId("stage-root");
    expect(root.classList.contains("dark")).toBe(true);
  });
  it("stays dark on every field, there is no light field (D-059 spec change)", () => {
    render(<StoryShell slides={[slide("totals"), slide("graveyard")]} initialIndex={0} />);
    const root = screen.getByTestId("stage-root");
    expect(root.classList.contains("dark")).toBe(true);
  });
});

describe("loading comparison line only when a rank can show", () => {
  const compare = LOADING_LINES.findIndex((l) => l.startsWith("Comparing"));
  it("is hidden when the sample size is unknown", () => {
    const { container } = render(<LoadingState counts={{}} />);
    expect(container.textContent).not.toContain("Comparing");
    expect(container.querySelectorAll("[data-slot='loading-line']").length).toBe(1);
  });
  it("is hidden for the 20-wallet placeholder", () => {
    const { container } = render(<LoadingState counts={{}} sampleWallets={20} />);
    expect(container.textContent).not.toContain("Comparing");
  });
  it("shows the real count once the sample is at least 100", () => {
    const { container } = render(<LoadingState counts={{}} sampleWallets={1000} activeLine={3} />);
    expect(container.textContent).toContain("Comparing you with 1,000 wallets");
    expect(compare).toBeGreaterThan(-1);
  });
});

describe("rate limit without Retry-After", () => {
  it("counts down a named default with a disabled button and keeps the example wallet", () => {
    const onExample = vi.fn();
    render(<ErrorState error="rate-limit" period="2026" onAction={() => undefined} onExample={onExample} />);
    const retry = screen.getByRole("button", { name: `Retry in ${RATE_LIMIT_DEFAULT_WAIT_SECONDS}s` }) as HTMLButtonElement;
    expect(retry.disabled).toBe(true);
    const example = screen.getByRole("button", { name: RATE_LIMIT_LONG_COPY.action }) as HTMLButtonElement;
    expect(example.disabled).toBe(false);
    example.click();
    expect(onExample).toHaveBeenCalledTimes(1);
  });
  it("other errors get no default countdown", () => {
    render(<ErrorState error="unknown" period="2026" onAction={() => undefined} />);
    expect((screen.getByRole("button") as HTMLButtonElement).disabled).toBe(false);
  });
});
