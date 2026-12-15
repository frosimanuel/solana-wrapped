// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), prefetch: vi.fn() }) }));
vi.mock("@/components/wallet/WalletProvider", () => ({
  useWallet: () => ({ wallets: [], address: null, connect: vi.fn(), disconnect: vi.fn(), error: null }),
}));

import { DemoChips } from "@/components/landing/DemoChips";
import { servedDemoPersonas, servedDemoPool, servedDemoWallets, type DemoPick } from "@/components/landing/demo-wallets";
import { Landing } from "@/components/landing/Landing";
import { isPersonaArtId } from "@/lib/card/persona-art";

afterEach(cleanup);

describe("landing sample chips carry the persona (R3-04)", () => {
  it("reads a known persona for every served baked wallet from its committed report", () => {
    const wallets = servedDemoWallets({});
    const personas = servedDemoPersonas({}, wallets);
    expect(Object.keys(personas).sort()).toEqual([...wallets].sort());
    for (const persona of Object.values(personas)) {
      expect(isPersonaArtId(persona.id)).toBe(true);
      expect(persona.title.length).toBeGreaterThan(0);
    }
  });

  it("DemoChips shows the title above the address and keeps an untitled chip as the address alone", () => {
    const a = "FKeyAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA";
    const b = "HfzGBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB";
    const pool: DemoPick[] = [
      { address: a, title: "The Grinder", line: "A line.", featured: true },
      { address: b, title: null, line: null, featured: true },
    ];
    const { container } = render(<DemoChips pool={pool} />);
    const labels = Array.from(container.querySelectorAll("[data-slot=demo-chip-persona]")).map((n) => n.textContent);
    expect(labels).toEqual(["The Grinder"]);
    const chips = Array.from(container.querySelectorAll("[data-slot=demo-chip]"));
    expect(chips).toHaveLength(2);
    expect(screen.getByRole("link", { name: /The Grinder/ }).getAttribute("href")).toBe(`/w/${a}`);
    expect(chips[0]?.getAttribute("title")).toBe("A line.");
    expect(chips[1]?.getAttribute("title")).toBeNull();
  });

  // UIUX-01/02: the chips were intrinsic-width flex children, so four of them made a 1+2+1 rag whose last chip and the
  // sample line fell below a 1280x800 frame with no scrollbar. One grid, two equal columns: aligned and one row shorter.
  it("lays the chips out as one two-column grid of equal cells", () => {
    const { container } = render(<DemoChips pool={servedDemoPool({})} />);
    const list = container.querySelector("[data-slot=demo-chips] ul");
    expect(list?.className).toContain("grid");
    expect(list?.className).toContain("grid-cols-2");
    expect(list?.className).not.toContain("flex-wrap");
    for (const chip of Array.from(container.querySelectorAll("[data-slot=demo-chip]"))) {
      expect(chip.className).toContain("w-full");
      expect(chip.className).toContain("min-h-11");
    }
    expect(container.querySelector("[data-slot=demo-chips] p")?.textContent).toBe("Or try a real wallet");
  });

  // Wave 2 (landing-hook): the featured chips left the first screen; the real example is the one wallet shown by name.
  it("the landing shows no persona chip, one poster with a fixed size, and keeps the paste field", () => {
    const { container } = render(<Landing />);
    const featured = servedDemoPool({}).filter((p) => p.featured);
    expect(featured).toHaveLength(2);
    expect(container.querySelectorAll("[data-slot=demo-chip-persona]")).toHaveLength(0);
    const poster = container.querySelector("[data-slot=landing-poster]");
    expect(poster?.getAttribute("width")).toBe("240");
    expect(poster?.getAttribute("height")).toBe("360");
    // R4-11: the keyed poster (transparent ground), not the card's object-on-black still.
    expect(poster?.getAttribute("src")).toContain("landing-poster.webp");
    expect(screen.getByLabelText(/^solana wallet$/i)).toBeTruthy();
    expect(screen.getByRole("button", { name: "Connect wallet" })).toBeTruthy();
  });
});
