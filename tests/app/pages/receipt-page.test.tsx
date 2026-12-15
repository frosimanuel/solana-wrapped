// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import { readFileSync, readdirSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/font/local", () => ({ default: () => ({ variable: "font-var", className: "font-cls" }) }));
vi.mock("next/navigation", () => ({
  notFound: (): never => {
    throw new Error("NEXT_NOT_FOUND");
  },
}));

import { GET as getReceipt } from "@/app/api/receipt/[address]/route";
import ReceiptPage, { generateMetadata } from "@/app/w/[address]/receipt/page";
import ReceiptGone from "@/app/w/[address]/receipt/not-found";
import { resetCacheForTesting, setCacheForTesting } from "@/lib/cache";
import { createMemoryCache } from "@/lib/cache/memory";
import type { Cache } from "@/lib/cache/types";
import { buildReceipt } from "@/lib/receipt/build";
import { PROMPT_PREAMBLE } from "@/lib/receipt/prompt";
import { reportKey } from "@/lib/report/constants";
import { reportSchema } from "@/lib/report/types";

const FIXTURE_DIR = "fixtures/report";
const OTHER_WALLET = "9xQeWvG816bUx9EPjHmaT23yvVM2ZWbrrpZb9PusVFin";
const BAKED: readonly string[] = readdirSync(FIXTURE_DIR)
  .filter((f) => /^[1-9A-HJ-NP-Za-km-z]{32,44}\.json$/.test(f))
  .map((f) => f.replace(/\.json$/, ""));

function firstBaked(): string {
  const address = BAKED[0];
  if (address === undefined) throw new Error("no baked fixture");
  return address;
}

/** A memory cache that records every write, so a test can prove the page never writes. */
function recordingCache(): { readonly cache: Cache; readonly writes: string[] } {
  const inner = createMemoryCache();
  const writes: string[] = [];
  const cache: Cache = {
    ...inner,
    get: (key) => inner.get(key),
    set: async (key, value, ttl) => {
      writes.push(`set ${key}`);
      return inner.set(key, value, ttl);
    },
    delete: async (key) => {
      writes.push(`delete ${key}`);
      return inner.delete(key);
    },
    setIfAbsent: async (key, value, ttl) => {
      writes.push(`setIfAbsent ${key}`);
      return inner.setIfAbsent(key, value, ttl);
    },
    increment: async (key, ttl, amount) => {
      writes.push(`increment ${key}`);
      return inner.increment(key, ttl, amount);
    },
  };
  return { cache, writes };
}

function fixtureReceipt(address: string): ReturnType<typeof buildReceipt> {
  const report = reportSchema.parse(JSON.parse(readFileSync(`${FIXTURE_DIR}/${address}.json`, "utf8")));
  return buildReceipt(report, report.generatedAt);
}

function pageProps(address: string, lang?: string): Parameters<typeof ReceiptPage>[0] {
  return { params: Promise.resolve({ address }), searchParams: Promise.resolve(lang === undefined ? {} : { lang }) };
}

async function renderPage(address: string, lang?: string): Promise<ReturnType<typeof render>> {
  const element = await ReceiptPage(pageProps(address, lang));
  return render(element);
}

let writes: string[] = [];
let fetchSpy: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  const recorded = recordingCache();
  writes = recorded.writes;
  setCacheForTesting(recorded.cache, "memory");
  fetchSpy = vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("no provider calls on the receipt page"));
});

afterEach(() => {
  cleanup();
  resetCacheForTesting();
  fetchSpy.mockRestore();
});

