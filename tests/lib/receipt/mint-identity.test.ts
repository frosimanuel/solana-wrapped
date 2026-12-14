// Token amount rows carry the mint, the token's identity. A symbol is display only: 28K7's baked report trades two
// different tokens both called TARD, and a reader joining rows by symbol would merge them.
import { describe, expect, it } from "vitest";
import { buildReceipt } from "@/lib/receipt/build";
import { checkMarkdownNumbers, checkTraceability } from "@/lib/receipt/honesty";
import { toMarkdown } from "@/lib/receipt/markdown";
import type { Receipt } from "@/lib/receipt/types";
import type { Report } from "@/lib/report/types";
import { WALLETS, loadReport } from "./fixtures";

const W28K7 = "28K7hJPL1KQx1ioTa2tUwA5Kzie9C5dCkFTDTuMYRV8K";
const TARD_WIN = "EB8ydYC1NEML9UvYEBygkoCYi7nHxtjZMghU3e2Rpump";
const TARD_TOP = "8GXBqD2nmJzXnTVJA6UiMjHSBsU5hRXiuyMzEEespump";

function receiptOf(report: Report): Receipt {
  return buildReceipt(report, report.generatedAt);
}

function mintsBySymbol(receipt: Receipt, symbol: string): Set<string | undefined> {
  return new Set(receipt.amounts.filter((a) => a.token === symbol).map((a) => a.mint));
}

describe("same-symbol tokens stay distinct (28K7: two TARD)", () => {
  const report = loadReport(W28K7);
  const receipt = receiptOf(report);

  it("the fixture really holds two different TARD mints", () => {
    expect(report.extras?.win?.token).toEqual(expect.objectContaining({ symbol: "TARD", mint: TARD_WIN }));
    expect(report.extras?.topTokens?.[4]?.token).toEqual(expect.objectContaining({ symbol: "TARD", mint: TARD_TOP }));
  });

  it("JSON: each TARD row carries its own row's mint", () => {
    expect(mintsBySymbol(receipt, "TARD")).toEqual(new Set([TARD_WIN, TARD_TOP]));
    const byPath = Object.fromEntries(receipt.amounts.filter((a) => a.token === "TARD").map((a) => [a.path, a.mint]));
    expect(byPath).toEqual({
      "extras.win.profitUsd": TARD_WIN,
      "extras.win.multiple": TARD_WIN,
      "extras.win.holdDays": TARD_WIN,
      "extras.counterfactuals[1].savedUsd": TARD_WIN,
      "extras.counterfactuals[1].dropPct": TARD_WIN,
      "extras.topTokens[4].swaps": TARD_TOP,
      "extras.topTokens[4].volumeUsd": TARD_TOP,
    });
  });

  it("markdown: the amounts table prints the mint on every TARD row", () => {
    const rows = toMarkdown(receipt)
      .split("\n")
      .filter((l) => l.startsWith("| `") && l.includes("| TARD |"));
    expect(rows).toHaveLength(7);
    expect(rows.filter((l) => l.includes(`\`${TARD_WIN}\``))).toHaveLength(5);
    expect(rows.filter((l) => l.includes(`\`${TARD_TOP}\``))).toHaveLength(2);
    expect(checkMarkdownNumbers(toMarkdown(receipt), report)).toEqual([]);
  });

  it("the honesty check passes, and catches a row that carries the other TARD's mint", () => {
    expect(checkTraceability(receipt, report)).toEqual([]);
    const swapped: Receipt = {
      ...receipt,
      amounts: receipt.amounts.map((a) => (a.path === "extras.topTokens[4].swaps" ? { ...a, mint: TARD_WIN } : a)),
    };
    expect(checkTraceability(swapped, report)).toEqual([
      `amount extras.topTokens[4].swaps carries mint ${TARD_WIN}, but the Report row's mint is ${TARD_TOP}`,
    ]);
  });

  it("the honesty check catches a token row that drops its mint", () => {
    const dropped: Receipt = {
      ...receipt,
      amounts: receipt.amounts.map((a) => {
        if (a.path !== "extras.win.profitUsd") return a;
        const withoutMint = { ...a };
        delete withoutMint.mint;
        return withoutMint;
      }),
    };
    expect(checkTraceability(dropped, report)).toEqual([
      `amount extras.win.profitUsd names token "TARD" without its mint ${TARD_WIN}`,
    ]);
  });
});

describe("every baked wallet", () => {
  it.each(WALLETS)("%s: every token row has a mint, and every mint is that row's own", (address) => {
    const report = loadReport(address);
    const receipt = receiptOf(report);
    const tokenRows = receipt.amounts.filter((a) => a.token !== undefined);
    expect(tokenRows.length).toBeGreaterThan(0);
    expect(tokenRows.filter((a) => a.mint === undefined).map((a) => a.path)).toEqual([]);
    expect(receipt.amounts.filter((a) => a.token === undefined && a.mint !== undefined).map((a) => a.path)).toEqual([]);
    expect(checkTraceability(receipt, report)).toEqual([]);
  });
});
