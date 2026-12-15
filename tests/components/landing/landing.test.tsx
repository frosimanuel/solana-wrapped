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
import { LANDING_HEADLINE, LANDING_KICKER, LANDING_SUBLINE } from "@/components/landing/subline";
import { EXAMPLE_WALLET_HREF } from "@/lib/slides/demo";

afterEach(cleanup);

describe("Landing", () => {
  it("has one headline and exactly one primary (submit) action", () => {
    const { container } = render(<Landing />);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(container.querySelectorAll("button[type=submit]")).toHaveLength(1);
    expect(screen.getByRole("button", { name: /show me mine/i })).toBeTruthy();
  });

  it("links the CoinGecko attribution with the logo, from the shared constants", () => {
    render(<Landing />);
    const link = screen.getByLabelText(ATTRIBUTION_TEXT);
    expect(link.getAttribute("href")).toBe(ATTRIBUTION_URL);
    const logo = screen.getByAltText(ATTRIBUTION_LOGO_ALT);
    expect(logo.getAttribute("src")).toBe(COINGECKO_MARK_LIGHT_SRC);
    expect(link.contains(logo)).toBe(true);
  });

  it("opens the real example's deck from one block directly under the form, then offers head to head and Surprise me", () => {
    const { container } = render(<Landing />);
    const example = container.querySelector("[data-testid=landing-example]");
    expect(example?.getAttribute("href")).toBe(EXAMPLE_WALLET_HREF);
    expect(example?.textContent).toMatch(/^A real wallet/i);
    const form = container.querySelector("[data-slot=landing-form]");
    const secondary = container.querySelector("[data-slot=landing-secondary]");
    const after = Node.DOCUMENT_POSITION_FOLLOWING;
    expect(form?.nextElementSibling).toBe(example);
    expect((example as Node).compareDocumentPosition(secondary as Node) & after).toBeTruthy();
    const links = Array.from((secondary as HTMLElement).querySelectorAll("a"));
    expect(links).toHaveLength(2);
    expect(links[0]?.getAttribute("href")).toBe("/vs");
    expect(links[0]?.getAttribute("aria-label")).toBe("Head to head: you vs a friend");
    expect(links[1]?.getAttribute("data-slot")).toBe("demo-surprise");
    // The featured persona chips are gone from the first screen: the example is the one real wallet shown.
    expect(container.querySelector("[data-slot=demo-chip]")).toBeNull();
  });

  // Wave 4 (landing-rebrand): the first screen says what Solwrap is, in the owner's lines (VISION 2026-12-15 20:58 UTC).
  // The positioning line stays as a kicker.
  it("says what it is: kicker, headline, subline; the receipts sentence is off the first screen", () => {
    const { container } = render(<Landing />);
    const kicker = container.querySelector("[data-slot=landing-kicker]");
    const h1 = screen.getByRole("heading", { level: 1 });
    expect(kicker?.textContent).toBe(LANDING_KICKER);
    expect(LANDING_KICKER).toBe("Not another 2026 Wrapped.");
    expect(h1.textContent).toBe(LANDING_HEADLINE);
    expect(LANDING_HEADLINE).toBe("Your Solana trades, priced. All of it yours.");
    expect(container.querySelector("[data-slot=landing-subline]")?.textContent).toBe(LANDING_SUBLINE);
    expect(LANDING_SUBLINE).toBe(
      "Helius shows what you did. CoinGecko shows what it was worth, before and after. We join them, and you take the data anywhere.",
    );
    expect((kicker as Node).compareDocumentPosition(h1) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(container.querySelector("[data-slot=landing-receipts]")).toBeNull();
    expect(container.textContent).not.toContain("Your year, with receipts");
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
