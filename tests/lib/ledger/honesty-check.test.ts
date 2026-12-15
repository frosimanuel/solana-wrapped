import { readFileSync } from "node:fs";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it } from "vitest";
import { BooksView } from "@/components/books/BooksView";
import { resetCacheForTesting, setCacheForTesting } from "@/lib/cache";
import { createMemoryCache } from "@/lib/cache/memory";
import type { Cache } from "@/lib/cache/types";
import { buildLedger } from "@/lib/ledger/build";
import { loadBooks } from "@/lib/ledger/load";
import { reportSchema } from "@/lib/report/types";
import { checkLedgerAndExport, checkRenderedBooks } from "../../../scripts/check-ledger-honesty";

const MIHAO = "5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ";
const FIXTURES = ["28K7hJPL1KQx1ioTa2tUwA5Kzie9C5dCkFTDTuMYRV8K", MIHAO, "FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND", "HfzGPZXFHfu1qfp73yAhiyY5J4Ah2UR9WoLXPSRpYgMS"];

function render(address: string): { html: string; ledger: ReturnType<typeof buildLedger> } {
  const report = reportSchema.parse(JSON.parse(readFileSync(path.resolve(process.cwd(), `fixtures/report/${address}.json`), "utf8")));
  const ledger = buildLedger(report);
  return { html: renderToStaticMarkup(createElement(BooksView, { ledger })), ledger };
}

afterEach(() => {
  resetCacheForTesting();
});

