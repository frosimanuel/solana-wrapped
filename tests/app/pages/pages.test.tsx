// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { SharePayload } from "@/lib/api/share-card";
import { buildCardModel } from "@/lib/card/model";
import { ATTRIBUTION_TEXT } from "@/lib/content/attribution";
import { EXAMPLE_WALLET_HREF } from "@/lib/slides/demo";

vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()),
  useRouter: () => ({ push: vi.fn() }),
}));
vi.mock("next/font/local", () => ({
  default: () => ({ variable: "font-var", className: "font-cls" }),
}));
vi.mock("@/components/wallet/WalletProvider", () => ({
  WalletProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  useWallet: () => ({ wallets: [], address: null, connect: vi.fn(), disconnect: vi.fn(), error: null }),
}));
const loadSharePayload = vi.fn();
vi.mock("@/lib/card/load", () => ({ loadSharePayload: (id: string) => loadSharePayload(id) }));

import RootLayout, { metadata } from "@/app/layout";
import Home from "@/app/page";
import SharePage, { generateMetadata } from "@/app/s/[shareId]/page";
import ShareGone from "@/app/s/[shareId]/not-found";
import NotFound from "@/app/not-found";

afterEach(() => {
  cleanup();
  loadSharePayload.mockReset();
});

const PAYLOAD: SharePayload = {
  address: "9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM",
  year: 2026,
  generatedAt: "2026-12-01T00:00:00Z",
  tradeCount: 37,
  graveyard: { count: 6, symbols: ["WIF", "BONK"] },
  bestMoment: null,
  percentileMethod: null,
  topToken: null,
  createdAt: 1,
};

describe("root layout", () => {
  it("is paper (no dark class), self-hosted fonts, no Google Fonts, and makes no 'first Wrapped' claim", () => {
    const html = renderToStaticMarkup(
      <RootLayout>
        <p>child</p>
      </RootLayout>,
    );
    expect(html).not.toMatch(/<html[^>]*class="[^"]*\bdark\b/);
    expect(html).toContain("font-var");
    expect(html).not.toContain("googleapis");
    expect(`${metadata.title} ${metadata.description}`.toLowerCase()).not.toContain("first");
  });
});

describe("landing page", () => {
  it("has the one-sentence pitch, the paste form, the demo link and the attribution", () => {
    render(<Home />);
    expect(screen.getByRole("heading", { level: 1 })).toBeTruthy();
    expect(screen.getByLabelText(/^solana wallet$/i)).toBeTruthy();
    // Wave 2 (landing-hook): the demo link is the real example under the form, named by its visible eyebrow.
    expect(screen.getAllByRole("link", { name: /^a real wallet/i }).map((a) => a.getAttribute("href"))).toContain(EXAMPLE_WALLET_HREF);
    expect(screen.getByLabelText(ATTRIBUTION_TEXT)).toBeTruthy();
  });
});

describe("share page", () => {
  it("builds metadata from the payload", async () => {
    loadSharePayload.mockResolvedValue(PAYLOAD);
    const meta = await generateMetadata({ params: Promise.resolve({ shareId: "abc" }) });
    const model = buildCardModel(PAYLOAD);
    expect(meta.title).toContain(model.handle);
    expect(String(meta.description)).toContain(model.headline);
    expect(meta.openGraph?.title).toBe(meta.title);
  });

  it("falls back to generic metadata when the card is missing", async () => {
    loadSharePayload.mockResolvedValue(null);
    const meta = await generateMetadata({ params: Promise.resolve({ shareId: "nope" }) });
    expect(meta.title).toBeTruthy();
    expect(meta.robots).toMatchObject({ index: false });
  });

  it("renders the card image, the one block action, the demo link, the own-wallet sentence and the real retention", async () => {
    loadSharePayload.mockResolvedValue(PAYLOAD);
    render(await SharePage({ params: Promise.resolve({ shareId: "abc" }) }));
    expect(screen.getByAltText(buildCardModel(PAYLOAD).alt).getAttribute("src")).toBe("/s/abc/opengraph-image");
    // R2-06: at phone width the page shows the portrait poster, from the route that exists (poster-image, not /poster).
    expect(document.querySelector("picture source")?.getAttribute("srcset")).toBe("/s/abc/poster-image");
    // R4-13: a phone-only copy sits in the top row too; both go home.
    for (const a of screen.getAllByRole("link", { name: /make yours/i })) expect(a.getAttribute("href")).toBe("/");
    expect(screen.getByRole("link", { name: /see a demo/i }).getAttribute("href")).toBe(EXAMPLE_WALLET_HREF);
    expect(screen.getByText("Paste any Solana address to see your own. No wallet connection needed.")).toBeTruthy();
    expect(screen.queryByRole("link", { name: /open the full report/i })).toBeNull();
    expect(screen.getByLabelText(ATTRIBUTION_TEXT)).toBeTruthy();
    expect(screen.getByText(/works for 90 days/)).toBeTruthy();
    expect(screen.getByText(/kept 7 days/)).toBeTruthy();
    expect(screen.queryByText(/nothing was stored/i)).toBeNull();
  });

  it("answers 404 for an unknown or expired share id (notFound), not a 200 page", async () => {
    loadSharePayload.mockResolvedValue(null);
    await expect(SharePage({ params: Promise.resolve({ shareId: "nope" }) })).rejects.toMatchObject({
      digest: "NEXT_HTTP_ERROR_FALLBACK;404",
    });
  });

  it("the share not-found view keeps the gone copy and make yours, and no retention note", () => {
    render(<ShareGone />);
    expect(screen.getByText("That card is gone.")).toBeTruthy();
    expect(screen.getByText(/older than 90 days/)).toBeTruthy();
    expect(screen.getByRole("link", { name: /make yours/i }).getAttribute("href")).toBe("/");
    expect(screen.queryByText(/works for 90 days/)).toBeNull();
    expect(screen.queryByRole("link", { name: /open the full report/i })).toBeNull();
  });
});

describe("app not-found (finding 9)", () => {
  it("is a staged page with one way back to the landing, and shows no data", () => {
    render(<NotFound />);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toMatch(/page/i);
    expect(screen.getByRole("link", { name: /back to your year/i }).getAttribute("href")).toBe("/");
    expect(screen.queryByText(/Powered by CoinGecko/i)).toBeNull();
  });
});
