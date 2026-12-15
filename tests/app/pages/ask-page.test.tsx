// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/font/local", () => ({ default: () => ({ variable: "font-var", className: "font-cls" }) }));
vi.mock("next/navigation", () => ({
  notFound: (): never => {
    throw new Error("NEXT_NOT_FOUND");
  },
}));

import AskPage, { metadata } from "@/app/w/[address]/ask/page";
import ReceiptPage from "@/app/w/[address]/receipt/page";
import { figuresFor } from "@/lib/ask/figures";
import { loadAskTranscripts } from "@/lib/ask/transcripts";
import { resetCacheForTesting, setCacheForTesting } from "@/lib/cache";
import { createMemoryCache } from "@/lib/cache/memory";

const MIHAO = "5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ";
const ZCAT = "6rq8QHA89oeaPix1jUP7raHJ9HwNejUVCzwdwmpqcMhe";
/** Baked, so it has a receipt, but nobody captured a session about it. */
const NO_TRANSCRIPT = "28K7hJPL1KQx1ioTa2tUwA5Kzie9C5dCkFTDTuMYRV8K";
/** Valid, never baked, not cached: no report at all. */
const NO_REPORT = "9xQeWvG816bUx9EPjHmaT23yvVM2ZWbrrpZb9PusVFin";

async function renderAsk(address: string): Promise<HTMLElement> {
  const element = await AskPage({ params: Promise.resolve({ address }) });
  return render(element).container;
}

async function receiptIds(address: string): Promise<ReadonlySet<string>> {
  const element = await ReceiptPage({ params: Promise.resolve({ address }), searchParams: Promise.resolve({}) });
  const { container, unmount } = render(element);
  const ids = new Set(Array.from(container.querySelectorAll("[id]")).map((el) => el.id));
  unmount();
  return ids;
}

let fetchSpy: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  setCacheForTesting(createMemoryCache(), "memory");
  fetchSpy = vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("no provider calls on the ask page"));
});

afterEach(() => {
  cleanup();
  resetCacheForTesting();
  fetchSpy.mockRestore();
});