describe("books screen", () => {
  it.each(FIXTURES)("%s: every position on screen, coverage footer, attribution", (address) => {
    const { html, ledger } = render(address);
    const shown = new Set([...html.matchAll(/<tr[^>]*data-mint="([^"]+)"/g)].map((m) => m[1]));
    expect(shown).toEqual(new Set(ledger.positions.map((p) => p.mint)));
    expect(html).toContain('data-path="lastSyncedAt"');
    expect(html).toContain('data-path="coverage.transactions"');
    expect(html).toContain("CoinGecko");
    expect(html).toContain(`/w/${address}/books/ledger.json`);
  });
});

/** Text of the <td> for this mint and field inside one group's section. */
function cellIn(html: string, group: string, mint: string, field: string): string | undefined {
  const section = html.match(new RegExp(`<section[^>]*data-group="${group}"[^>]*>([\\s\\S]*?)</section>`))?.[1] ?? "";
  const row = section.match(new RegExp(`<tr[^>]*data-mint="${mint}"[^>]*>([\\s\\S]*?)</tr>`))?.[1] ?? "";
  return row.match(new RegExp(`<td[^>]*data-field="${field}"[^>]*>([\\s\\S]*?)</td>`))?.[1];
}

describe("books from the saved wrap alone (honest path)", () => {
  const MIHAO_TOKEN = "4CxjZyMNoF1p6eXHXHv1TWpS2X47CuUmLwtGe18spump";
  const PLTR = "2yfYzpFxvVUHmke4dgxereN24V4BNwEPjnRscs6dpump";
  const WSB_ROW = /data-group="other"[\s\S]*?<\/section>/;

  it("keeps, above the tables, the one sentence that names what it cannot compute and the missing field", () => {
    const { html } = render(MIHAO);
    const limits = html.match(/data-slot="books-limits"[^>]*>([\s\S]*?)<\/p>/)?.[1] ?? "";
    expect(limits).toMatch(/profit or loss/);
    expect(limits).toMatch(/what you paid/);
    expect(limits).toMatch(/what you still hold/);
    expect(limits).toMatch(/amount and price of each swap/);
    expect(html.indexOf('data-slot="books-limits"')).toBeLessThan(html.indexOf("<section"));
  });

  // Wave 2 (two judges: the secondary pages "lead with apologies"): the page opens with what the wrap kept, which is what
  // the tables show, and the limits sentence is the second paragraph, still above every table. Same facts, new order.
  it("leads with what the wrap kept, then the limits sentence, both above the tables", () => {
    for (const address of FIXTURES) {
      const { html } = render(address);
      const kept = html.indexOf('data-slot="books-kept"');
      expect(kept, address).toBeGreaterThan(-1);
      expect(html.match(/data-slot="books-kept"[^>]*>([\s\S]*?)<\/p>/)?.[1]).toBe("Your saved wrap kept swap counts, volume and death dates.");
      expect(kept).toBeLessThan(html.indexOf('data-slot="books-limits"'));
      expect(html.indexOf('data-slot="books-limits"')).toBeLessThan(html.indexOf("<section"));
    }
  });

  it("shows no money column at all, and no bare dash anywhere in a cell", () => {
    for (const address of FIXTURES) {
      const { html } = render(address);
      expect(html).not.toMatch(/data-field="(boughtUsd|soldUsd|pnlUsd|holdingValueUsd)"/);
      expect(html).not.toMatch(/<td[^>]*>—<\/td>/);
      expect(html).not.toMatch(/Cost basis/);
    }
  });

  it("mihao: known values per group", () => {
    const { html } = render(MIHAO);
    expect(cellIn(html, "traded", MIHAO_TOKEN, "swaps")).toBe("50");
    expect(cellIn(html, "traded", MIHAO_TOKEN, "volumeUsd")).toBe("$12,565");
    expect(cellIn(html, "graveyard", PLTR, "firstActivity")).toBe("2026-03-04");
    expect(cellIn(html, "graveyard", PLTR, "deathDate")).toBe("2026-09-10");
    expect(html.match(WSB_ROW)?.[0]).toMatch(/2026-11-13/);
    expect(html.match(WSB_ROW)?.[0]).toMatch(/not kept/);
  });

  it("most traded opens with the most swaps", () => {
    const { html } = render(MIHAO);
    const section = html.match(/data-group="traded"[\s\S]*?<\/section>/)?.[0] ?? "";
    const swaps = [...section.matchAll(/data-field="swaps" data-value="(\d+)"/g)].map((m) => Number(m[1]));
    expect(swaps).toEqual([50, 48, 33, 26, 16]);
  });

  it("a token both most-traded and dead shows in both groups", () => {
    const { html, ledger } = render("FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND");
    const both = ledger.positions.filter((p) => p.swaps !== null && p.deathDate !== null);
    expect(both.length).toBeGreaterThan(0);
    for (const p of both) {
      expect(cellIn(html, "traded", p.mint, "swaps")).toBeDefined();
      expect(cellIn(html, "graveyard", p.mint, "deathDate")).toBe(p.deathDate ?? "");
    }
  });
});

describe("pnpm ledger:check catches lies", () => {
  it("passes the honest render", () => {
    const { html, ledger } = render(MIHAO);
    expect(checkRenderedBooks(ledger, html)).toEqual([]);
  });

  it("flags an untagged number, a cell that disagrees with the ledger, and a missing coverage block", () => {
    const { html, ledger } = render(MIHAO);
    expect(checkRenderedBooks(ledger, html.replace("Your books</h1>", "Your books</h1><p>You beat 87% of wallets</p>")).join()).toMatch(/untagged numbers/);
    const first = ledger.positions[0];
    if (first === undefined) throw new Error("no position");
    const lied = { ...ledger, positions: [{ ...first, swaps: (first.swaps ?? 0) + 1 }, ...ledger.positions.slice(1)] };
    expect(checkRenderedBooks(lied, html).join()).toMatch(/swaps/);
    const report = reportSchema.parse(JSON.parse(readFileSync(path.resolve(process.cwd(), `fixtures/report/${MIHAO}.json`), "utf8")));
    expect(checkLedgerAndExport({ ...ledger, coverage: null }, report).join()).toMatch(/coverage/);
  });

  it("flags a bare dash, a money column on a report-only ledger, a dropped limits sentence and a missing position", () => {
    const { html, ledger } = render(MIHAO);
    expect(checkRenderedBooks(ledger, html.replace(/(data-field="volumeUsd"[^>]*>)[^<]*</, "$1—<")).join()).toMatch(/bare dash/);
    const withMoney = html.replace('<td data-field="swaps"', '<td data-field="pnlUsd" data-value="">not kept</td><td data-field="swaps"');
    expect(checkRenderedBooks(ledger, withMoney).join()).toMatch(/cannot compute/);
    expect(checkRenderedBooks(ledger, html.replace(/<p[^>]*data-slot="books-limits"[^>]*>[\s\S]*?<\/p>/, "")).join()).toMatch(/limits sentence/);
    const extra = { ...ledger, positions: [...ledger.positions, { ...ledger.positions[0]!, mint: "Extra1111111111111111111111111111111" }] };
    expect(checkRenderedBooks(extra, html).join()).toMatch(/not on screen/);
  });
});

describe("loadBooks", () => {
  it.each(FIXTURES)("%s: builds a ledger from the baked report without any cache write", async (address) => {
    const inner = createMemoryCache();
    let writes = 0;
    const cache: Cache = {
      ...inner,
      get: (k) => inner.get(k),
      set: async () => {
        writes += 1;
      },
      setIfAbsent: async () => {
        writes += 1;
        return true;
      },
      increment: async () => {
        writes += 1;
        return 1;
      },
      delete: async () => {
        writes += 1;
      },
    };
    setCacheForTesting(cache, "memory");
    const books = await loadBooks(address, {});
    expect(books?.origin).toBe("built");
    expect(books?.ledger.coverage).not.toBeNull();
    expect(writes).toBe(0);
  });

  it("prefers the stored ledger, and rejects a malformed address", async () => {
    const cache = createMemoryCache();
    setCacheForTesting(cache, "memory");
    const { ledger } = render(MIHAO);
    await cache.set(`wallet:${MIHAO}:ledger`, { ...ledger, lastSyncedAt: "2026-12-14T00:00:00.000Z" });
    const books = await loadBooks(MIHAO, {});
    expect(books?.origin).toBe("stored");
    expect(books?.ledger.lastSyncedAt).toBe("2026-12-14T00:00:00.000Z");
    expect(await loadBooks("../etc/passwd", {})).toBeNull();
  });
});
