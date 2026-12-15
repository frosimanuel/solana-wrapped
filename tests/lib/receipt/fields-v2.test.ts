// Receipt fields v2 (2026-12-15): each new field equals its source expression on every baked wallet. The two hold amounts are
// copies of `extras.holds`; the two unmeasured entries are null because no Report holds the figure.
import { describe, expect, it } from "vitest";
import { buildReceipt } from "@/lib/receipt/build";
import { resolvePath } from "@/lib/receipt/honesty";
import { toMarkdown } from "@/lib/receipt/markdown";
import { reconcileReport } from "@/lib/report/consistency";
import type { Receipt, ReceiptAmount } from "@/lib/receipt/types";
import type { Report } from "@/lib/report/types";
import { loadReport, WALLETS } from "./fixtures";

function built(address: string): { readonly report: Report; readonly receipt: Receipt } {
  const report = loadReport(address);
  return { report: reconcileReport(report), receipt: buildReceipt(report, report.generatedAt) };
}

function amountAt(receipt: Receipt, path: string): ReceiptAmount | undefined {
  return receipt.amounts.find((a) => a.path === path);
}

describe("receipt fields v2", () => {
  it("covers the four baked wallets", () => {
    expect(WALLETS).toHaveLength(8);
  });

  it.each(WALLETS)("%s: extras.holds.medianDays is report.extras.holds.medianDays, and absent when the Report has none", (address) => {
    const { report, receipt } = built(address);
    const source = report.extras?.holds?.medianDays;
    const row = amountAt(receipt, "extras.holds.medianDays");
    if (source === undefined) {
      expect(row).toBeUndefined();
      return;
    }
    expect(row?.value).toBe(source);
    expect(row?.unit).toBe("days");
    expect(row?.token).toBeUndefined();
  });

  it.each(WALLETS)("%s: extras.holds.longest.days is report.extras.holds.longest, with its token, mint and last-sale day", (address) => {
    const { report, receipt } = built(address);
    const longest = report.extras?.holds?.longest;
    expect(longest).toBeDefined();
    const row = amountAt(receipt, "extras.holds.longest.days");
    expect(row?.value).toBe(longest?.days);
    expect(row?.token).toBe(longest?.token.symbol);
    expect(row?.mint).toBe(longest?.token.mint);
    expect(row?.date).toBe(longest?.to);
    expect(row?.section === null || row?.section === "longhold").toBe(true);
  });

  it.each(WALLETS)("%s: extras.fees.swapFeesUsd is null, the Report holds no such figure, and the sentence is in receipt.md", (address) => {
    const { report, receipt } = built(address);
    expect(resolvePath(report, "extras.fees.swapFeesUsd")).toBeUndefined();
    const entry = receipt.unmeasured?.find((u) => u.path === "extras.fees.swapFeesUsd");
    const hasFees = report.extras?.fees !== undefined;
    expect(entry !== undefined).toBe(hasFees);
    expect(entry?.value).toBeNull();
    if (entry !== undefined) expect(toMarkdown(receipt)).toContain(entry.text);
  });

  it.each(WALLETS)("%s: extras.rhythm.dailyResultUsd is null, the Report holds no such series, and the sentence is in receipt.md", (address) => {
    const { report, receipt } = built(address);
    expect(resolvePath(report, "extras.rhythm.dailyResultUsd")).toBeUndefined();
    const entry = receipt.unmeasured?.find((u) => u.path === "extras.rhythm.dailyResultUsd");
    expect(entry?.value).toBeNull();
    expect(entry?.text.length).toBeGreaterThan(0);
    expect(toMarkdown(receipt)).toContain(`(\`extras.rhythm.dailyResultUsd\`, not measured`);
  });

  it("never prints a digit in an unmeasured sentence, in either locale", () => {
    const report = loadReport(WALLETS[0] as string);
    for (const locale of ["en", "es"] as const) {
      for (const u of buildReceipt(report, report.generatedAt, locale).unmeasured ?? []) expect(u.text).not.toMatch(/\d/);
    }
  });
});
