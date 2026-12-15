// toMarkdown: the receipt as the document a person reads. Header, the deck's sections in order with a method tag each, the
// named amounts, the two dated tables, then the limits and the unmeasured figures in plain sentences. Every number printed here is a Report value or a
// view-model string, never a new figure: scripts/check-receipt-honesty.ts holds the file to that. The words come from
// lib/receipt/i18n.ts, one dictionary per locale; the figures are the same in every locale.
import { ATTRIBUTION_TEXT, ATTRIBUTION_URL } from "@/lib/content/attribution";
import { DEFAULT_LOCALE, receiptStrings, sectionLabel, type Locale, type ReceiptStrings } from "./i18n";
import type { Receipt, ReceiptAmount, ReceiptSection, ReceiptSeries } from "./types";

/** Renders the receipt. Pure and deterministic: the same receipt and locale always give the same bytes. */
export function toMarkdown(receipt: Receipt, locale: Locale = DEFAULT_LOCALE): string {
  const t = receiptStrings(locale);
  const blocks: string[] = [header(receipt, t), `## ${t.markdown.deckHeading}`, ...receipt.sections.map((s) => section(s, t))];
  if (receipt.amounts.length > 0) blocks.push(amountsTable(receipt.amounts, t));
  for (const s of receipt.series) blocks.push(seriesTable(s, t));
  blocks.push(limitsBlock(receipt, t));
  blocks.push(`${t.markdown.data}: [${ATTRIBUTION_TEXT}](${ATTRIBUTION_URL}). ${t.markdown.tradesThroughHelius}`);
  return `${blocks.join("\n\n")}\n`;
}

function header(r: Receipt, t: ReceiptStrings): string {
  const m = t.markdown;
  const lines = [
    `# ${m.title}`,
    "",
    `- ${m.wallet}: \`${r.address}\``,
    `- ${m.windowLabel}: ${m.window(r.window.from, r.window.to, periodOf(r, t))}`,
    `- ${m.generated}: ${r.generatedAt}`,
    `- ${m.coverage}: ${coverageLine(r, t)}`,
    `- ${m.format}`,
    "",
    `[${ATTRIBUTION_TEXT}](${ATTRIBUTION_URL})`,
  ];
  return lines.join("\n");
}

/**
 * The window's period: the deck's own label ("2026 so far") where the dictionary has none, else the dictionary's words for
 * the same fact, read from the receipt's own window and generation time (the deck's rule: the year is over once the report
 * was generated after December 31).
 */
function periodOf(r: Receipt, t: ReceiptStrings): string {
  if (t.period === null) return r.window.label;
  const year = r.window.from.slice(0, 4);
  const isYearOver = r.generatedAt.slice(0, 10) > `${year}-12-31`;
  return t.period(year, isYearOver);
}

function coverageLine(r: Receipt, t: ReceiptStrings): string {
  const m = t.markdown;
  const c = r.coverage;
  if (c === null) return m.coverageNotRecorded;
  const read = m.coverageRead(num(c.transactions, t.lang), num(c.tokensPriced, t.lang), num(c.tokensRequested, t.lang));
  const cut = r.window.truncatedAt === null ? m.historyComplete : m.historyCut(r.window.truncatedAt);
  const hasGaps = r.limits.length > 0 || (r.unmeasured ?? []).length > 0;
  const gaps = hasGaps ? m.gapsAtEnd : m.noGaps;
  return `${read}. ${cut} ${gaps}`;
}

