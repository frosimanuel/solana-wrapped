// @vitest-environment jsdom
import { render } from "@testing-library/react";
import { vi, describe, it, expect } from "vitest";

vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("notFound");
  },
  useSearchParams: () => new URLSearchParams(),
}));

import StatesPage from "@/app/dev/states/page";

describe("/dev/states label bar", () => {
  it("sits on the dark aura base: ink background, paper text, so it does not read as a cream strip over the night screens", () => {
    const { container } = render(<StatesPage />);
    const label = container.querySelector("section p");
    expect(label?.className).toMatch(/bg-ink/);
    expect(label?.className).toMatch(/text-paper/);
    expect(label?.className).not.toMatch(/text-text-2/);
  });
});
