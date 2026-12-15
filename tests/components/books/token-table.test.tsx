// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { TokenTable } from "@/components/books/TokenTable";
import { DESKTOP_HINT_CLASS } from "@/components/slides/TapHint";
import { BOOK_COLUMNS, type BookRow } from "@/lib/ledger/books";

afterEach(cleanup);

function row(symbol: string, mint: string, swaps: number): BookRow {
  return {
    mint,
    cells: BOOK_COLUMNS.map((field) => {
      if (field === "symbol") return { field, value: symbol, text: symbol };
      if (field === "swaps") return { field, value: swaps, text: String(swaps) };
      return { field, value: null, text: "—" };
    }),
  };
}

const ROWS: readonly BookRow[] = [row("MIHAO", "Mihao1111", 50), row("WIF", "Wif22222", 3)];

describe("TokenTable on a phone", () => {
  it("puts every keyboard hint behind the deck's desktop-only hint rule", () => {
    const { container } = render(<TokenTable rows={ROWS} initialSort="swaps" />);
    const hints = [...container.querySelectorAll('[data-hint="keys"]')];
    expect(hints.map((h) => h.textContent?.trim())).toEqual(["(press /)", "(press s)", "· j/k to move"]);
    for (const hint of hints) expect(hint.className).toBe(DESKTOP_HINT_CLASS);
  });

  it("keeps the plain labels outside the hints", () => {
    render(<TokenTable rows={ROWS} initialSort="swaps" />);
    expect(screen.getByRole("searchbox").closest("label")?.textContent).toMatch(/^Filter tokens/);
    expect(screen.getByRole("button").textContent).toMatch(/^Sorted by Swaps/);
  });
});

describe("TokenTable rows", () => {
  it("draw a solid focus outline, not just a background change (Tailwind 4 needs the style set back)", () => {
    const { container } = render(<TokenTable rows={ROWS} initialSort="swaps" />);
    const rows = container.querySelectorAll("tbody tr");
    expect(rows).toHaveLength(2);
    for (const tr of rows) {
      const classes = tr.className.split(/\s+/);
      expect(classes).toContain("focus-visible:outline-2");
      expect(classes).toContain("focus-visible:outline-solid");
      expect(classes).toContain("focus-visible:outline-ring");
    }
  });
});
