// @vitest-environment jsdom
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), prefetch: vi.fn() }) }));
vi.mock("next/font/local", () => ({ default: () => ({ variable: "font-var", className: "font-cls" }) }));
vi.mock("@/components/wallet/WalletProvider", () => ({
  useWallet: () => ({ wallets: [], address: null, connect: vi.fn(), disconnect: vi.fn(), error: null }),
}));

import { Landing } from "@/components/landing/Landing";
import { askTile, autopsyTile, DUEL_RIVAL_ADDRESS, duelTile, receiptTile, UTILITY_HEADING } from "@/components/landing/utility";
import { mcpAddCommand } from "@/components/receipt/McpSnippet";
import exampleRaw from "@/fixtures/report/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ.json";
import rivalRaw from "@/fixtures/report/FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND.json";
import rawDeaths from "@/public/data/token-deaths.v1.json";
import { tokenDeathsSchema } from "@/lib/autopsy/schema";
import { buildReceipt } from "@/lib/receipt/build";
import { reportSchema } from "@/lib/report/types";
import { EXAMPLE_WALLET_ADDRESS } from "@/lib/slides/demo";
import { compareReports } from "@/lib/versus/compare";
import { duelLabel, duelScore } from "@/lib/versus/share-text";

const tmpDirs: string[] = [];

afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
  for (const dir of tmpDirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

function utility(container: HTMLElement): HTMLElement {
  const section = container.querySelector<HTMLElement>("[data-slot=landing-utility]");
  if (section === null) throw new Error("no utility section");
  return section;
}

function hrefOf(container: HTMLElement, slot: string): string | null {
  return container.querySelector(`[data-slot=${slot}]`)?.getAttribute("href") ?? null;
}

describe("landing below the fold: More than a Wrapped (wave 3, landing-utility)", () => {
  it("pins the four links", () => {
    const { container } = render(<Landing />);
    expect(utility(container).querySelector("h2")?.textContent).toBe(UTILITY_HEADING);
    expect(hrefOf(container, "landing-utility-ask")).toBe("/w/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ/ask");
    expect(hrefOf(container, "landing-utility-duel")).toBe(
      "/vs/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ/FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND",
    );
    expect(hrefOf(container, "landing-utility-receipt")).toBe("/receipt");
    expect(hrefOf(container, "landing-utility-autopsy")).toBe("/autopsy");
    expect(utility(container).querySelectorAll("a")).toHaveLength(4);
  });

  it("shows the duel the comparer plays on the two baked reports, not typed figures", () => {
    const result = compareReports(reportSchema.parse(exampleRaw), reportSchema.parse(rivalRaw));
    const tile = duelTile();
    expect(tile).toEqual({
      href: `/vs/${EXAMPLE_WALLET_ADDRESS}/${DUEL_RIVAL_ADDRESS}`,
      score: duelScore(result),
      labelA: duelLabel(result, "a"),
      labelB: duelLabel(result, "b"),
      handleA: result.a.handle,
      handleB: result.b.handle,
    });
    const { container } = render(<Landing />);
    const text = container.querySelector("[data-slot=landing-utility-duel]")?.textContent ?? "";
    expect(text).toContain(duelScore(result));
    expect(text).toContain(`${duelLabel(result, "a")} vs ${duelLabel(result, "b")}`);
  });

  it("quotes the example wallet's own receipt line with its CoinGecko endpoint and window", () => {
    const report = reportSchema.parse(exampleRaw);
    const section = buildReceipt(report, report.generatedAt).sections.find((s) => s.key === "what-if");
    const source = section?.provenance.entries.find((e) => e.source === "coingecko");
    const tile = receiptTile();
    expect(tile?.figure).toBe(section?.hero?.text);
    expect(tile?.caption).toBe(section?.hero?.tag);
    expect(tile?.endpoint).toBe(source?.endpoint);
    expect(tile?.window).toBe(source?.window);
    expect(tile?.endpoint).toContain("ohlcv");
    const { container } = render(<Landing />);
    const text = container.querySelector("[data-slot=landing-utility-receipt]")?.textContent ?? "";
    expect(text).toContain(section?.hero?.text);
    expect(text).toContain(`CoinGecko ${source?.endpoint}`);
  });

  it("quotes one real row of the token-deaths dataset", () => {
    const tokens = tokenDeathsSchema.parse(rawDeaths).tokens;
    const tile = autopsyTile();
    const row = tokens.find((t) => t.lastTradingDay === tile?.lastTradingDay && t.daysLived === tile?.daysLived);
    expect(row).toBeDefined();
    expect(row?.evidence).toBe("candles");
    const { container } = render(<Landing />);
    const text = container.querySelector("[data-slot=landing-utility-autopsy]")?.textContent ?? "";
    expect(text).toContain(`last $100 day ${row?.lastTradingDay}, lived ${row?.daysLived} days`);
  });

  it("prints the same MCP command the receipt page prints, in the mono footer type", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://example.test");
    expect(askTile("https://example.test").command).toBe(mcpAddCommand("https://example.test"));
    const { container } = render(<Landing />);
    const command = container.querySelector("[data-slot=landing-utility-command]");
    expect(command?.textContent).toBe("claude mcp add --transport http solana-wrapped https://example.test/api/mcp");
    expect(command?.className).toContain("type-footer");
  });

  it("drops the ask and duel tiles when no pool wallet is served (D-085), keeps the fixed pages", () => {
    const dir = mkdtempSync(path.join(tmpdir(), "utility-pool-"));
    tmpDirs.push(dir);
    vi.stubEnv("DEMO_REPORT_DIR", dir);
    const { container } = render(<Landing />);
    expect(container.querySelector("[data-slot=landing-utility-ask]")).toBeNull();
    expect(container.querySelector("[data-slot=landing-utility-duel]")).toBeNull();
    expect(hrefOf(container, "landing-utility-receipt")).toBe("/receipt");
    expect(hrefOf(container, "landing-utility-autopsy")).toBe("/autopsy");
  });
});

