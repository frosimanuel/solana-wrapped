// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import { readFileSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ATTRIBUTION_TEXT } from "@/lib/content/attribution";

vi.mock("next/font/local", () => ({
  default: () => ({ variable: "font-var", className: "font-cls" }),
}));

import WhyPage, { metadata } from "@/app/why/page";
import { DISCOVERY_LINKS } from "@/components/landing/DiscoveryLinks";
import { DEMO_POOL } from "@/lib/report/demo-pool";
import {
  WHY_APIS_PULL,
  WHY_CONTRAST,
  WHY_CTA,
  WHY_DESCRIPTION,
  WHY_EXAMPLE_ADDRESSES,
  WHY_EXPORT_HREF,
  WHY_EXPORT_LIVE,
  WHY_HEADLINE,
  WHY_KICKER,
  WHY_PATH,
  WHY_SECONDARY_LINKS,
  WHY_SUBLINE,
  WHY_STEPS,
  WHY_TAKE_OUT_NOTE,
  whyExamples,
  whyTakeOut,
} from "@/lib/why/content";

afterEach(cleanup);

interface RawCounterfactual {
  readonly missedUsd: number | null;
  readonly multiple: number | null;
}

/**
 * The independent path: the fixture JSON read straight off disk, not through the schema or the view model. The card
 * moment the page quotes is the wallet's biggest missed sale, so its dollars and multiple must be the largest
 * `missedUsd` row's, rounded the way the deck rounds them (whole dollars; a whole multiple from 10x up).
 */
function biggestMiss(address: string): RawCounterfactual & { readonly index: number } {
  const raw = JSON.parse(readFileSync(path.join(process.cwd(), "fixtures/report", `${address}.json`), "utf8")) as {
    readonly extras: { readonly counterfactuals: readonly RawCounterfactual[] };
  };
  const indexed = raw.extras.counterfactuals.map((c, index) => ({ ...c, index }));
  const priced = indexed.filter((c) => typeof c.missedUsd === "number" && typeof c.multiple === "number");
  const sorted = [...priced].sort((x, y) => (y.missedUsd ?? 0) - (x.missedUsd ?? 0));
  return sorted[0]!;
}

function usd(value: number): string {
  return `$${Math.round(value).toLocaleString("en-US")}`;
}