describe("receipt page: every baked fixture", () => {
  it("has the four baked fixtures to render", () => {
    expect(BAKED).toHaveLength(4);
  });

  describe.each(BAKED)("%s", (address) => {
    it("prints the coverage line from the receipt's own coverage, never recomputed", async () => {
      const receipt = fixtureReceipt(address);
      const { container } = await renderPage(address);
      const line = container.querySelector("[data-slot=receipt-coverage]")?.textContent ?? "";
      const c = receipt.coverage;
      expect(c).not.toBeNull();
      if (c === null) return;
      expect(line.startsWith("Prices: CoinGecko daily close · Trades: Helius · ")).toBe(true);
      expect(line).toContain(`${c.tokensPriced.toLocaleString("en-US")} of ${c.tokensRequested.toLocaleString("en-US")} tokens priced`);
      if (receipt.window.truncatedAt === null) {
        expect(line).toMatch(/history complete to [A-Z][a-z]{2} \d{1,2}$/);
      } else {
        expect(line).toMatch(/history ends [A-Z][a-z]{2} \d{1,2} \([\d,]+-transaction cap\)$/);
      }
    });

    it("renders one section per deck key, in deck order, each with its h2 and method tag", async () => {
      const receipt = fixtureReceipt(address);
      const { container } = await renderPage(address);
      const deckSections = receipt.sections.map((s) => s.key);
      const rendered = Array.from(container.querySelectorAll("section[data-section]"))
        .map((el) => el.getAttribute("data-section"))
        .filter((k): k is string => k !== null && (deckSections as string[]).includes(k));
      expect(rendered).toEqual(deckSections);
      for (const s of receipt.sections) {
        const el = container.querySelectorAll(`section[data-section="${s.key}"]`);
        expect(el).toHaveLength(1);
        const section = el[0] as HTMLElement;
        expect(within(section).getByRole("heading", { level: 2 }).textContent).toBe(s.label);
        if (s.provenance.entries.length > 0) expect(section.querySelector(".receipt-method")).not.toBeNull();
      }
    });

    it("prints every amount once, under its own section", async () => {
      const receipt = fixtureReceipt(address);
      const { container } = await renderPage(address);
      const paths = Array.from(container.querySelectorAll("dt code.receipt-path")).map((el) => el.textContent);
      const onScreens = receipt.sections.flatMap((s) => receipt.amounts.filter((a) => a.section === s.key));
      const offDeck = receipt.amounts.filter((a) => a.section === null);
      expect(paths).toEqual([...onScreens, ...offDeck].map((a) => a.path));
      expect(paths).toHaveLength(receipt.amounts.length);
    });

    it("renders the dated tables as real tables with a caption and scoped headers", async () => {
      const receipt = fixtureReceipt(address);
      const { container } = await renderPage(address);
      const tables = Array.from(container.querySelectorAll("table"));
      expect(tables).toHaveLength(receipt.series.length);
      receipt.series.forEach((series, i) => {
        const table = tables[i];
        expect(table?.querySelector("caption")?.textContent).toContain(series.path);
        expect(table?.querySelectorAll("thead th[scope=col]")).toHaveLength(2);
        expect(table?.querySelectorAll("tbody th[scope=row]")).toHaveLength(series.points.length);
      });
    });

    it("closes with the prompt, the copy button and both downloads", async () => {
      const { container } = await renderPage(address);
      expect(container.querySelector("[data-slot=receipt-prompt]")?.textContent?.startsWith(PROMPT_PREAMBLE)).toBe(true);
      expect(screen.getByRole("button", { name: "Copy the prompt" })).toBeTruthy();
      expect(screen.getByRole("link", { name: /Markdown/ }).getAttribute("href")).toBe(`/api/receipt/${address}?format=md`);
      expect(screen.getByRole("link", { name: /JSON/ }).getAttribute("href")).toBe(`/api/receipt/${address}?format=json`);
    });

    it("both download links resolve on the receipt endpoint: md and json, as attachments, for this wallet", async () => {
      await renderPage(address);
      for (const [name, type] of [
        [/Markdown/, "text/markdown"],
        [/JSON/, "application/json"],
      ] as const) {
        const href = screen.getByRole("link", { name }).getAttribute("href") ?? "";
        const segment = /^\/api\/receipt\/([^/?]+)\?format=(md|json)$/.exec(href)?.[1];
        expect(segment).toBe(address);
        const res = await getReceipt(new Request(`http://localhost${href}`), {
          params: Promise.resolve({ address: segment ?? "" }),
        });
        expect(res.status).toBe(200);
        expect(res.headers.get("content-type")).toContain(type);
        expect(res.headers.get("content-disposition")).toContain("attachment");
        expect(await res.text()).toContain(address);
      }
    });

    it("stamps the header and attributes the data", async () => {
      const receipt = fixtureReceipt(address);
      const { container } = await renderPage(address);
      const stamp = container.querySelector("[data-slot=receipt-stamp]")?.textContent ?? "";
      expect(stamp).toMatch(/^RECEIPT · v1 · \w{4}…\w{4} · .+ · generated \d{4}-\d{2}-\d{2}$/);
      expect(stamp).toContain(`generated ${receipt.generatedAt.slice(0, 10)}`);
      expect(container.querySelector("a[data-slot=landing-attribution]")).not.toBeNull();
    });

    it("reads without a cache write or a network call", async () => {
      await renderPage(address);
      expect(writes).toEqual([]);
      expect(fetchSpy).not.toHaveBeenCalled();
    });
  });
});

