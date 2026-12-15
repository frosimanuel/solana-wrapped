// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import path from "node:path";
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

let redirectTarget: string | null = null;
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
  permanentRedirect: (to: string) => {
    redirectTarget = to;
    throw new Error("NEXT_REDIRECT");
  },
}));
vi.mock("@/components/wallet/WalletProvider", () => ({
  useWallet: () => ({ wallets: [], address: null, connect: vi.fn(), disconnect: vi.fn(), error: null }),
}));
vi.mock("next/font/local", () => ({
  default: () => ({ variable: "font-var", className: "font-cls" }),
}));

import AutopsyPage from "@/app/autopsy/page";
import ReceiptShortcut from "@/app/receipt/page";
import { DISCOVERY_LINKS, DiscoveryLinks, discoveryLinks, EXPORT_EVERYTHING_HREF, FOOTER_DISCOVERY_LINKS } from "@/components/landing/DiscoveryLinks";
import { BAKED_DEMO_WALLETS } from "@/lib/report/constants";
import { Landing } from "@/components/landing/Landing";
import { Stage } from "@/components/stage/Stage";
import { VersusView } from "@/components/versus/VersusView";
import { reportSchema, type Report } from "@/lib/report/types";
import { EXAMPLE_WALLET_ADDRESS } from "@/lib/slides/demo";
import { EXAMPLE_RECEIPT_HREF } from "@/lib/slides/demo-receipt";
import { compareReports } from "@/lib/versus/compare";

afterEach(cleanup);

const ROOT = process.cwd();

function css(file: string): string {
  return readFileSync(path.join(ROOT, file), "utf8");
}

function loadReport(address: string): Report {
  const raw: unknown = JSON.parse(readFileSync(path.join(ROOT, "fixtures/report", `${address}.json`), "utf8"));
  return reportSchema.parse(raw);
}

