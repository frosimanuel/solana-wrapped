// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("next/font/local", () => ({ default: () => ({ variable: "font-test", className: "font-test" }) }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("@/components/wallet/WalletProvider", () => ({
  useWallet: () => ({ wallets: [], address: null, connect: vi.fn(), disconnect: vi.fn(), error: null }),
}));
import { metadata } from "@/app/layout";
import { Landing } from "@/components/landing/Landing";
import { BRAND_NAME } from "@/lib/content/brand";
import { LANDING_OG_ALT } from "@/lib/landing-og/render";

afterEach(cleanup);

// Wave 4 brand fix: the product shows as "Solwrap" in the chrome. The repo, code identifiers and data contracts
// (receipt markdown and JSON schema titles, cNFT metadata, the MCP server name) keep "Solana Wrapped".
describe("brand", () => {
  it("is Solwrap", () => {
    expect(BRAND_NAME).toBe("Solwrap");
  });

  it("names the page title and the link-preview site name", () => {
    expect(metadata.title).toBe(BRAND_NAME);
    expect(metadata.openGraph).toMatchObject({ siteName: BRAND_NAME });
    expect(LANDING_OG_ALT.startsWith(`${BRAND_NAME}: `)).toBe(true);
  });

  it("names the landing's top bar, next to the edition tag", () => {
    render(<Landing />);
    const nav = screen.getByRole("navigation", { name: BRAND_NAME });
    expect(nav.textContent).toContain(BRAND_NAME);
    expect(nav.textContent).toContain("The 2026 edition");
    expect(nav.textContent).not.toContain("Solana Wrapped");
  });
});
