import { describe, expect, it } from "vitest";
import { ATTRIBUTION_TEXT, ATTRIBUTION_URL } from "@/lib/content/attribution";
import { buildReceipt } from "@/lib/receipt/build";
import { num, toMarkdown } from "@/lib/receipt/markdown";
import { buildPrompt, PROMPT_PREAMBLE, PROMPT_QUESTIONS } from "@/lib/receipt/prompt";
import { loadReport, MIHAO, WALLETS } from "./fixtures";

function mihaoMarkdown(): string {
  const report = loadReport(MIHAO);
  return toMarkdown(buildReceipt(report, report.generatedAt));
}

describe("toMarkdown", () => {
  it.each(WALLETS)("%s: byte-stable", (address) => {
    const report = loadReport(address);
    expect(toMarkdown(buildReceipt(structuredClone(report), report.generatedAt))).toBe(toMarkdown(buildReceipt(report, report.generatedAt)));
  });

  it("header, sections in deck order, amounts, the two dated tables, then the limits", () => {
    const md = mihaoMarkdown();
    const order = ["# Solana Wrapped receipt", "## The deck, screen by screen", "## Amounts", "## Days you traded", "## SOL price in USD", "## What this receipt does not cover"];
    const positions = order.map((h) => md.indexOf(h));
    expect(positions.every((p) => p >= 0)).toBe(true);
    expect([...positions].sort((a, b) => a - b)).toEqual(positions);
    expect(md).toContain(`- Wallet: \`${MIHAO}\``);
    expect(md).toContain("- Window: 2026-01-01 to 2026-11-13, UTC");
  });

  it("every section carries a method tag", () => {
    const md = mihaoMarkdown();
    const sections = md.split("\n### ").slice(1);
    expect(sections.length).toBeGreaterThan(0);
    for (const s of sections) expect(s).toMatch(/\n_Method: .+_\n/);
  });

  it("credits CoinGecko with the one attribution constant, linked", () => {
    expect(mihaoMarkdown()).toContain(`[${ATTRIBUTION_TEXT}](${ATTRIBUTION_URL})`);
  });

  it("prints Report numbers at a fixed precision", () => {
    expect(num(640)).toBe("640");
    expect(num(68315.47619908296)).toBe("68,315.48");
    expect(num(0.01234)).toBe("0.0123");
    expect(num(-12.5)).toBe("-12.50");
  });
});

describe("buildPrompt", () => {
  it("starts with the exact preamble, asks the six questions, then carries the receipt", () => {
    const report = loadReport(MIHAO);
    const receipt = buildReceipt(report, report.generatedAt);
    const prompt = buildPrompt(receipt);
    expect(PROMPT_PREAMBLE).toBe(
      "Answer only from this receipt. Cite the field name for every number. If the receipt does not answer a question, say so and name what is missing.",
    );
    expect(prompt.startsWith(PROMPT_PREAMBLE)).toBe(true);
    expect(PROMPT_QUESTIONS).toHaveLength(6);
    PROMPT_QUESTIONS.forEach((q, i) => expect(prompt).toContain(`${i + 1}. ${q}`));
    expect(prompt.endsWith(toMarkdown(receipt))).toBe(true);
  });
});