describe("receipt page: structure", () => {
  const truncated = BAKED.find((a) => fixtureReceipt(a).window.truncatedAt !== null);

  it("prints the cut wallet's coverage line exactly", async () => {
    expect(truncated).toBeDefined();
    if (truncated === undefined) return;
    const { container } = await renderPage(truncated);
    expect(container.querySelector("[data-slot=receipt-coverage]")?.textContent).toBe(
      "Prices: CoinGecko daily close · Trades: Helius · 60 of 161 tokens priced · history ends Nov 13 (5,000-transaction cap)",
    );
    expect(container.querySelector(".receipt-meta")?.textContent).toContain("Jan 1 – Nov 13, 2026");
  });

  it("uses one h1, then h2 sections, then h3 table headings", async () => {
    await renderPage(firstBaked());
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getAllByRole("heading", { level: 2 }).length).toBeGreaterThan(3);
    expect(screen.getAllByRole("heading", { level: 3 }).length).toBeGreaterThan(0);
  });

  it("staggers the sections with CSS only, 320 ms rises, at most 160 ms apart", async () => {
    const { container } = await renderPage(firstBaked());
    const staged = Array.from(container.querySelectorAll<HTMLElement>("[data-m=rise]"));
    expect(staged.length).toBeGreaterThan(3);
    for (const el of staged) {
      expect(el.style.getPropertyValue("--dur")).toBe("320ms");
      expect(Number(el.style.getPropertyValue("--d"))).toBeLessThanOrEqual(160);
    }
    for (const file of ["components/receipt/ReceiptDocument.tsx", "components/receipt/Stamp.tsx", "components/receipt/CoverageBlock.tsx"]) {
      const source = readFileSync(file, "utf8");
      expect(source).not.toMatch(/from "motion|framer-motion|motion\/react/);
      expect(source).not.toContain('"use client"');
    }
  });

  it("shows the expired state when the report is gone, without writing", async () => {
    await expect(ReceiptPage(pageProps(OTHER_WALLET))).rejects.toThrow("NEXT_NOT_FOUND");
    expect(writes).toEqual([]);
    render(<ReceiptGone />);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("This report expired.");
    expect(screen.getByRole("link", { name: "Reopen your year" }).getAttribute("href")).toBe("/");
  });

  it("rejects an address that is not a wallet", async () => {
    await expect(ReceiptPage(pageProps("not-a-wallet"))).rejects.toThrow("NEXT_NOT_FOUND");
  });

  it("renders a cached (non-baked) report the same way", async () => {
    const report = reportSchema.parse(JSON.parse(readFileSync(`${FIXTURE_DIR}/${firstBaked()}.json`, "utf8")));
    const other = OTHER_WALLET;
    const recorded = recordingCache();
    await recorded.cache.set(reportKey(other), { ...report, address: other });
    recorded.writes.length = 0;
    setCacheForTesting(recorded.cache, "memory");
    await renderPage(other);
    expect(screen.getByRole("heading", { level: 1 })).toBeTruthy();
    expect(recorded.writes).toEqual([]);
  });
});

