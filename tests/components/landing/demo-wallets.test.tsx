// @vitest-environment jsdom
import { copyFileSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), prefetch: vi.fn() }) }));
vi.mock("@/components/wallet/WalletProvider", () => ({
  useWallet: () => ({ wallets: [], address: null, connect: vi.fn(), disconnect: vi.fn(), error: null }),
}));

import { servedDemoPool, servedDemoWallets } from "@/components/landing/demo-wallets";
import { Landing } from "@/components/landing/Landing";
import { BAKED_DEMO_WALLETS } from "@/lib/report/constants";
import { DEMO_POOL } from "@/lib/report/demo-pool";
import { EXAMPLE_WALLET_ADDRESS } from "@/lib/slides/demo";

const THIN = "HfzGPZXFHfu1qfp73yAhiyY5J4Ah2UR9WoLXPSRpYgMS";
const OLD_THREE = BAKED_DEMO_WALLETS.filter((a) => a !== THIN);
const EXTRA = "9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM";
const tmpDirs: string[] = [];

function makeDir(): string {
  const dir = mkdtempSync(path.join(tmpdir(), "demo-pool-"));
  tmpDirs.push(dir);
  return dir;
}

afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
  vi.doUnmock("@/lib/report/demo-pool");
  vi.resetModules();
  for (const dir of tmpDirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

function hrefsOf(container: HTMLElement, selector: string): (string | null)[] {
  return Array.from(container.querySelectorAll(selector)).map((a) => a.getAttribute("href"));
}

describe("landing demo pool follows the served demo list (RS3 handoff item 8, D-085)", () => {
  it("with DEMO_WALLETS unset, all four baked wallets are served", () => {
    expect(servedDemoWallets({})).toEqual([...BAKED_DEMO_WALLETS]);
    expect(servedDemoWallets({})).toHaveLength(8);
  });

  it("with DEMO_WALLETS set to the old three, all four are still served", () => {
    const served = servedDemoWallets({ DEMO_WALLETS: OLD_THREE.join(",") });
    expect(served).toEqual([...BAKED_DEMO_WALLETS]);
    expect(served).toContain(THIN);
  });

  it("never serves an address in the list that has no committed fixture", () => {
    expect(servedDemoWallets({ DEMO_WALLETS: EXTRA })).toEqual([...BAKED_DEMO_WALLETS]);
  });

  it("renders the example and Surprise me only, and every /w/ link is a pool address, even with the stale env", () => {
    vi.stubEnv("DEMO_WALLETS", OLD_THREE.join(","));
    const { container } = render(<Landing />);
    expect(hrefsOf(container, "[data-slot=demo-chip]")).toEqual([]);
    expect(hrefsOf(container, "[data-testid=landing-example]")).toEqual([`/w/${EXAMPLE_WALLET_ADDRESS}`]);
    const poolHrefs = new Set(BAKED_DEMO_WALLETS.map((a) => `/w/${a}`));
    const wallet = hrefsOf(container, "a[href^='/w/']");
    expect(wallet.length).toBeGreaterThan(0);
    // The one sub-page link (wave 3, "Ask any AI", below the fold) still names a pool wallet: the address is what D-085 pins.
    for (const href of wallet) expect(poolHrefs.has((href as string).replace(/\/(ask|export)$/, ""))).toBe(true);
  });

  it("puts the example wallet first among the /w/ links in DOM order (prod honesty check 2)", () => {
    const { container } = render(<Landing />);
    const first = container.querySelector("a[href^='/w/']");
    expect(first?.getAttribute("href")).toBe(`/w/${EXAMPLE_WALLET_ADDRESS}`);
    expect(first?.getAttribute("data-testid")).toBe("landing-example");
  });

  it("renders no chip block at all when no fixture is served", () => {
    vi.stubEnv("DEMO_REPORT_DIR", makeDir());
    const { container } = render(<Landing />);
    expect(container.querySelector("[data-slot=demo-chips]")).toBeNull();
    expect(screen.queryByRole("link", { name: /head to head/i })).toBeNull();
    // No served pool wallet, so no example link either (D-085): the landing links no /w/ address at all.
    expect(container.querySelector("a[href^='/w/']")).toBeNull();
  });
});

describe("servedDemoPool", () => {
  it("takes the title from the report and keeps the pool's line while the persona agrees", () => {
    const pool = servedDemoPool({});
    expect(pool.map((p) => p.address)).toEqual([...BAKED_DEMO_WALLETS]);
    for (const pick of pool) {
      const entry = DEMO_POOL.find((e) => e.address === pick.address);
      expect(pick.title === null ? 0 : pick.title.length).toBeGreaterThan(0);
      expect(pick.line).toBe(entry?.line);
    }
  });

  it("follows the pool's featured flags", () => {
    const featured = servedDemoPool({}).filter((p) => p.featured).map((p) => p.address);
    expect(featured).toEqual(DEMO_POOL.filter((e) => e.featured).map((e) => e.address));
    expect(featured).toHaveLength(2);
  });

  it("gives an env-added wallet with a fixture a title, no line and no chip", () => {
    const dir = makeDir();
    const source = BAKED_DEMO_WALLETS[0] as string;
    copyFileSync(path.resolve("fixtures/report", `${source}.json`), path.join(dir, `${EXTRA}.json`));
    const pool = servedDemoPool({ DEMO_REPORT_DIR: dir, DEMO_WALLETS: EXTRA });
    expect(pool.map((p) => p.address)).toEqual([EXTRA]);
    expect(pool[0]?.line).toBeNull();
    expect(pool[0]?.featured).toBe(false);
    expect(pool[0]?.title).not.toBeNull();
  });

  it("drops the line when the report's persona no longer matches the pool entry", async () => {
    const real = await import("@/lib/report/demo-pool");
    vi.resetModules();
    vi.doMock("@/lib/report/demo-pool", () => ({
      ...real,
      DEMO_POOL: real.DEMO_POOL.map((e, i) => (i === 0 ? { ...e, persona: "quiet-one" } : e)),
    }));
    const mod = await import("@/components/landing/demo-wallets");
    const pool = mod.servedDemoPool({});
    expect(pool[0]?.line).toBeNull();
    expect(pool[0]?.title).not.toBeNull();
    expect(pool[1]?.line).toBe(real.DEMO_POOL[1]?.line);
  });
});