function section(s: ReceiptSection, t: ReceiptStrings): string {
  const m = t.markdown;
  const lines = [`### ${sectionLabel(t, s.key, s.label)} · \`${s.key}\``, "", `**${s.headline}**. ${s.subline}`];
  if (s.hero !== null) {
    const unit = s.hero.unit === undefined ? "" : ` ${s.hero.unit}`;
    lines.push("", `**${s.hero.text}**${unit}: ${s.hero.tag}`);
  }
  if (s.emptyText !== null) lines.push("", `_${m.noData}: ${s.emptyText}_`);
  for (const p of s.punchlines) lines.push("", `> ${p}`);
  lines.push("", `_${m.method}: ${methodTag(s, t)}_`, "", `${m.source}: ${s.source}`);
  for (const note of s.provenance.notes) lines.push(`- ${note}`);
  return lines.join("\n");
}

/** The distinct cost-basis and pricing methods behind a screen, in drawer order. */
function methodTag(s: ReceiptSection, t: ReceiptStrings): string {
  const methods = [...new Set(s.provenance.entries.map((e) => e.method).filter((m): m is string => m !== undefined && m.length > 0))];
  const endpoints = s.provenance.entries.map((e) => `${e.source} \`${e.endpoint}\``);
  const methodText = methods.length === 0 ? t.markdown.asRead : methods.join("; ");
  return endpoints.length === 0 ? methodText : `${methodText} (${t.markdown.from} ${endpoints.join(", ")})`;
}

function amountsTable(amounts: readonly ReceiptAmount[], t: ReceiptStrings): string {
  const rows = amounts.map(
    (a) =>
      `| \`${a.path}\` | ${cell(a.label)} | ${cell(a.token ?? "")} | ${a.mint === undefined ? "" : `\`${a.mint}\``} | ${a.date ?? ""} | ${amountValue(a, t)} | ${t.units[a.unit]} |`,
  );
  return [`## ${t.markdown.amountsHeading}`, "", t.markdown.amountsHeader, "| --- | --- | --- | --- | --- | ---: | --- |", ...rows].join("\n");
}

function amountValue(a: ReceiptAmount, t: ReceiptStrings): string {
  if (a.unit !== "usd") return num(a.value, t.lang);
  const sign = a.value < 0 ? "-" : "";
  return `${sign}${t.usd(num(Math.abs(a.value), t.lang))}`;
}

function seriesTable(s: ReceiptSeries, t: ReceiptStrings): string {
  const rows = s.points.map(([date, value]) => `| ${date} | ${s.unit === "usd" ? t.usd(num(value, t.lang)) : num(value, t.lang)} |`);
  const from = `${t.markdown.field} \`${s.path}\`.`;
  return [`## ${s.label}`, "", from, "", `| ${t.markdown.date} | ${t.seriesValueHeader[s.unit]} |`, "| --- | ---: |", ...rows].join("\n");
}

/** The limits, then the figures the Report never holds, each tagged so a null never reads as zero. */
function limitsBlock(r: Receipt, t: ReceiptStrings): string {
  const heading = `## ${t.markdown.limitsHeading}`;
  const unmeasured = r.unmeasured ?? [];
  if (r.limits.length === 0 && unmeasured.length === 0) return `${heading}\n\n${t.markdown.limitsNone}`;
  const limitLines = r.limits.map((l) => `- ${l.text} (\`${l.code}\`)`);
  const unmeasuredLines = unmeasured.map((u) => `- ${u.text} (\`${u.path}\`, ${t.markdown.notMeasured})`);
  return [heading, "", ...limitLines, ...unmeasuredLines].join("\n");
}

/**
 * A Report number as printed: integers as is, others at 2 decimals (4 under 1, so a SOL fee does not read 0.00). Thousands
 * separators only, the locale's own (a comma in English, a narrow space in Spanish); the honesty check strips them and
 * compares against the Report value at the same precision.
 */
export function num(value: number, locale: Locale = DEFAULT_LOCALE): string {
  const decimals = Number.isInteger(value) ? 0 : decimalsFor(value);
  return receiptStrings(locale).formatNumber(value, decimals);
}

function decimalsFor(value: number): number {
  return Math.abs(value) < 1 ? 4 : 2;
}

function cell(text: string): string {
  return text.replaceAll("|", "\\|");
}
