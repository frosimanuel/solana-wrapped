// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ATTRIBUTION_TEXT } from "@/lib/content/attribution";
import { containsUnmaskedSlur } from "@/lib/content/ticker-guard";
import dataset from "@/public/data/token-deaths.v1.json";

vi.mock("next/font/local", () => ({
  default: () => ({ variable: "font-var", className: "font-cls" }),
}));

import AutopsyPage from "@/app/autopsy/page";
import { formatPeak, sortTokens } from "@/components/autopsy/DeathTable";
import { exclusionSentence, NOT_KEPT_NOTE } from "@/lib/autopsy/copy";
import { tokenDeathsSchema } from "@/lib/autopsy/schema";

afterEach(cleanup);

const parsed = tokenDeathsSchema.parse(dataset);

function bodyRows(): HTMLElement[] {
  const table = screen.getByRole("table");
  return within(table).getAllByRole("row").slice(1);
}

describe("/autopsy", () => {
  it("renders the rule, one row per token, the download and schema links and the attribution", () => {
    render(<AutopsyPage />);
    expect(screen.getByRole("heading", { level: 1, name: "The Autopsy" })).toBeTruthy();
    expect(document.body.textContent).toContain("at least $100 of trading");
    expect(document.body.textContent).toContain("30 quiet days");
    expect(bodyRows()).toHaveLength(parsed.tokens.length);
    const download = screen.getByRole("link", { name: "Download the data (JSON)" });
    expect(download.getAttribute("href")).toBe("/data/token-deaths.v1.json");
    expect(download.hasAttribute("download")).toBe(true);
    expect(screen.getByRole("link", { name: "Schema (JSON Schema)" }).getAttribute("href")).toBe("/data/token-deaths.v1.schema.json");
    // Two on purpose since 3242e4d: one closing the intro sentence, one in the links list. Both must point at the spec.
    const methodLinks = screen.getAllByRole("link", { name: "Method and limits" });
    expect(methodLinks).toHaveLength(2);
    for (const link of methodLinks) expect(link.getAttribute("href")).toContain("docs/specs/token-deaths-v1.md");
    expect(screen.getByRole("link", { name: ATTRIBUTION_TEXT })).toBeTruthy();
  });

  it("says how many tokens were left out and why", () => {
    render(<AutopsyPage />);
    expect(exclusionSentence(parsed)).toBe(
      "5 tokens were left out: 1 was traded by a demo wallet after its death date; 3 were stand-in addresses from a design mock-up, not real Solana tokens; 1 was still trading when we saved its price history.",
    );
    expect(document.body.textContent).toContain(exclusionSentence(parsed));
  });

  // Wave 2 (two judges: the page "leads with apologies"): the tokens with a real result come first, and the disclosure of
  // what was left out and what "not kept" means sits below the table, word for word. Nothing is removed.
  it("leads with the tokens that have a real peak, and puts the disclosure below the table", () => {
    render(<AutopsyPage />);
    const known = parsed.tokens.filter((t) => t.peakVolumeUsd !== null).sort((a, b) => b.peakVolumeUsd! - a.peakVolumeUsd!);
    const unknown = parsed.tokens.filter((t) => t.peakVolumeUsd === null);
    expect(known.length).toBeGreaterThan(0);
    const peaks = bodyRows().map((row) => within(row).getAllByRole("cell")[2]!.textContent);
    expect(peaks.slice(0, known.length)).toEqual(known.map((t) => formatPeak(t)));
    expect(peaks.slice(known.length).every((p) => p === "not kept")).toBe(true);
    // Among unknown peaks, the most recent death first.
    const days = bodyRows()
      .slice(known.length)
      .map((row) => within(row).getAllByRole("cell")[0]!.textContent ?? "");
    expect(days).toEqual([...days].sort().reverse());
    expect(unknown).toHaveLength(peaks.length - known.length);

    const table = screen.getByRole("table");
    const exclusions = document.querySelector('[data-slot="autopsy-exclusions"]')!;
    const notKept = document.querySelector('[data-slot="autopsy-not-kept"]')!;
    expect(exclusions.textContent).toBe(exclusionSentence(parsed));
    expect(notKept.textContent).toBe(NOT_KEPT_NOTE);
    expect(notKept.textContent).toMatch(/did not save/);
    for (const el of [exclusions, notKept]) {
      expect(table.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    }
  });

  it("masks slur tickers on screen while the data keeps the source ticker (D-061)", () => {
    render(<AutopsyPage />);
    expect(parsed.tokens.some((t) => t.symbol === "TARD")).toBe(true);
    expect(containsUnmaskedSlur(document.body.textContent ?? "")).toBe(false);
  });

  it("sorts from header buttons, toggles direction and reports it with aria-sort", () => {
    render(<AutopsyPage />);
    const header = screen.getByRole("columnheader", { name: /Days lived/ });
    expect(header.getAttribute("aria-sort")).toBe("none");
    expect(screen.getByRole("columnheader", { name: /Last \$100 day/ }).getAttribute("aria-sort")).toBe("none");
    expect(screen.getByRole("columnheader", { name: /Peak day volume/ }).getAttribute("aria-sort")).toBe("descending");

    const button = within(header).getByRole("button");
    expect(button.tagName).toBe("BUTTON");
    fireEvent.click(button);
    expect(header.getAttribute("aria-sort")).toBe("descending");
    const longest = Math.max(...parsed.tokens.map((t) => t.daysLived));
    expect(within(bodyRows()[0]!).getAllByRole("cell")[1]!.textContent).toBe(String(longest));

    fireEvent.click(button);
    expect(header.getAttribute("aria-sort")).toBe("ascending");
    expect(within(bodyRows()[0]!).getAllByRole("cell")[1]!.textContent).toBe("0");
  });

  it("keeps unknown peaks last in both directions and labels them plainly", () => {
    const labels = new Map(parsed.tokens.map((t) => [t.mint, t.symbol]));
    for (const direction of ["ascending", "descending"] as const) {
      const sorted = sortTokens(parsed.tokens, "peakVolumeUsd", direction, labels);
      const firstMissing = sorted.findIndex((t) => t.peakVolumeUsd === null);
      expect(sorted.slice(firstMissing).every((t) => t.peakVolumeUsd === null)).toBe(true);
    }
    const missing = parsed.tokens.find((t) => t.peakVolumeUsd === null)!;
    expect(formatPeak(missing)).toBe("not kept");
  });

  // React #418 on production /autopsy: the table is a client component, so its cells render on Vercel's server and
  // again in the browser. `Intl.NumberFormat` compact notation printed `$88K` on Vercel and `$88.0K` in Chrome 131 for
  // the same 88,011, and hydration failed on that text. The peak must be plain arithmetic, the same in every engine.
  it("formats peaks the same in every engine: no ICU compact notation", () => {
    const peak = (peakVolumeUsd: number): string => formatPeak({ ...parsed.tokens[0]!, peakVolumeUsd });
    const cases: readonly (readonly [number, string])[] = [
      [88_011.40590359953, "$88K"],
      [8_396.45089226034, "$8.4K"],
      [1_370_085.3860464664, "$1.4M"],
      [950, "$950"],
      [999_960, "$1M"],
      [2_340_000_000, "$2.3B"],
    ];
    const realNumberFormat = Intl.NumberFormat;
    const notCalled = vi.fn(() => {
      throw new Error("Intl.NumberFormat formats differently on the server and in the browser");
    });
    vi.stubGlobal("Intl", { ...Intl, NumberFormat: notCalled });
    try {
      for (const [value, expected] of cases) expect(peak(value), String(value)).toBe(expected);
      expect(notCalled).not.toHaveBeenCalled();
    } finally {
      vi.stubGlobal("Intl", { ...Intl, NumberFormat: realNumberFormat });
      vi.unstubAllGlobals();
    }
  });

  it("every published peak renders as plain arithmetic in the page", () => {
    const { container } = render(<AutopsyPage />);
    const cells = [...container.querySelectorAll("tbody td")].map((cell) => cell.textContent);
    expect(cells).toContain("$88K");
    expect(cells).not.toContain("$88.0K");
  });

  it("the table's scroll box is keyboard reachable and the page has no motion of its own", () => {
    const { container } = render(<AutopsyPage />);
    const region = screen.getByRole("region", { name: "Token deaths table" });
    expect(region.getAttribute("tabindex")).toBe("0");
    // A flex child with overflow set shrinks and clips rows vertically; the box must keep its full height.
    expect(region.className).toContain("shrink-0");
    expect(container.innerHTML).not.toMatch(/animate-|transition-/);
  });
});