describe("the first screen is unchanged (375x667 and 1280x800 fit)", () => {
  it("keeps the section out of landing-main, after it, so main's first-screen content and order are as before", () => {
    const { container } = render(<Landing />);
    const main = container.querySelector("[data-slot=landing-main]");
    const section = utility(container);
    expect(main?.contains(section)).toBe(false);
    expect(main?.nextElementSibling).toBe(section);
    const slots = Array.from(main?.querySelectorAll(":scope > [data-slot]") ?? []).map((e) => e.getAttribute("data-slot"));
    expect(slots).toEqual([
      "landing-kicker",
      "landing-marquee",
      "landing-form",
      "landing-example",
      "landing-secondary",
      "landing-discover",
    ]);
  });

  it("makes landing-main at least the column's height, so the section starts past the fold", () => {
    const { container } = render(<Landing />);
    const main = container.querySelector("[data-slot=landing-main]");
    expect(main?.className.split(" ")).toEqual(expect.arrayContaining(["min-h-full", "flex-1"]));
  });

  it("hides the column's scrollbar so it takes no width from the cqi-sized headline", () => {
    const css = readFileSync("components/landing/landing.css", "utf8");
    expect(css).toMatch(/\[data-slot="landing-scroll"\]\s*\{\s*scrollbar-width:\s*none;/);
    expect(css).toMatch(/\[data-slot="landing-scroll"\]::-webkit-scrollbar\s*\{\s*display:\s*none;/);
  });

  it("keeps the example wallet the first /w/ link (prod honesty check 2)", () => {
    const { container } = render(<Landing />);
    expect(container.querySelector("a[href^='/w/']")?.getAttribute("data-testid")).toBe("landing-example");
  });
});