describe("/why", () => {
  it("renders the kicker, the headline as the one h1, the subline, and every section", () => {
    const { container } = render(<WhyPage />);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(WHY_HEADLINE);
    expect(container.textContent).toContain(WHY_KICKER);
    expect(container.textContent).toContain(WHY_SUBLINE);
    for (const slot of ["why-steps", "why-contrast", "why-apis", "why-export", "why-examples", "why-actions", "why-footer"]) {
      expect(container.querySelector(`[data-slot="${slot}"]`), slot).not.toBeNull();
    }
    for (const step of WHY_STEPS) expect(container.textContent).toContain(`${step.lead}${step.rest}`);
  });

  it("keeps the comparison to at most five rows, two columns, each row printed", () => {
    render(<WhyPage />);
    expect(WHY_CONTRAST.length).toBeGreaterThan(0);
    expect(WHY_CONTRAST.length).toBeLessThanOrEqual(5);
    const table = screen.getByRole("table");
    const rows = within(table).getAllByRole("row");
    expect(rows).toHaveLength(WHY_CONTRAST.length + 1);
    WHY_CONTRAST.forEach((row, i) => {
      const cells = within(rows[i + 1]!).getAllByRole("cell").map((c) => c.textContent);
      expect(cells).toEqual([row.typical, row.ours]);
    });
  });

  it("names both APIs in How we know, then the pull line", () => {
    const { container } = render(<WhyPage />);
    const apis = container.querySelector('[data-slot="why-apis"]')!.textContent ?? "";
    expect(apis).toContain("Helius");
    expect(apis).toContain("CoinGecko");
    expect(container.querySelector('[data-slot="why-apis-pull"]')?.textContent).toBe(WHY_APIS_PULL);
  });

  it("lists what you take out, with where each lives, the no-guessing note, and links Export everything to the example wallet", () => {
    const { container } = render(<WhyPage />);
    const items = whyTakeOut("https://example.test");
    expect(items.map((i) => i.name)).toEqual(["Receipt", "Ledger", "For any AI."]);
    expect(container.querySelector('[data-slot="why-takeout-note"]')?.textContent).toBe(WHY_TAKE_OUT_NOTE);
    expect(items.at(-1)!.where).toBe("claude mcp add --transport http solana-wrapped https://example.test/api/mcp");
    expect(container.querySelectorAll('[data-slot="why-takeout"]')).toHaveLength(items.length);
    const exportLink = container.querySelector('[data-slot="why-export-link"]');
    expect(WHY_EXPORT_HREF).toBe(`/w/${WHY_EXAMPLE_ADDRESSES[0]}/export`);
    expect(exportLink?.getAttribute("href") ?? null).toBe(WHY_EXPORT_LIVE ? WHY_EXPORT_HREF : null);
  });

  it("never claims per-trade prices or per-token profit (w4 honesty: the baked ledgers hold neither)", () => {
    const { container } = render(<WhyPage />);
    const text = (container.textContent ?? "").toLowerCase();
    for (const claim of ["cost basis", "pnl", "every trade's price", "every trade\u2019s price", "every token priced"]) {
      expect(text).not.toContain(claim);
    }
  });

  it("has one primary call to action to the landing, and the secondary links", () => {
    const { container } = render(<WhyPage />);
    const ctas = container.querySelectorAll(".why-cta");
    expect(ctas).toHaveLength(1);
    expect(ctas[0]!.getAttribute("href")).toBe("/");
    expect(ctas[0]!.textContent).toContain(WHY_CTA.label);
    expect(WHY_SECONDARY_LINKS.length).toBeGreaterThanOrEqual(2);
    expect(WHY_SECONDARY_LINKS.length).toBeLessThanOrEqual(3);
    const actions = container.querySelector('[data-slot="why-actions"]')!;
    for (const link of WHY_SECONDARY_LINKS) {
      expect(within(actions as HTMLElement).getByRole("link", { name: link.label }).getAttribute("href")).toBe(link.href);
    }
  });

  it("shows the CoinGecko attribution, since the page shows figures", () => {
    render(<WhyPage />);
    expect(screen.getByRole("link", { name: ATTRIBUTION_TEXT })).toBeTruthy();
  });

  it("links every /w/ to a baked pool wallet only (no paid job)", () => {
    const { container } = render(<WhyPage />);
    const pool = new Set(DEMO_POOL.map((e) => e.address));
    const hrefs = Array.from(container.querySelectorAll("a[href^='/w/']")).map((a) => a.getAttribute("href") ?? "");
    expect(hrefs.length).toBeGreaterThan(0);
    for (const href of hrefs) expect(pool.has(href.split("/")[2] ?? "")).toBe(true);
  });

  it("titles the page and describes it in the copy's own words", () => {
    expect(String(metadata.title)).toBe("Why Solwrap");
    expect(metadata.description).toBe(WHY_DESCRIPTION);
  });

  it("mentions CSV only while the export lane is live", () => {
    const { container } = render(<WhyPage />);
    expect((container.textContent ?? "").includes("CSV")).toBe(WHY_EXPORT_LIVE);
  });
});

describe("/why examples: figures from the fixtures, never typed", () => {
  it("quotes both wallets, each linking its deck and its receipt", () => {
    const examples = whyExamples();
    expect(examples.map((e) => e.href)).toEqual(WHY_EXAMPLE_ADDRESSES.map((a) => `/w/${a}`));
    expect(examples.map((e) => e.receiptHref)).toEqual(WHY_EXAMPLE_ADDRESSES.map((a) => `/w/${a}/receipt`));
  });

  it("prints each wallet's biggest missed sale exactly as the fixture rounds it", () => {
    const { container } = render(<WhyPage />);
    const items = Array.from(container.querySelectorAll('[data-slot="why-example"]'));
    expect(items).toHaveLength(WHY_EXAMPLE_ADDRESSES.length);
    WHY_EXAMPLE_ADDRESSES.forEach((address, i) => {
      const miss = biggestMiss(address);
      const text = items[i]!.textContent ?? "";
      expect(text).toContain(`That left ${usd(miss.missedUsd ?? Number.NaN)} behind.`);
      expect(text).toContain(`went ${Math.round(miss.multiple ?? Number.NaN)}x`);
      expect(text).toContain(`${address.slice(0, 4)}...${address.slice(-4)}`);
      expect(text).toContain(`extras.counterfactuals[${miss.index}].missedUsd`);
    });
  });

  it("has no dollar figure or multiple typed into the page's source or its content module", () => {
    for (const file of ["app/why/page.tsx", "lib/why/content.ts"]) {
      const source = readFileSync(path.join(process.cwd(), file), "utf8");
      expect(source, file).not.toMatch(/\$\d/);
      expect(source, file).not.toMatch(/\b\d+x\b/);
    }
  });
});

describe("the landing links /why from its discovery row", () => {
  it("is the row's second link", () => {
    expect(DISCOVERY_LINKS.map((l) => l.href)).toContain(WHY_PATH);
  });
});
