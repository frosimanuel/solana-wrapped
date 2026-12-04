// @vitest-environment jsdom
// D-068: /dev/art is the only page that shows placeholders; it 404s in production.
import { render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import ArtInventoryPage from "@/app/dev/art/page";
import { ART_ASSETS, GENERATED_IDS } from "@/lib/art/manifest";

vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("notFound");
  },
}));

afterEach(() => vi.unstubAllEnvs());

describe("/dev/art", () => {
  it("lists every art id with its slot size and a placeholder or generated status", () => {
    vi.stubEnv("NODE_ENV", "development");
    const { container } = render(<ArtInventoryPage />);
    for (const a of ART_ASSETS) {
      const row = container.querySelector(`[data-art-row="${a.id}"]`);
      expect(row, a.id).not.toBeNull();
      expect(row?.textContent).toContain(`${a.width}x${a.height}`);
      expect(row?.textContent).toContain(GENERATED_IDS.has(a.id) ? "generated" : "placeholder");
    }
  });

  it("shows the placeholder images (the opt-in), and only here", () => {
    vi.stubEnv("NODE_ENV", "development");
    const { container } = render(<ArtInventoryPage />);
    expect(container.querySelectorAll("img[data-art]").length).toBe(ART_ASSETS.length);
  });

  it("404s in production", () => {
    vi.stubEnv("NODE_ENV", "production");
    expect(() => render(<ArtInventoryPage />)).toThrow();
  });
});
