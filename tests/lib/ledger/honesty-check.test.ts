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
  it.each(FIXTURES)("%s: one tagged row per position, coverage footer, attribution", (address) => {
    const { html, ledger } = render(address);
    expect(html.match(/<tr[^>]*data-mint=/g)?.length).toBe(ledger.positions.length);
    expect(html).toContain('data-path="lastSyncedAt"');
    expect(html).toContain('data-path="coverage.transactions"');
    expect(html).toContain("CoinGecko");
    expect(html).toContain(`/w/${address}/books/ledger.json`);
  });
});

describe("books default sort", () => {
  it("a report-only ledger opens sorted by swaps, most first, since it has no PnL per token", () => {
    const { html } = render(MIHAO);
    expect(html).toMatch(/aria-sort="descending"[^>]*>Swaps</);
    const swaps = [...html.matchAll(/data-field="swaps" data-value="(\d*)"/g)].map((m) => m[1]).filter((v) => v !== "").map(Number);
    expect(swaps.length).toBeGreaterThan(1);
    expect(swaps).toEqual([...swaps].sort((a, b) => b - a));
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
