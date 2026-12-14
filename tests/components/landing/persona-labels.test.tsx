// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("@/components/wallet/WalletProvider", () => ({
  useWallet: () => ({ wallets: [], address: null, connect: vi.fn(), disconnect: vi.fn(), error: null }),
}));

import { DemoPool } from "@/components/landing/DemoPool";
import { servedDemoPersonas, servedDemoWallets } from "@/components/landing/demo-wallets";
import { Landing } from "@/components/landing/Landing";
import { isPersonaArtId } from "@/lib/card/persona-art";
import { canSurprise, chipsFor, pickPoolWallet } from "@/lib/demo/pool";
import { BAKED_DEMO_WALLETS } from "@/lib/report/constants";

afterEach(() => {
  cleanup();
  push.mockReset();
});

const A = "FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND";
/** Two pool wallets that are not the featured pair, so the fallback path is what runs. */
const B = "3nZqozyrSWiEjC4tj8zFGDmi8vheTyLGj6b7iDWUdrWP";
const C = "Aef54bjKc9YGvMHCXXM7Bv6BjgRs7KUSpcbYaGpHGMfG";

describe("landing demo pool", () => {
  it("reads a known persona for every served baked wallet from its committed report", () => {
    const wallets = servedDemoWallets({});
    const personas = servedDemoPersonas({}, wallets);
    expect(Object.keys(personas).sort()).toEqual([...wallets].sort());
    for (const persona of Object.values(personas)) {
      expect(isPersonaArtId(persona.id)).toBe(true);
      expect(persona.title.length).toBeGreaterThan(0);
    }
  });

  it("serves the whole pool by default, so a random pick always has a fixture behind it", () => {
    const served = servedDemoWallets({});
    expect(served).toEqual(BAKED_DEMO_WALLETS);
    // The four added on 2026-12-14 ride the same baked path as the original four.
    expect(served.length).toBeGreaterThanOrEqual(6);
  });

  it("a DEMO_WALLETS override still replaces the pool, and the chips follow what is actually served", () => {
    const served = servedDemoWallets({ DEMO_WALLETS: `${A},${B}` });
    expect(served).toEqual([A, B]);
    // A is one of the featured pair, B is not: the row shows the featured chip only, never an address nobody serves.
    expect(chipsFor(served)).toEqual([A]);
    expect(chipsFor([B, C])).toEqual([B, C]);
    expect(chipsFor([B])).toEqual([B]);
  });

  it("keeps the chips inside the served pool", () => {
    expect(chipsFor([])).toEqual([]);
    expect(chipsFor([A])).toEqual([A]);
    const only = chipsFor([B]);
    expect(only.every((address) => address === B)).toBe(true);
    for (const address of chipsFor(BAKED_DEMO_WALLETS)) expect(BAKED_DEMO_WALLETS).toContain(address);
  });

  it("draws uniformly, always inside the pool, and never at undefined for a random() of exactly 1", () => {
    const pool = [A, B];
    expect(pickPoolWallet(pool, () => 0)).toBe(A);
    expect(pickPoolWallet(pool, () => 0.999)).toBe(B);
    expect(pickPoolWallet(pool, () => 1)).toBe(B);
    expect(pickPoolWallet(pool, () => Number.NaN)).toBe(A);
    expect(pickPoolWallet([], () => 0.5)).toBeNull();
    expect(canSurprise([A])).toBe(false);
    expect(canSurprise(pool)).toBe(true);
  });

  it("shows the label above the address and keeps an unlabelled chip as the address alone", () => {
    const { container } = render(<DemoPool pool={[B, C]} labels={{ [B]: "The Grinder" }} />);
    const labels = Array.from(container.querySelectorAll("[data-slot=demo-chip-persona]")).map((n) => n.textContent);
    expect(labels).toEqual(["The Grinder"]);
    expect(screen.getAllByRole("link")).toHaveLength(2);
    expect(screen.getByRole("link", { name: /The Grinder/ }).getAttribute("href")).toBe(`/w/${B}`);
  });

  it("maps the surprise button onto the pool, never onto an address it was not given", () => {
    const draws = [0.42, 0.17];
    let i = 0;
    render(<DemoPool pool={[A, B, ...BAKED_DEMO_WALLETS]} labels={{}} random={() => draws[i++] ?? 0.42} />);
    fireEvent.click(screen.getByRole("button", { name: "Surprise me" }));
    expect(push).toHaveBeenCalledTimes(1);
    const target = String(push.mock.calls[0]?.[0]);
    expect([A, B, ...BAKED_DEMO_WALLETS].some((address) => target === `/w/${address}`)).toBe(true);
  });

  it("draws again rather than repeating the same wallet on a second tap", () => {
    const pool = [A, B];
    let i = 0;
    const draws = [0, 0, 0.9];
    render(<DemoPool pool={pool} labels={{}} random={() => draws[i++] ?? 0.9} />);
    const button = screen.getByRole("button", { name: "Surprise me" });
    fireEvent.click(button);
    expect(push).toHaveBeenLastCalledWith(`/w/${A}`);
    fireEvent.click(button);
    expect(push).toHaveBeenLastCalledWith(`/w/${B}`);
  });

  it("leaves the button out when the pool cannot offer a choice", () => {
    render(<DemoPool pool={[A]} labels={{}} random={() => 0} />);
    expect(screen.queryByRole("button", { name: "Surprise me" })).toBeNull();
    expect(screen.getAllByRole("link")).toHaveLength(1);
  });

  it("the landing renders the entry: surprise, two labelled chips, the pool count and the paste field", () => {
    const { container } = render(<Landing />);
    expect(screen.getByRole("button", { name: "Surprise me" })).toBeTruthy();
    expect(container.querySelectorAll("[data-slot=demo-chip-persona]").length).toBe(chipsFor(servedDemoWallets({})).length);
    expect(screen.getByText(/one of \d+ real wallets/i)).toBeTruthy();
    const poster = container.querySelector("[data-slot=landing-poster]");
    expect(poster?.getAttribute("width")).toBe("240");
    expect(poster?.getAttribute("height")).toBe("360");
    expect(poster?.getAttribute("src")).toContain("landing-poster.webp");
    expect(screen.getByLabelText(/^solana wallet$/i)).toBeTruthy();
    expect(screen.getByRole("link", { name: "Connect wallet" })).toBeTruthy();
  });

  it("lays the chips out as one two-column grid of equal cells", () => {
    const { container } = render(<DemoPool pool={[B, C]} labels={{}} />);
    const list = container.querySelector("[data-slot=demo-pool] ul");
    expect(list?.className).toContain("grid");
    expect(list?.className).toContain("grid-cols-2");
    for (const chip of Array.from(container.querySelectorAll("[data-slot=demo-chip]"))) {
      expect(chip.className).toContain("w-full");
      expect(chip.className).toContain("min-h-11");
    }
  });
});
