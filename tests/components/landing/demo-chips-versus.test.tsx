// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { DemoChips } from "@/components/landing/DemoChips";
import { BAKED_DEMO_WALLETS } from "@/lib/report/constants";

afterEach(cleanup);

describe("head to head sits in the free chip cell, so the landing keeps its height (UIUX-01)", () => {
  it("fills the empty fourth cell with a link to /vs when three wallets are served", () => {
    const { container } = render(<DemoChips wallets={BAKED_DEMO_WALLETS.slice(0, 3)} />);
    const link = screen.getByRole("link", { name: /head to head/i });
    expect(link.getAttribute("href")).toBe("/vs");
    expect(container.querySelectorAll("li")).toHaveLength(4);
  });

  it("adds no cell when the wallets already fill the grid", () => {
    const { container } = render(<DemoChips wallets={[...BAKED_DEMO_WALLETS]} />);
    expect(screen.queryByRole("link", { name: /head to head/i })).toBeNull();
    expect(container.querySelectorAll("li")).toHaveLength(BAKED_DEMO_WALLETS.length);
  });
});