describe("landing discovery row", () => {
  // Wave 4 (landing-rebrand): the product is the data, so the row leads with the export, then the brand page.
  it("links \"Export everything\" (the example wallet's export) and \"Why not a Wrapped\", nothing that starts a paid job", () => {
    render(<DiscoveryLinks exampleServed />);
    const nav = screen.getByRole("navigation", { name: "More to explore" });
    const links = within(nav).getAllByRole("link");
    expect(links.map((a) => a.getAttribute("href"))).toEqual([`/w/${EXAMPLE_WALLET_ADDRESS}/export`, "/why"]);
    expect(links.map((a) => a.textContent)).toEqual(["Export everything →", "Why not a Wrapped →"]);
    expect(DISCOVERY_LINKS).toHaveLength(2);
    expect(EXPORT_EVERYTHING_HREF).toBe("/w/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ/export");
    // A baked pool wallet: the export page reads the saved report, it never starts a job (D-085).
    expect(BAKED_DEMO_WALLETS).toContain(EXAMPLE_WALLET_ADDRESS);
    expect(EXAMPLE_RECEIPT_HREF).toBe(`/w/${EXAMPLE_WALLET_ADDRESS}/receipt`);
  });

  it("drops the export link while the example wallet is not served, so the landing links no /w/ address (D-085)", () => {
    expect(discoveryLinks(false).map((l) => l.href)).toEqual(["/why"]);
    expect(discoveryLinks(true)).toEqual(DISCOVERY_LINKS);
  });

  it("keeps \"How the numbers are made\" on the landing, one scroll down as the receipt tile", () => {
    const { container } = render(<Landing />);
    const main = container.querySelector('[data-slot="landing-main"]');
    const utility = container.querySelector('[data-slot="landing-utility"]');
    const receipt = Array.from(container.querySelectorAll('a[href="/receipt"]'));
    expect(receipt).toHaveLength(1);
    expect(utility?.contains(receipt[0] as Node)).toBe(true);
    expect(main?.contains(receipt[0] as Node)).toBe(false);
  });

  it("sends /receipt to the example wallet's baked receipt", () => {
    expect(() => ReceiptShortcut()).toThrow();
    expect(redirectTarget).toBe(EXAMPLE_RECEIPT_HREF);
  });

  it("sits under the form on the landing without becoming a second primary action", () => {
    const { container } = render(<Landing />);
    const form = container.querySelector('[data-slot="landing-form"]');
    const row = container.querySelector('[data-slot="landing-discover"]');
    expect(form).not.toBeNull();
    expect(row).not.toBeNull();
    // Document order: the row follows the form block.
    expect(form!.compareDocumentPosition(row!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(row!.querySelectorAll("button")).toHaveLength(0);
    expect(container.querySelectorAll("button[type=submit]")).toHaveLength(1);
  });

  it("moves the autopsy off the first screen into the footer as small text, without deleting it", () => {
    const { container } = render(<Landing />);
    const footer = container.querySelector('[data-slot="landing-footer"]');
    const main = container.querySelector('[data-slot="landing-main"]');
    const utility = container.querySelector('[data-slot="landing-utility"]');
    const autopsy = Array.from(container.querySelectorAll('a[href="/autopsy"]'));
    // Two links since wave 3: the footer's small text, and its tile below the fold. Neither is on the first screen.
    expect(autopsy).toHaveLength(2);
    expect(autopsy.filter((a) => footer?.contains(a))).toHaveLength(1);
    expect(autopsy.filter((a) => utility?.contains(a))).toHaveLength(1);
    for (const a of autopsy) expect(main?.contains(a)).toBe(false);
    expect(FOOTER_DISCOVERY_LINKS.map((l) => l.href)).toEqual(["/autopsy"]);
  });

  it("has a visible keyboard focus style and pays for its height on short screens", () => {
    const landing = css("components/landing/landing.css");
    expect(landing).toMatch(/\.landing-discover-link:focus-visible\s*\{[^}]*outline:\s*2px/);
    expect(landing).toMatch(/@media \(max-height: ?820px\)[\s\S]*landing-poster/);
  });

  // Wave 4 (landing-rebrand): measured fit at 375x667 and 1280x800 (report w4-landing-rebrand). The longer subline only
  // fits there with the poster aside and the sentence a step smaller; taller screens keep both.
  it("gives the longer subline the full column on the two tightest screens", () => {
    const landing = css("components/landing/landing.css");
    const tight = /@media \(max-width: 767px\) and \(max-height: 700px\), \(min-width: 1024px\) and \(max-height: 820px\) \{([^@]*)\}/g;
    const blocks = Array.from(landing.matchAll(tight)).map((m) => m[1] ?? "").join("\n");
    expect(blocks).toMatch(/\[data-slot="landing-poster"\]\s*\{\s*display:\s*none;/);
    expect(blocks).toMatch(/\[data-slot="landing-subline"\]\s*\{\s*max-width:\s*none;\s*font-size:\s*15px;/);
  });
});

describe("Stage frame", () => {
  it("defaults to the phone frame and marks reading surfaces as a sheet", () => {
    const { rerender } = render(
      <Stage>
        <p>x</p>
      </Stage>,
    );
    expect(screen.getByTestId("stage").getAttribute("data-frame")).toBe("phone");
    rerender(
      <Stage frame="sheet">
        <p>x</p>
      </Stage>,
    );
    expect(screen.getByTestId("stage").getAttribute("data-frame")).toBe("sheet");
  });

  it("widens the sheet only from 768 px, and divides by the 1.15 type scale where the frame is scaled", () => {
    const stage = css("components/stage/stage.css");
    const at = stage.indexOf("Sheet frame");
    expect(at).toBeGreaterThan(-1);
    const sheet = stage.slice(at);
    expect(sheet).toMatch(/@media \(min-width: 768px\) \{\s*\.sw-stage\[data-frame="sheet"\]/);
    expect(sheet).toMatch(/@media \(min-width: 1024px\) and \(min-height: 760px\)[\s\S]*\/ 1\.15\)/);
    // Every sheet rule sits inside a min-width query: phones keep the full-viewport frame.
    const unscoped = sheet.slice(0, sheet.indexOf("/* ---- Desktop frame")).replace(/@media \(min-width:[^{]*\{[\s\S]*?\}\s*\}/g, "");
    expect(unscoped).not.toContain('data-frame="sheet"');
  });

  it("is used by the autopsy and head to head, not by the deck", () => {
    render(<AutopsyPage />);
    expect(screen.getByTestId("stage").getAttribute("data-frame")).toBe("sheet");
    expect(css("components/slides/StoryShell.tsx")).not.toContain('frame="sheet"');
  });
});

describe("head to head rounds", () => {
  it("are all in within half a second of the verdict, so a screenshot never catches an empty middle", () => {
    const result = compareReports(
      loadReport(EXAMPLE_WALLET_ADDRESS),
      loadReport("HfzGPZXFHfu1qfp73yAhiyY5J4Ah2UR9WoLXPSRpYgMS"),
    );
    const { container } = render(<VersusView result={result} shareUrl="https://example.test/vs/a/b" />);
    const rounds = container.querySelectorAll('ol[aria-label="Rounds"] > li');
    expect(rounds.length).toBeGreaterThan(3);
    const delays = Array.from(rounds, (li) => Number.parseInt((li as HTMLElement).style.getPropertyValue("--d"), 10));
    expect(delays.every((d) => Number.isFinite(d))).toBe(true);
    expect(Math.max(...delays)).toBeLessThanOrEqual(500);
    expect(screen.getByTestId("stage").getAttribute("data-frame")).toBe("sheet");
  });
});

describe("books and autopsy styling hooks", () => {
  it("keeps the books styles scoped to the books slot", () => {
    const books = css("components/books/books.css");
    const selectors = books.match(/^[^@/\s*}][^{]*\{/gm) ?? [];
    expect(selectors.length).toBeGreaterThan(5);
    for (const sel of selectors) expect(sel).toMatch(/data-slot="books/);
    // A full-bleed band must not create a horizontal scroll: no 100vmax box or pseudo-element.
    expect(books).not.toMatch(/::after|::before\s*\{[^}]*100vmax/);
  });

  it("marks an unknown autopsy peak as missing so it reads quieter than a value", () => {
    render(<AutopsyPage />);
    const missing = document.querySelectorAll('td[data-missing="true"]');
    for (const cell of missing) expect(cell.textContent).toBe("not kept");
  });
});
