// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/font/local", () => ({ default: () => ({ variable: "font-var", className: "font-cls" }) }));
vi.mock("next/navigation", () => ({
  notFound: (): never => {
    throw new Error("NEXT_NOT_FOUND");
  },
}));

import ExportPage, { metadata } from "@/app/w/[address]/export/page";
import ReceiptPage from "@/app/w/[address]/receipt/page";
import BooksPage from "@/app/w/[address]/books/page";
import { resetCacheForTesting, setCacheForTesting } from "@/lib/cache";
import { createMemoryCache } from "@/lib/cache/memory";

const MIHAO = "5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ";
const NO_REPORT = "9xQeWvG816bUx9EPjHmaT23yvVM2ZWbrrpZb9PusVFin";

let fetchSpy: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  setCacheForTesting(createMemoryCache(), "memory");
  fetchSpy = vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("no provider calls on the export page"));
});
afterEach(() => {
  cleanup();
  resetCacheForTesting();
  fetchSpy.mockRestore();
});

async function renderExport(address: string): Promise<HTMLElement> {
  return render(await ExportPage({ params: Promise.resolve({ address }) })).container;
}

describe("export page", () => {
  it("stays out of search indexes", () => {
    expect(metadata.robots).toEqual({ index: false, follow: false });
  });

  it("lists every export with what it holds and one action each, and the zip first", async () => {
    const c = await renderExport(MIHAO);
    expect(c.querySelector("h1")?.textContent).toBe("Your data. Take it anywhere.");
    expect(c.textContent).toContain("Helius shows what you did. CoinGecko shows what it was worth, before and after.");
    expect(c.querySelector("[data-slot=export-zip]")?.getAttribute("href")).toBe(`/w/${MIHAO}/export/everything.zip`);
    const items = Array.from(c.querySelectorAll(".export-item"));
    expect(items.map((li) => li.getAttribute("data-slot"))).toEqual([
      "export-receiptMd",
      "export-receiptJson",
      "export-ledgerJson",
      "export-ledgerCsv",
      "export-prompt",
      "export-mcp",
      "export-schema",
      "export-llms",
    ]);
    for (const li of items) expect(li.querySelector("p")?.textContent?.length ?? 0).toBeGreaterThan(20);
    const href = (slot: string): string | null | undefined => c.querySelector(`[data-slot=${slot}] a[download]`)?.getAttribute("href");
    expect(href("export-receiptMd")).toBe(`/api/receipt/${MIHAO}?format=md`);
    expect(href("export-receiptJson")).toBe(`/api/receipt/${MIHAO}?format=json`);
    expect(href("export-ledgerJson")).toBe(`/w/${MIHAO}/books/ledger.json`);
    expect(href("export-ledgerCsv")).toBe(`/w/${MIHAO}/books/ledger.csv`);
    expect(href("export-schema")).toBe("/schema/receipt.v1.json");
    expect(href("export-llms")).toBe("/llms.txt");
    expect(c.querySelector("[data-slot=export-prompt] button")?.textContent).toBe("Copy the prompt");
    expect(c.querySelector("[data-slot=export-mcp-command]")?.textContent).toMatch(/^claude mcp add --transport http solwrap https?:\/\/[^ ]+\/api\/mcp$/);
    // A baked wallet: the books say what they do not hold.
    expect(c.querySelector("[data-slot=export-ledgerJson]")?.textContent).toContain("never guessed");
    expect(c.querySelector("[data-slot=export-ledgerCsv]")?.textContent).toContain("the bought, sold, held and profit columns are empty");
    expect(c.querySelector('a[href*="coingecko.com"]')).not.toBeNull();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("a wallet with no finished report gets a short state, no downloads", async () => {
    const c = await renderExport(NO_REPORT);
    expect(c.querySelector("h1")?.textContent).toBe("Nothing to export yet");
    expect(c.querySelector("a[download]")).toBeNull();
  });

  it("rejects an address that is not a wallet", async () => {
    await expect(ExportPage({ params: Promise.resolve({ address: "not-a-wallet" }) })).rejects.toThrow("NEXT_NOT_FOUND");
  });

  it("is linked from the receipt header and from the books", async () => {
    const receipt = render(await ReceiptPage({ params: Promise.resolve({ address: MIHAO }), searchParams: Promise.resolve({}) })).container;
    expect(receipt.querySelector("header [data-slot=receipt-export-link]")?.getAttribute("href")).toBe(`/w/${MIHAO}/export`);
    cleanup();
    const books = render(await BooksPage({ params: Promise.resolve({ address: MIHAO }) })).container;
    expect(books.querySelector("[data-slot=books-export]")?.getAttribute("href")).toBe(`/w/${MIHAO}/export`);
    expect(books.querySelector("[data-slot=books-csv]")?.getAttribute("href")).toBe(`/w/${MIHAO}/books/ledger.csv`);
  });
});
