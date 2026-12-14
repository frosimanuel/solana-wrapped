// toMarkdown: the receipt as the document a person reads. Header, the deck's sections in order with a method tag each, the
// named amounts, the two dated tables, then the limits in plain sentences. Every number printed here is a Report value or a
// view-model string, never a new figure: scripts/check-receipt-honesty.ts holds the file to that.
import { ATTRIBUTION_TEXT, ATTRIBUTION_URL } from "@/lib/content/attribution";
import type { Receipt, ReceiptAmount, ReceiptSection, ReceiptSeries, ReceiptUnit } from "./types";

const UNIT_WORDS: Readonly<Record<ReceiptUnit, string>> = {
  usd: "USD",
  sol: "SOL",
  count: "count",
  days: "days",
  multiple: "times",
  share: "share",
  pct: "percent",
};

const SERIES_VALUE_HEADER: Readonly<Record<ReceiptSeries["unit"], string>> = { swaps: "Swaps", usd: "USD" };

/** Renders the receipt. Pure and deterministic: the same receipt always gives the same bytes. */
export function toMarkdown(receipt: Receipt): string {
  const blocks: string[] = [header(receipt), "## The deck, screen by screen", ...receipt.sections.map(section)];
  if (receipt.amounts.length > 0) blocks.push(amountsTable(receipt.amounts));
  for (const s of receipt.series) blocks.push(seriesTable(s));
  blocks.push(limitsBlock(receipt));
  blocks.push(`Data: [${ATTRIBUTION_TEXT}](${ATTRIBUTION_URL}). Trades read from Solana through Helius.`);
  return `${blocks.join("\n\n")}\n`;
}

function header(r: Receipt): string {
  const lines = [
    "# Solana Wrapped receipt",
    "",
    `- Wallet: \`${r.address}\``,
    `- Window: ${r.window.from} to ${r.window.to}, UTC (${r.window.label})`,
    `- Report generated: ${r.generatedAt}`,
    `- Coverage: ${coverageLine(r)}`,
    "- Format: receipt v1. Every amount below names the field it comes from.",
    "",
    `[${ATTRIBUTION_TEXT}](${ATTRIBUTION_URL})`,
  ];
  return lines.join("\n");
}

function coverageLine(r: Receipt): string {
  const c = r.coverage;
  if (c === null) return "not recorded for this report.";
  const read = `${num(c.transactions)} transactions read, ${num(c.tokensPriced)} of ${num(c.tokensRequested)} tokens priced`;
  const cut = r.window.truncatedAt === null ? "History complete for the window." : `History cut on ${r.window.truncatedAt}.`;
  const gaps = r.limits.length === 0 ? "No gaps recorded." : "Gaps are listed at the end.";
  return `${read}. ${cut} ${gaps}`;
}

function section(s: ReceiptSection): string {
  const lines = [`### ${s.label} · \`${s.key}\``, "", `**${s.headline}**. ${s.subline}`];
  if (s.hero !== null) {
    const unit = s.hero.unit === undefined ? "" : ` ${s.hero.unit}`;
    lines.push("", `**${s.hero.text}**${unit}: ${s.hero.tag}`);
  }
  if (s.emptyText !== null) lines.push("", `_No data: ${s.emptyText}_`);
  for (const p of s.punchlines) lines.push("", `> ${p}`);
  lines.push("", `_Method: ${methodTag(s)}_`, "", `Source: ${s.source}`);
  for (const note of s.provenance.notes) lines.push(`- ${note}`);
  return lines.join("\n");
}

/** The distinct cost-basis and pricing methods behind a screen, in drawer order. */
function methodTag(s: ReceiptSection): string {
  const methods = [...new Set(s.provenance.entries.map((e) => e.method).filter((m): m is string => m !== undefined && m.length > 0))];
  const endpoints = s.provenance.entries.map((e) => `${e.source} \`${e.endpoint}\``);
  const methodText = methods.length === 0 ? "as read, no pricing" : methods.join("; ");
  return endpoints.length === 0 ? methodText : `${methodText} (from ${endpoints.join(", ")})`;
}

function amountsTable(amounts: readonly ReceiptAmount[]): string {
  const rows = amounts.map((a) => `| \`${a.path}\` | ${cell(a.label)} | ${cell(a.token ?? "")} | ${a.mint === undefined ? "" : `\`${a.mint}\``} | ${a.date ?? ""} | ${amountValue(a)} | ${UNIT_WORDS[a.unit]} |`);
  return ["## Amounts", "", "| Field | What | Token | Mint | Date | Value | Unit |", "| --- | --- | --- | --- | --- | ---: | --- |", ...rows].join("\n");
}

function amountValue(a: ReceiptAmount): string {
  if (a.unit !== "usd") return num(a.value);
  const sign = a.value < 0 ? "-" : "";
  return `${sign}$${num(Math.abs(a.value))}`;
}

function seriesTable(s: ReceiptSeries): string {
  const rows = s.points.map(([date, value]) => `| ${date} | ${s.unit === "usd" ? `$${num(value)}` : num(value)} |`);
  const from = `Field \`${s.path}\`.`;
  return [`## ${s.label}`, "", from, "", `| Date | ${SERIES_VALUE_HEADER[s.unit]} |`, "| --- | ---: |", ...rows].join("\n");
}

function limitsBlock(r: Receipt): string {
  if (r.limits.length === 0) return "## What this receipt does not cover\n\nNo gaps were recorded for this report.";
  return ["## What this receipt does not cover", "", ...r.limits.map((l) => `- ${l.text} (\`${l.code}\`)`)].join("\n");
}

/**
 * A Report number as printed: integers as is, others at 2 decimals (4 under 1, so a SOL fee does not read 0.00). Thousands
 * separators only; the honesty check strips them and compares against the Report value at the same precision.
 */
export function num(value: number): string {
  const decimals = Number.isInteger(value) ? 0 : decimalsFor(value);
  return value.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
}

function decimalsFor(value: number): number {
  return Math.abs(value) < 1 ? 4 : 2;
}

function cell(text: string): string {
  return text.replaceAll("|", "\\|");
}
