// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("@/components/wallet/WalletProvider", () => ({
  useWallet: () => ({ wallets: [], address: null, connect: vi.fn(), disconnect: vi.fn(), error: null }),
}));

import { servedDemoWallets } from "@/components/landing/demo-wallets";
import { Landing } from "@/components/landing/Landing";
import { chipsFor } from "@/lib/demo/pool";
import { BAKED_DEMO_WALLETS } from "@/lib/report/constants";

const THIN = "HfzGPZXFHfu1qfp73yAhiyY5J4Ah2UR9WoLXPSRpYgMS";
const OLD_THREE = BAKED_DEMO_WALLETS.filter((a) => a !== THIN);

afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
});

describe("landing sample chips follow the served demo list (RS3 handoff item 8)", () => {
  it("with DEMO_WALLETS unset, the whole baked pool is served", () => {
    expect(servedDemoWallets({})).toEqual([...BAKED_DEMO_WALLETS]);
    expect(servedDemoWallets({}).length).toBeGreaterThanOrEqual(6);
  });

  it("with DEMO_WALLETS set to the old three, the thin wallet is not served", () => {
    const served = servedDemoWallets({ DEMO_WALLETS: OLD_THREE.join(",") });
    expect(served).toEqual(OLD_THREE);
    expect(served).not.toContain(THIN);
  });

  it("never serves an address in the list that has no committed fixture", () => {
    const stray = "9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM";
    expect(servedDemoWallets({ DEMO_WALLETS: `${OLD_THREE[0]},${stray}` })).toEqual([OLD_THREE[0]]);
  });

  it("renders the featured chips unset, and only served ones when the env names the old three", () => {
    const all = render(<Landing />);
    const hrefs = Array.from(all.container.querySelectorAll("[data-slot=demo-chip]")).map((a) => a.getAttribute("href"));
    // Two named chips beside "Surprise me"; the pool count carries the rest.
    expect(hrefs).toEqual(chipsFor(servedDemoWallets({})).map((a) => `/w/${a}`));
    expect(screen.getByRole("button", { name: "Surprise me" })).toBeTruthy();
    all.unmount();

    vi.stubEnv("DEMO_WALLETS", OLD_THREE.join(","));
    const old = render(<Landing />);
    const oldHrefs = Array.from(old.container.querySelectorAll("[data-slot=demo-chip]")).map((a) => a.getAttribute("href"));
    for (const href of oldHrefs) expect(OLD_THREE.map((a) => `/w/${a}`)).toContain(href);
    expect(screen.getByText(new RegExp(`one of ${OLD_THREE.length} real wallets`, "i"))).toBeTruthy();
  });

  it("renders no demo entry at all when nothing is served", () => {
    vi.stubEnv("DEMO_WALLETS", ",");
    const { container } = render(<Landing />);
    expect(container.querySelector("[data-slot=demo-pool]")).toBeNull();
    expect(screen.queryByRole("button", { name: "Surprise me" })).toBeNull();
  });
});
