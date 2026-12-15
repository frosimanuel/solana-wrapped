// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { SharePayload } from "@/lib/api/share-card";
import { ATTRIBUTION_TEXT } from "@/lib/content/attribution";

vi.mock("next/font/local", () => ({ default: () => ({ variable: "font-var", className: "font-cls" }) }));
const loadSharePayload = vi.fn();
vi.mock("@/lib/card/load", () => ({ loadSharePayload: (id: string) => loadSharePayload(id) }));

import SharePage, { generateMetadata } from "@/app/s/[shareId]/page";
import { xPostText } from "@/lib/card/copy";
import { buildCardModel, shareDescription } from "@/lib/card/model";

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
  archetype: { id: "quiet-one", title: "The Quiet One" },
} as SharePayload;

describe("share page on the lime field (B7, direction section 8)", () => {
  it("sits on the lime field with the archetype as its h1, Make yours as the action and the attribution", async () => {
    loadSharePayload.mockResolvedValue(PAYLOAD);
    const { container } = render(await SharePage({ params: Promise.resolve({ shareId: "abc" }) }));
    expect(container.querySelector('[data-field="lime"]')).not.toBeNull();
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("The Quiet One");
    const makeYours = screen.getAllByRole("link", { name: /make yours/i });
    // R4-13: one in the top row for phones (above the poster) and one under the poster.
    expect(makeYours).toHaveLength(2);
    expect(makeYours.every((a) => a.getAttribute("href") === "/")).toBe(true);
    expect(container.querySelector("[data-slot=share-top-cta]")?.className).toMatch(/md:hidden/);
    expect(screen.getByLabelText(ATTRIBUTION_TEXT)).toBeTruthy();
  });
  // Layout lane (2026-12-09): the field is dark but the page had no `dark` scope, so CoinGeckoMark drew the light-ground
  // wordmark (dark letters) on the dark footer, and "See a demo" read the light-page foreground: both near invisible.
  // The attribution is a hard rule (D-015). The page now carries the dark scope and the night controls the Stage uses.
  it("puts the dark scope and the night controls on the field, so the attribution logo and See a demo read on dark", async () => {
    loadSharePayload.mockResolvedValue(PAYLOAD);
    const { container } = render(await SharePage({ params: Promise.resolve({ shareId: "abc" }) }));
    const field = container.querySelector<HTMLElement>('[data-field="lime"]');
    expect(field!.classList.contains("dark")).toBe(true);
    expect(field!.querySelector("[data-night-controls]")).not.toBeNull();
  });

  it("falls back to the wallet title for a payload stored before archetypes", async () => {
    const { archetype: _drop, ...legacy } = PAYLOAD as SharePayload & { archetype?: unknown };
    void _drop;
    loadSharePayload.mockResolvedValue(legacy);
    render(await SharePage({ params: Promise.resolve({ shareId: "abc" }) }));
    expect(screen.getByRole("heading", { level: 1 }).textContent).toMatch(/Solana year, wrapped/);
  });
  it("a cut report's share page names its stretch, never a year (fourth lead)", async () => {
    loadSharePayload.mockResolvedValue({ ...PAYLOAD, truncatedAt: "2026-11-13" });
    const { container } = render(await SharePage({ params: Promise.resolve({ shareId: "abc" }) }));
    expect(container.textContent).toContain("Jan 1 to Nov 13 of one Solana wallet's trading");
    expect(container.textContent).not.toContain("A year of one Solana wallet");
  });
  it("an uncut report's share page keeps 'A year of'", async () => {
    loadSharePayload.mockResolvedValue(PAYLOAD);
    const { container } = render(await SharePage({ params: Promise.resolve({ shareId: "abc" }) }));
    expect(container.textContent).toContain("A year of one Solana wallet's trading");
  });

  // W1.4: the receipt block is on the deck's card screen; the share page carries one line and a link to it.
  it("points to the receipt with one line and a link to the card screen of the same wallet", async () => {
    loadSharePayload.mockResolvedValue(PAYLOAD);
    const { container } = render(await SharePage({ params: Promise.resolve({ shareId: "abc" }) }));
    const line = container.querySelector("[data-slot=share-receipt]");
    expect(line?.textContent).toContain("comes as a file");
    const link = screen.getByRole("link", { name: "Get the receipt" });
    expect(link.getAttribute("href")).toBe(`/w/${PAYLOAD.address}?at=card`);
    expect(line?.contains(link)).toBe(true);
  });
});

describe("wave 2: the /s unfurl text", () => {
  it("og:description and twitter:description are the Post on X sentence; the page description is unchanged", async () => {
    loadSharePayload.mockResolvedValue(PAYLOAD);
    const meta = await generateMetadata({ params: Promise.resolve({ shareId: "abc" }) });
    const model = buildCardModel(PAYLOAD);
    expect(meta.description).toBe(shareDescription(model));
    expect(meta.openGraph?.description).toBe(xPostText(model));
    expect(meta.twitter?.description).toBe(xPostText(model));
  });

  it("an unknown id keeps the plain title and no unfurl text", async () => {
    loadSharePayload.mockResolvedValue(null);
    const meta = await generateMetadata({ params: Promise.resolve({ shareId: "nope" }) });
    expect(meta.openGraph).toBeUndefined();
  });
});
