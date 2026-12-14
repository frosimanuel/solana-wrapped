// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("@/components/wallet/WalletProvider", () => ({
  useWallet: () => ({ wallets: [], address: null, connect: vi.fn(), disconnect: vi.fn(), error: null }),
}));

import { COINGECKO_MARK_LIGHT_SRC } from "@/components/CoinGeckoMark";
import { Landing } from "@/components/landing/Landing";
import {
  ATTRIBUTION_LOGO_ALT,
  ATTRIBUTION_TEXT,
  ATTRIBUTION_URL,
} from "@/lib/content/attribution";
import { EXAMPLE_WALLET_HREF } from "@/lib/slides/demo";

afterEach(cleanup);

describe("Landing", () => {
  it("has one headline and exactly one primary (submit) action", () => {
    const { container } = render(<Landing />);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(container.querySelectorAll("button[type=submit]")).toHaveLength(1);
    expect(screen.getByRole("button", { name: /show my year/i })).toBeTruthy();
  });

  it("links the CoinGecko attribution with the logo, from the shared constants", () => {
    render(<Landing />);
    const link = screen.getByLabelText(ATTRIBUTION_TEXT);
    expect(link.getAttribute("href")).toBe(ATTRIBUTION_URL);
    const logo = screen.getByAltText(ATTRIBUTION_LOGO_ALT);
    expect(logo.getAttribute("src")).toBe(COINGECKO_MARK_LIGHT_SRC);
    expect(link.contains(logo)).toBe(true);
  });

  it("offers the example wallet among the two featured demo chips", () => {
    render(<Landing />);
    const hrefs = screen.getAllByRole("link", { name: /example wallet/i }).map((a) => a.getAttribute("href"));
    expect(hrefs).toContain(EXAMPLE_WALLET_HREF);
    expect(hrefs).toHaveLength(2);
  });

  // W1.7: the whole sentence runs past two lines beside the poster at 375 px, so the subline keeps the lead and the rest
  // opens the sample block under the form. Together they are the brief's exact sentence.
  it("leads with the positioning line and keeps the rest of the sentence in the sample block", () => {
    const { container } = render(<Landing />);
    expect(container.querySelector("[data-slot=landing-subline]")?.textContent).toBe("Not another 2026 Wrapped.");
    const receipts = container.querySelector("[data-slot=landing-receipts]");
    expect(receipts?.textContent).toBe("Your year, with receipts — every number sourced, and yours to keep as a file.");
    expect(`${container.querySelector("[data-slot=landing-subline]")?.textContent} ${receipts?.textContent}`).toBe(
      "Not another 2026 Wrapped. Your year, with receipts — every number sourced, and yours to keep as a file.",
    );
    // The receipts line sits above the example wallet's line, inside the same block.
    const block = container.querySelector("[data-slot=landing-sample-block]");
    expect(block?.firstElementChild).toBe(receipts);
    expect(block?.querySelector("[data-slot=landing-sample]")).not.toBeNull();
  });

  it("never says Spotify or first Wrapped", () => {
    const { container } = render(<Landing />);
    const text = (container.textContent ?? "").toLowerCase();
    expect(text).not.toContain("spotify");
    expect(text).not.toContain("first wrapped");
  });

  it("places no rounded-* or shadow class anywhere, form included", () => {
    const { container } = render(<Landing />);
    const placed = Array.from(container.querySelectorAll("*"));
    const offenders = placed.filter((el) => /(^|\s)(rounded(?!-none)|shadow(?!-none))(-|\s|$)/.test(el.getAttribute("class") ?? ""));
    expect(offenders.map((el) => el.outerHTML.slice(0, 80))).toEqual([]);
  });

  it("builds the form on the re-skinned parts, with no FORM_FIT child-selector workaround", async () => {
    const { container } = render(<Landing />);
    expect(container.querySelector("input[data-slot=input]")).not.toBeNull();
    expect(container.querySelector("button[type=submit][data-slot=button]")).not.toBeNull();
    const { readFileSync } = await import("node:fs");
    const source = readFileSync("components/landing/Landing.tsx", "utf8");
    expect(source).not.toContain("FORM_FIT");
    expect(source).not.toMatch(/\[&_/);
  });

  it("uses no literal colors in landing sources", async () => {
    const { readFileSync } = await import("node:fs");
    for (const file of ["Landing.tsx", "Attribution.tsx"]) {
      const source = readFileSync(`components/landing/${file}`, "utf8");
      expect(source).not.toMatch(/#[0-9a-fA-F]{3,8}\b|\brgb\(|\bhsl\(/);
    }
  });
});
