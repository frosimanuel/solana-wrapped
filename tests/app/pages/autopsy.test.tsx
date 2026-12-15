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
import { exclusionSentence } from "@/lib/autopsy/copy";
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
      "5 tokens were left out: 1 a demo wallet traded it after its death date; 3 placeholder tokens from our demo deck, not real; 1 still trading when the candles were saved.",
    );
    expect(document.body.textContent).toContain(exclusionSentence(parsed));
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
    expect(screen.getByRole("columnheader", { name: /Last \$100 day/ }).getAttribute("aria-sort")).toBe("descending");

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

  it("the table's scroll box is keyboard reachable and the page has no motion of its own", () => {
    const { container } = render(<AutopsyPage />);
    const region = screen.getByRole("region", { name: "Token deaths table" });
    expect(region.getAttribute("tabindex")).toBe("0");
    // A flex child with overflow set shrinks and clips rows vertically; the box must keep its full height.
    expect(region.className).toContain("shrink-0");
    expect(container.innerHTML).not.toMatch(/animate-|transition-/);
  });
});
