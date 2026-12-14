// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("@/components/wallet/WalletProvider", () => ({
  useWallet: () => ({ wallets: [], address: null, connect: vi.fn(), disconnect: vi.fn(), error: null }),
}));

import { DemoChips } from "@/components/landing/DemoChips";
import { servedDemoPersonas, servedDemoWallets } from "@/components/landing/demo-wallets";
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

  it("DemoChips shows the label above the address and keeps an unlabelled chip as the address alone", () => {
    const a = "FKeyAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA";
    const b = "HfzGBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB";
    const { container } = render(<DemoChips wallets={[a, b]} labels={{ [a]: "The Grinder" }} />);
    const labels = Array.from(container.querySelectorAll("[data-slot=demo-chip-persona]")).map((n) => n.textContent);
    expect(labels).toEqual(["The Grinder"]);
    expect(screen.getAllByRole("link")).toHaveLength(2);
    expect(screen.getByRole("link", { name: /The Grinder/ }).getAttribute("href")).toBe(`/w/${a}`);
  });

  // UIUX-01/02: the chips were intrinsic-width flex children, so four of them made a 1+2+1 rag whose last chip and the
  // sample line fell below a 1280x800 frame with no scrollbar. One grid, two equal columns: aligned and one row shorter.
  it("lays the chips out as one two-column grid of equal cells", () => {
    const { container } = render(<DemoChips wallets={servedDemoWallets({})} />);
    const list = container.querySelector("[data-slot=demo-chips] ul");
    expect(list?.className).toContain("grid");
    expect(list?.className).toContain("grid-cols-2");
    expect(list?.className).not.toContain("flex-wrap");
    for (const chip of Array.from(container.querySelectorAll("[data-slot=demo-chip]"))) {
      expect(chip.className).toContain("w-full");
      expect(chip.className).toContain("min-h-11");
    }
    expect(container.querySelector("[data-slot=demo-chips] p")?.textContent).toBe("Or try an example wallet");
  });

  it("the landing renders labelled chips, one poster with a fixed size, and keeps the paste field", () => {
    const { container } = render(<Landing />);
    expect(container.querySelectorAll("[data-slot=demo-chip-persona]").length).toBe(servedDemoWallets({}).length);
    const poster = container.querySelector("[data-slot=landing-poster]");
    expect(poster?.getAttribute("width")).toBe("240");
    expect(poster?.getAttribute("height")).toBe("360");
    // R4-11: the keyed poster (transparent ground), not the card's object-on-black still.
    expect(poster?.getAttribute("src")).toContain("landing-poster.webp");
    expect(screen.getByLabelText(/^solana wallet$/i)).toBeTruthy();
    expect(screen.getByRole("link", { name: "Connect wallet" })).toBeTruthy();
  });
});
