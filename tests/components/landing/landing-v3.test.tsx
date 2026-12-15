// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("next/font/local", () => ({ default: () => ({ variable: "font-var", className: "font-cls" }) }));
vi.mock("@/components/wallet/WalletProvider", () => ({
  useWallet: () => ({ wallets: [], address: null, connect: vi.fn(), disconnect: vi.fn(), error: null }),
}));

import NotFound from "@/app/not-found";
import { BAKED_DEMO_WALLETS } from "@/lib/report/constants";
import { DEMO_POOL } from "@/lib/report/demo-pool";
import { Landing } from "@/components/landing/Landing";
import { LoadingState, StateScreen } from "@/components/slides/states";
import { FIELDS } from "@/lib/design/fields";
import { parseWalletAddress } from "@/lib/solana/address";

vi.mock("@/lib/art/manifest", async (importOriginal) =>
  (await import("../../helpers/art-all-generated")).allArtGenerated(await importOriginal<typeof import("@/lib/art/manifest")>()),
);

afterEach(cleanup);

describe("Landing on the night field (direction section 8, Landing)", () => {
  it("is the night field", () => {
    const { container } = render(<Landing />);
    expect(container.querySelector("[data-testid=stage-root]")?.getAttribute("data-field")).toBe("night");
  });

  it("sets the headline in Anton as a marquee strip, cropped by its own frame", () => {
    const { container } = render(<Landing />);
    const h1 = container.querySelector("h1");
    expect(h1?.className).toContain("overflow-hidden");
    expect(h1?.querySelector("[data-slot=landing-marquee-text]")?.className).toContain("type-display-word");
  });

  it("limits the one-shot artwork accents to readers who allow motion", () => {
    const css = readFileSync("components/landing/landing.css", "utf8");
    expect(css).toMatch(/prefers-reduced-motion: no-preference[\s\S]*landing-poster-in[\s\S]*landing-underline-in/);
    expect(css).not.toMatch(/overshoot|bounce|blur\(/);
  });

  it("draws the comet behind, the ring stack and a scribble under year as raster art, all decorative", () => {
    const { container } = render(<Landing />);
    const comet = container.querySelector("[data-slot=landing-comet]");
    const rings = container.querySelector("[data-slot=landing-rings]");
    // D-054: the kit shapes are raster <img>, not SVG markup.
    expect(comet?.querySelector('img[src^="/art/kit/"]')).not.toBeNull();
    expect(comet?.querySelector("svg")).toBeNull();
    expect(comet?.getAttribute("aria-hidden")).toBe("true");
    const ringImg = rings?.querySelector('img[src^="/art/kit/"]');
    expect(ringImg).not.toBeNull();
    expect(Number(ringImg?.getAttribute("data-count"))).toBeGreaterThanOrEqual(3);
    expect(rings?.querySelector("svg")).toBeNull();
    const scribble = container.querySelector('h1 img.kit-scribble[src^="/art/kit/"]');
    expect(scribble).not.toBeNull();
    expect(scribble?.getAttribute("aria-hidden")).toBe("true");
    expect(container.querySelector("h1")?.textContent).toBe("Your Solana trades, priced. All of it yours.");
  });

  it("keeps both Solana paths: the paste form and the wallet connect area (no wallet in this test browser)", () => {
    render(<Landing />);
    expect(screen.getByLabelText(/^solana wallet$/i)).toBeTruthy();
    expect(screen.getByRole("button", { name: "Connect wallet" })).toBeTruthy();
    expect(screen.queryByText(/no wallet found/i)).toBeNull();
  });

  it("links the real example and Surprise me, and no address outside the four-wallet pool", () => {
    const { container } = render(<Landing />);
    const example = container.querySelector("[data-testid=landing-example]");
    expect(DEMO_POOL.map((e) => `/w/${e.address}`)).toContain(example?.getAttribute("href"));
    expect(container.querySelector("[data-slot=demo-surprise]")).not.toBeNull();
    const allWalletLinks = Array.from(container.querySelectorAll("a[href^='/w/']")).map((a) => a.getAttribute("href"));
    // The ask tile below the fold links `/w/<pool wallet>/ask` and the discovery row `/w/<pool wallet>/export`; the
    // address must still be a pool wallet.
    for (const href of allWalletLinks) expect(BAKED_DEMO_WALLETS.map((a) => `/w/${a}`)).toContain(href?.replace(/\/(ask|export)$/, ""));
    expect(BAKED_DEMO_WALLETS).toHaveLength(8);
    for (const address of BAKED_DEMO_WALLETS) expect(parseWalletAddress(address).ok).toBe(true);
  });

  it("dissolves the comet and ring art into the base: a mask fade on each, kept inside the column, so no hard vertical edge shows at 1280", () => {
    const css = readFileSync("components/landing/landing.css", "utf8");
    expect(css).toMatch(/\[data-slot="landing-rings"\][\s\S]*mask-image: radial-gradient/);
    const { container } = render(<Landing />);
    expect(container.querySelector("[data-slot=landing-rings]")?.className).not.toMatch(/-right-/);
    expect(container.querySelector("[data-slot=landing-comet]")?.className).not.toMatch(/-left-10/);
  });

  it("keeps the background kit art still while the first-paint accent runs", () => {
    const { container } = render(<Landing />);
    expect(container.querySelector("[data-slot=landing-scroll] .kit-anim")).toBeNull();
  });

  it("re-points the old controls at the field's variables, with no literal colors", () => {
    const css = readFileSync("components/landing/night-controls.css", "utf8");
    expect(css).toContain("--primary-foreground: var(--field)");
    expect(css).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    const { container } = render(<Landing />);
    expect(container.querySelector("[data-night-controls]")).not.toBeNull();
    expect(FIELDS.night.dark).toBe(true);
  });
});

describe("Loading on the night field", () => {
  it("shows the loading line immediately on the night field", () => {
    const { container } = render(
      <StateScreen address="x">
        <LoadingState counts={{}} activeLine={0} />
      </StateScreen>,
    );
    expect(container.querySelector("[data-testid=stage-root]")?.getAttribute("data-field")).toBe("night");
    expect(container.querySelector("[data-slot=loading-line]")?.closest("[data-m]")).toBeNull();
  });

  it("steps the ring stack with the real stage, and never runs a timer of its own", () => {
    const turns: string[] = [];
    for (const line of [0, 1, 2]) {
      const { container, unmount } = render(<LoadingState counts={{}} activeLine={line} />);
      turns.push((container.querySelector("[data-slot=loading-rings]") as HTMLElement).style.transform);
      unmount();
    }
    expect(new Set(turns).size).toBe(3);
    const source = readFileSync("components/slides/states.tsx", "utf8");
    const loading = source.slice(source.indexOf("export function LoadingState"), source.indexOf("export interface ErrorStateProps"));
    expect(loading).not.toMatch(/setInterval|setTimeout|requestAnimationFrame/);
  });

  it("holds at the first notch before any progress is reported", () => {
    const { container } = render(<LoadingState counts={{}} />);
    expect((container.querySelector("[data-slot=loading-rings]") as HTMLElement).style.transform).toBe("rotate(0deg)");
  });
});

describe("not-found on the night field", () => {
  it("is night, with the display-word title and one way home", () => {
    const { container } = render(<NotFound />);
    expect(container.querySelector("[data-testid=stage-root]")?.getAttribute("data-field")).toBe("night");
    expect(screen.getByRole("heading", { level: 1 }).className).toContain("type-display-word");
    expect(screen.getAllByRole("link")).toHaveLength(1);
  });
});
