// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import path from "node:path";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { VersusView } from "@/components/versus/VersusView";
import { reportSchema, type Report } from "@/lib/report/types";
import { compareReports, versusPath } from "@/lib/versus/compare";
import { duelShareText } from "@/lib/versus/share-text";

const MIHAO = "5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ";
const FKEY = "FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND";
const SNIPER = "28K7hJPL1KQx1ioTa2tUwA5Kzie9C5dCkFTDTuMYRV8K";
const QUIET = "HfzGPZXFHfu1qfp73yAhiyY5J4Ah2UR9WoLXPSRpYgMS";
const ORIGIN = "https://wrapped.example";

function load(address: string): Report {
  const raw: unknown = JSON.parse(readFileSync(path.join(process.cwd(), "fixtures/report", `${address}.json`), "utf8"));
  return reportSchema.parse(raw);
}

function renderDuel(a: string, b: string): { readonly text: string; readonly url: string; readonly container: HTMLElement } {
  const result = compareReports(load(a), load(b));
  const url = `${ORIGIN}${versusPath(a, b)}`;
  const { container } = render(<VersusView result={result} shareUrl={url} />);
  return { text: duelShareText(result), url, container };
}

function slotText(container: HTMLElement, selector: string): string {
  return container.querySelector(selector)?.textContent?.trim() ?? "";
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("Send the duel", () => {
  for (const [a, b] of [[MIHAO, FKEY], [SNIPER, QUIET]] as const) {
    it(`share text for ${a.slice(0, 4)} vs ${b.slice(0, 4)} carries the page's score and labels`, () => {
      const { text, container } = renderDuel(a, b);
      const [scoreA, scoreB] = slotText(container, "[data-slot=versus-score]").split(":").map((s) => s.trim());
      const labelA = slotText(container, "[data-slot=versus-labels] [data-side=a]");
      const labelB = slotText(container, "[data-slot=versus-labels] [data-side=b]");
      expect(labelA.length).toBeGreaterThan(0);
      expect(labelB.length).toBeGreaterThan(0);
      expect(text).toBe(`${scoreA} : ${scoreB}. ${labelA} vs ${labelB}. Who had the worse 2026 on Solana?`);
      // Each label is a title the rounds themselves print (upper-cased by .type-tag on screen).
      const roundTitles = Array.from(container.querySelectorAll("[data-slot=versus-award], [data-slot=versus-roast]")).map((n) => n.textContent?.toUpperCase());
      expect(roundTitles).toContain(labelA);
      expect(roundTitles).toContain(labelB);
    });
  }

  it("opens the share sheet with the text and the canonical URL", async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("navigator", { ...navigator, share });
    const { text, url } = renderDuel(MIHAO, FKEY);
    fireEvent.click(screen.getByTestId("send-duel"));
    await waitFor(() => expect(share).toHaveBeenCalledWith({ text, url }));
    expect(url).toBe(`${ORIGIN}/vs/${MIHAO}/${FKEY}`);
  });

  it("copies the link and says so where there is no share sheet", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("navigator", { clipboard: { writeText } });
    const { url } = renderDuel(MIHAO, FKEY);
    fireEvent.click(screen.getByTestId("send-duel"));
    await waitFor(() => expect(screen.getByTestId("send-duel").textContent).toBe("Link copied"));
    expect(writeText).toHaveBeenCalledWith(url);
  });

  it("links Post on X, another opponent, your own year, and each side's deck", () => {
    const { text, url } = renderDuel(MIHAO, FKEY);
    const x = new URL(screen.getByRole("link", { name: "Post on X" }).getAttribute("href") ?? "");
    expect(x.searchParams.get("text")).toBe(text);
    expect(x.searchParams.get("url")).toBe(url);
    expect(screen.getByRole("link", { name: "Try another opponent" }).getAttribute("href")).toBe(`/vs?a=${MIHAO}`);
    expect(screen.getByRole("link", { name: "See your own year" }).getAttribute("href")).toBe("/?focus=address");
    const decks = Array.from(document.querySelectorAll("[data-slot^=versus-deck-]")).map((n) => n.getAttribute("href"));
    expect(decks).toEqual([`/w/${MIHAO}`, `/w/${FKEY}`]);
  });

  it("keeps the bar out of the scroll area, so it never covers the last round or the attribution", () => {
    const { container } = renderDuel(MIHAO, FKEY);
    const bar = container.querySelector("[data-slot=versus-send-bar]");
    const sheet = container.querySelector("[data-slot=versus]");
    expect(bar).not.toBeNull();
    expect(sheet?.contains(bar)).toBe(false);
    expect(sheet?.contains(screen.getByRole("link", { name: /coingecko/i }))).toBe(true);
  });
});