describe("ask page", () => {
  it("stays out of search indexes", () => {
    expect(metadata.robots).toEqual({ index: false, follow: false });
  });

  it("rejects an address that is not a wallet", async () => {
    await expect(AskPage({ params: Promise.resolve({ address: "not-a-wallet" }) })).rejects.toThrow("NEXT_NOT_FOUND");
  });

  it.each([MIHAO, NO_TRANSCRIPT])("%s: shows the three ways, with the copy step wired to the receipt", async (address) => {
    const c = await renderAsk(address);
    expect(c.querySelector("h1")?.textContent).toBe("Ask any AI about your year");
    expect(c.querySelector("[data-slot=ask-way-mcp] pre")?.textContent).toMatch(
      /^claude mcp add --transport http solana-wrapped https?:\/\/[^ ]+\/api\/mcp$/,
    );
    expect(c.querySelector("[data-slot=ask-download-md]")?.getAttribute("href")).toBe(`/api/receipt/${address}?format=md`);
    expect(c.querySelector("[data-slot=ask-download-json]")?.getAttribute("href")).toBe(`/api/receipt/${address}?format=json`);
    expect(c.querySelector("[data-slot=ask-way-copy] button")?.textContent).toBe("Copy the prompt");
    expect(c.querySelector("[data-slot=ask-schema]")?.getAttribute("href")).toBe("/schema/receipt.v1.json");
    expect(c.querySelector("[data-slot=ask-llms]")?.getAttribute("href")).toBe("/llms.txt");
    expect(c.querySelector("[data-slot=ask-receipt-link]")?.getAttribute("href")).toBe(`/w/${address}/receipt`);
    expect(c.querySelector("[data-slot=landing-attribution]")).not.toBeNull();
  });

  it("a wallet without a transcript shows only the how-to", async () => {
    const c = await renderAsk(NO_TRANSCRIPT);
    expect(c.querySelector("[data-section=ask-transcripts]")).toBeNull();
    expect(c.querySelectorAll("[data-slot=ask-exchange]")).toHaveLength(0);
  });

  it("a wallet with no report keeps the MCP command and points back to its year", async () => {
    const c = await renderAsk(NO_REPORT);
    expect(c.querySelector("[data-slot=ask-way-mcp] pre")).not.toBeNull();
    expect(c.querySelector("[data-slot=ask-open-wrap]")?.getAttribute("href")).toBe(`/w/${NO_REPORT}`);
    expect(c.querySelector("[data-slot=ask-download-md]")).toBeNull();
    expect(c.querySelector("[data-section=ask-transcripts]")).toBeNull();
  });

  describe.each([MIHAO, ZCAT])("%s: the real sessions", (address) => {
    it("labels them plainly and renders every question and answer verbatim", async () => {
      const file = loadAskTranscripts(address);
      if (file === null) throw new Error("missing fixture");
      const c = await renderAsk(address);
      expect(c.querySelector("[data-slot=ask-label]")?.textContent).toBe(
        "Real answers from Claude Opus 5.5 (claude-opus-5-5) through our MCP server on 2026-12-15. Not edited.",
      );
      const exchanges = Array.from(c.querySelectorAll("[data-slot=ask-exchange]"));
      expect(exchanges.map((e) => e.getAttribute("data-transcript"))).toEqual(file.transcripts.map((t) => t.id));
      file.transcripts.forEach((t, i) => {
        const exchange = exchanges[i];
        expect(exchange?.querySelector("[data-slot=ask-question] .receipt-prose")?.textContent).toBe(t.question);
        const answerText = exchange?.querySelector("[data-slot=ask-answer]")?.textContent ?? "";
        // Markdown syntax is rendered, not shown; every word of the answer is.
        const words = t.answer.replace(/[*`#|]/g, " ").split(/\s+/).filter((w) => w !== "" && !/^-+:?$/.test(w));
        for (const w of words) expect(answerText).toContain(w);
        expect(exchange?.querySelector("[data-slot=ask-tools] summary")?.textContent).toMatch(/^\d+ tool calls? · \d+ s$/);
        expect(exchange?.querySelector("[data-slot=ask-tools]")?.textContent ?? "").not.toMatch(/\/tmp|\/home/);
      });
    });

    it("links each cited figure to a receipt row that exists, and only cited figures", async () => {
      const c = await renderAsk(address);
      const ids = await receiptIds(address);
      const file = loadAskTranscripts(address);
      for (const t of file?.transcripts ?? []) {
        const exchange = c.querySelector(`[data-transcript="${t.id}"]`);
        const links = Array.from(exchange?.querySelectorAll<HTMLAnchorElement>("a[data-slot=ask-figure]") ?? []);
        const linked = new Set(links.map((a) => a.textContent));
        const figures = figuresFor(address, t.id);
        for (const f of figures) {
          const isCitedAmount = f.kind === "amount" && f.cited;
          expect(linked.has(f.text), `${t.id} "${f.text}" linked`).toBe(isCitedAmount);
        }
        const anchors = [...links, ...Array.from(exchange?.querySelectorAll<HTMLAnchorElement>("a[data-slot=ask-citation]") ?? [])];
        expect(anchors.length).toBeGreaterThan(0);
        for (const a of anchors) {
          const [path, hash] = (a.getAttribute("href") ?? "").split("#");
          expect(path).toBe(`/w/${address}/receipt`);
          expect(ids.has(hash ?? ""), `#${hash} exists on the receipt page`).toBe(true);
        }
      }
    });
  });
});

describe("receipt page: the way to /ask", () => {
  it("links to the ask page from the header and gives every amount row an anchor", async () => {
    const element = await ReceiptPage({ params: Promise.resolve({ address: MIHAO }), searchParams: Promise.resolve({}) });
    const { container } = render(element);
    const header = container.querySelector("header");
    expect(header?.querySelector("[data-slot=receipt-ask-link]")?.getAttribute("href")).toBe(`/w/${MIHAO}/ask`);
    expect(header?.querySelector("[data-slot=receipt-ask-link]")?.textContent).toBe("Ask an AI about this receipt →");
    expect(container.querySelector("#f-extras-counterfactuals-41-missedUsd")?.textContent).toContain(
      "extras.counterfactuals[41].missedUsd",
    );
  });
});