describe("receipt page: ?lang=es", () => {
  const NNBSP = "\u202F";
  const truncated = BAKED.find((a) => fixtureReceipt(a).window.truncatedAt !== null);

  it("defaults to English and links to the Spanish page; an unknown lang is English", async () => {
    const { container } = await renderPage(firstBaked(), "fr");
    expect(container.querySelector("main")?.getAttribute("lang")).toBe("en");
    const link = screen.getByRole("link", { name: "Leer en español" });
    expect(link.getAttribute("href")).toBe(`/w/${firstBaked()}/receipt?lang=es`);
    expect(link.getAttribute("hreflang")).toBe("es");
    expect(link.getAttribute("lang")).toBe("es");
    expect(container.querySelector("[lang=en]:not(main)")).toBeNull();
  });

  it("names the tab in the page's language", async () => {
    expect((await generateMetadata({ searchParams: Promise.resolve({ lang: "es" }) })).title).toBe("Tu año en Solana, el recibo");
    expect((await generateMetadata({ searchParams: Promise.resolve({}) })).title).toBe("Your Solana year, the receipt");
    expect((await generateMetadata({ searchParams: Promise.resolve({ lang: "es" }) })).robots).toEqual({ index: false, follow: false });
  });

  it("prints the cut wallet's header in Spanish, with the same figures", async () => {
    expect(truncated).toBeDefined();
    if (truncated === undefined) return;
    const { container } = await renderPage(truncated, "es");
    expect(container.querySelector("main")?.getAttribute("lang")).toBe("es");
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Tu año, con recibos.");
    expect(container.querySelector("[data-slot=receipt-coverage]")?.textContent).toBe(
      `Precios: cierre diario de CoinGecko · Operaciones: Helius · 60 de 161 tokens con precio · el historial termina el 13 nov (tope de 5${NNBSP}000 transacciones)`,
    );
    expect(container.querySelector(".receipt-meta")?.textContent).toContain("1 ene – 13 nov 2026");
    expect(container.querySelector("[data-slot=receipt-stamp]")?.textContent).toMatch(/^RECIBO · v1 · \w{4}…\w{4} · 1 ene – 13 nov 2026 · generado \d{4}-\d{2}-\d{2}$/);
    const back = screen.getByRole("link", { name: "Read in English" });
    expect(back.getAttribute("href")).toBe(`/w/${truncated}/receipt`);
    expect(back.getAttribute("hreflang")).toBe("en");
  });

  describe.each(BAKED)("%s", (address) => {
    it("prints the same amounts, same paths, same digits as the English page", async () => {
      const read = (container: HTMLElement): string[][] =>
        Array.from(container.querySelectorAll(".receipt-line"))
          .filter((el) => el.querySelector("dt code.receipt-path") !== null)
          .map((el) => [el.querySelector("dt code")?.textContent ?? "", (el.querySelector("dd")?.textContent ?? "").replace(/[^\d.\-]/g, "")]);
      const en = read((await renderPage(address)).container);
      cleanup();
      const es = read((await renderPage(address, "es")).container);
      expect(en.length).toBeGreaterThan(5);
      expect(es).toEqual(en);
    });

    it("names the screens in Spanish and marks the deck's English prose as English", async () => {
      const receipt = fixtureReceipt(address);
      const { container } = await renderPage(address, "es");
      for (const s of receipt.sections) {
        const section = container.querySelector(`section[data-section="${s.key}"]`) as HTMLElement;
        const heading = within(section).getByRole("heading", { level: 2 }).textContent ?? "";
        expect(heading.length).toBeGreaterThan(0);
        if (s.key !== "nfts") expect(heading).not.toBe(s.label);
        expect(section.querySelector(".receipt-prose")?.getAttribute("lang")).toBe("en");
        expect(section.querySelector(".receipt-source")?.getAttribute("lang")).toBe("en");
      }
    });

    it("closes with the Spanish prompt, button and downloads", async () => {
      const { container } = await renderPage(address, "es");
      expect(container.querySelector("[data-slot=receipt-prompt]")?.textContent?.startsWith("Respondé solo a partir de este recibo.")).toBe(true);
      expect(screen.getByRole("button", { name: "Copiar el prompt" })).toBeTruthy();
      expect(screen.getByRole("link", { name: /Markdown/ }).getAttribute("href")).toBe(`/api/receipt/${address}?format=md&lang=es`);
      expect(screen.getByRole("link", { name: /JSON/ }).getAttribute("href")).toBe(`/api/receipt/${address}?format=json&lang=es`);
      expect(container.querySelector("a[data-slot=landing-attribution]")).not.toBeNull();
      expect(writes).toEqual([]);
      expect(fetchSpy).not.toHaveBeenCalled();
    });

    it("the Spanish download links resolve on the receipt endpoint and come back in Spanish", async () => {
      await renderPage(address, "es");
      const params = { params: Promise.resolve({ address }) };
      const mdHref = screen.getByRole("link", { name: /Markdown/ }).getAttribute("href") ?? "";
      const md = await getReceipt(new Request(`http://localhost${mdHref}`), params);
      expect(md.status).toBe(200);
      expect(md.headers.get("content-disposition")).toMatch(/-es\.md"$/);
      expect((await md.text()).startsWith("# Recibo de Solana Wrapped")).toBe(true);

      const jsonHref = screen.getByRole("link", { name: /JSON/ }).getAttribute("href") ?? "";
      const es = await getReceipt(new Request(`http://localhost${jsonHref}`), params);
      const en = await getReceipt(new Request(`http://localhost${jsonHref.replace("&lang=es", "")}`), params);
      expect(es.headers.get("content-disposition")).toMatch(/-es\.json"$/);
      expect(await es.text()).not.toBe(await en.text());
    });
  });
});
