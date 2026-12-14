// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), prefetch: vi.fn() }) }));

import { DemoChips } from "@/components/landing/DemoChips";
import { poolPicks } from "./pool-fixtures";

afterEach(cleanup);

describe("head to head sits in the 2x2 block next to Surprise me (UIUX-01, D-085)", () => {
  it("always links to /vs, whatever the pool size", () => {
    for (const size of [1, 2, 3, 4]) {
      const { unmount } = render(<DemoChips pool={poolPicks().slice(0, size)} />);
      expect(screen.getByRole("link", { name: /head to head/i }).getAttribute("href")).toBe("/vs");
      unmount();
    }
  });

  it("is a 2x2 block: Surprise me, head to head, then the two featured wallets", () => {
    const { container } = render(<DemoChips pool={poolPicks()} />);
    expect(container.querySelectorAll("li")).toHaveLength(4);
    const slots = Array.from(container.querySelectorAll("li > a")).map((a) => a.getAttribute("data-slot"));
    expect(slots).toEqual(["demo-surprise", "demo-chip-versus", "demo-chip", "demo-chip"]);
  });

  it("shows no featured chip beyond two, even if more are flagged", () => {
    const pool = poolPicks().map((p) => ({ ...p, featured: true }));
    const { container } = render(<DemoChips pool={pool} />);
    expect(container.querySelectorAll("[data-slot=demo-chip]")).toHaveLength(2);
  });
});
