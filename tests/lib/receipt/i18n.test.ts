// The Spanish receipt is the English receipt in other words: same numbers, same dates, same ids, same JSON values. These
// tests read the rendered pair (receipt.md text and receipt.json as serialized), never the page DOM.
import { describe, expect, it } from "vitest";
import { SLIDE_KEYS } from "@/lib/content/types";
import { buildReceipt } from "@/lib/receipt/build";
import { checkLimitSentences, checkMarkdownNumbers, checkTraceability, tokensOf, type Tokens } from "@/lib/receipt/honesty";
import { DEFAULT_LOCALE, localeOf, receiptStrings, type Locale } from "@/lib/receipt/i18n";
import { num, toMarkdown } from "@/lib/receipt/markdown";
import { buildPrompt } from "@/lib/receipt/prompt";
import type { Report } from "@/lib/report/types";
import { loadReport, MIHAO, WALLETS } from "./fixtures";

interface Pair {
  readonly md: string;
  readonly json: unknown;
}

function render(report: Report, locale: Locale): Pair {
  const receipt = buildReceipt(report, report.generatedAt, locale);
  return { md: toMarkdown(receipt, locale), json: JSON.parse(JSON.stringify(receipt, null, 2)) as unknown };
}

/** The receipt.json with its only localized strings removed: amount labels, series labels, limit sentences. */
function withoutWords(json: unknown): unknown {
  const r = json as { amounts: Record<string, unknown>[]; series: Record<string, unknown>[]; limits: Record<string, unknown>[]; unmeasured?: Record<string, unknown>[] };
  const words = { amounts: r.amounts.map(without("label")), series: r.series.map(without("label")), limits: r.limits.map(without("text")) };
  return r.unmeasured === undefined ? { ...r, ...words } : { ...r, ...words, unmeasured: r.unmeasured.map(without("text")) };
}

function without(key: string): (row: Record<string, unknown>) => Record<string, unknown> {
  return (row) => Object.fromEntries(Object.entries(row).filter(([k]) => k !== key));
}

function figures(md: string): Tokens {
  return tokensOf(md);
}

function withCoverage(report: Report, patch: Partial<NonNullable<Report["coverage"]>>): Report {
  if (report.coverage === undefined) throw new Error("fixture has no coverage");
  return { ...report, coverage: { ...report.coverage, ...patch } };
}

describe("numbers never change between locales", () => {
  it.each(WALLETS)("%s: receipt.md carries the same numbers, dates and ids, in the same order", (address) => {
    const report = loadReport(address);
    const en = figures(render(report, "en").md);
    const es = figures(render(report, "es").md);
    expect(en.numbers.length).toBeGreaterThan(50);
    expect(es.numbers).toEqual(en.numbers);
    expect(es.dates).toEqual(en.dates);
    expect(es.ids).toEqual(en.ids);
  });

  it.each(WALLETS)("%s: receipt.json is identical once the words are taken out", (address) => {
    const report = loadReport(address);
    expect(withoutWords(render(report, "es").json)).toEqual(withoutWords(render(report, "en").json));
  });

  it.each(WALLETS)("%s: every limit sentence keeps its numbers, both flags forced on", (address) => {
    const report = withCoverage(loadReport(address), { truncated: true, pricingBudgetHit: true });
    const en = buildReceipt(report, report.generatedAt, "en").limits;
    const es = buildReceipt(report, report.generatedAt, "es").limits;
    expect(es.map((l) => l.code)).toEqual(en.map((l) => l.code));
    es.forEach((l, i) => expect(tokensOf(l.text).numbers).toEqual(tokensOf(en[i]?.text ?? "").numbers));
  });

  it("a receipt made before coverage was recorded says so in both, with the same figures", () => {
    const report = { ...loadReport(MIHAO), coverage: undefined };
    const en = render(report, "en");
    const es = render(report, "es");
    expect(es.md).toContain("no quedó registrada para este reporte.");
    expect(figures(es.md)).toEqual(figures(en.md));
  });

  it("catches a changed digit (the comparison is not vacuous)", () => {
    const report = loadReport(MIHAO);
    const en = figures(render(report, "en").md);
    const tampered = render(report, "es").md.replace("60 de 161", "61 de 161");
    expect(figures(tampered).numbers).not.toEqual(en.numbers);
  });
});

describe("the Spanish receipt passes the honesty gate on its own", () => {
  it.each(WALLETS)("%s: (a) every number is a Report value, (d) the deck's text is copied verbatim", (address) => {
    const report = loadReport(address);
    const receipt = buildReceipt(report, report.generatedAt, "es");
    expect(checkMarkdownNumbers(toMarkdown(receipt, "es"), report)).toEqual([]);
    expect(checkTraceability(receipt, report)).toEqual([]);
  });

  it.each(WALLETS)("%s: (b) a cut history and a spent pricing budget are plain sentences", (address) => {
    const report = withCoverage(loadReport(address), { truncated: true, pricingBudgetHit: true });
    const receipt = buildReceipt(report, report.generatedAt, "es");
    expect(checkLimitSentences(receipt, toMarkdown(receipt, "es"))).toEqual([]);
  });
});

describe("Spanish number format", () => {
  it("keeps the digits and the decimal point, and splits thousands with a narrow no-break space", () => {
    expect(num(68315.47619908296, "es")).toBe("68 315.48");
    expect(num(0.00012345, "es")).toBe("0.0001");
    expect(num(5000, "es")).toBe("5 000");
    expect(num(999, "es")).toBe("999");
  });

  it("reads a narrow space as a thousands separator, the way it reads a comma", () => {
    expect(tokensOf("US$68 315.48 y 5 000").numbers).toEqual(["68315.48", "5000"]);
  });

  // The receipt's own rows only: the deck's prose ("**$68,315**: moved in trades") is copied verbatim in English.
  it("writes dollars as US$ and never prints a comma inside a number in the receipt's tables", () => {
    const rows = render(loadReport(MIHAO), "es")
      .md.split("\n")
      .filter((line) => /^\| (`|\d{4}-)/.test(line))
      .join("\n");
    expect(rows.split("\n").length).toBeGreaterThan(200);
    expect(rows).toMatch(/US\$\d/);
    expect(rows).not.toMatch(/(?<!US)\$\d/);
    expect(rows).not.toMatch(/\d,\d/);
  });
});

describe("locale switch", () => {
  it("defaults to English: no locale, or anything but es, renders the receipt as it was", () => {
    const report = loadReport(MIHAO);
    const receipt = buildReceipt(report, report.generatedAt);
    expect(JSON.stringify(buildReceipt(report, report.generatedAt, "en"))).toBe(JSON.stringify(receipt));
    expect(toMarkdown(receipt, "en")).toBe(toMarkdown(receipt));
    expect(buildPrompt(receipt, "en")).toBe(buildPrompt(receipt));
    expect(DEFAULT_LOCALE).toBe("en");
    expect(localeOf(undefined)).toBe("en");
    expect(localeOf("fr")).toBe("en");
    expect(localeOf(["es", "es"])).toBe("en");
    expect(localeOf("es")).toBe("es");
  });

  it("the Spanish prompt asks in Spanish and carries the Spanish receipt", () => {
    const report = loadReport(MIHAO);
    const receipt = buildReceipt(report, report.generatedAt, "es");
    const prompt = buildPrompt(receipt, "es");
    expect(prompt.startsWith("Respondé solo a partir de este recibo.")).toBe(true);
    expect(prompt).toContain("6. Mirando solo este recibo");
    expect(prompt.endsWith(toMarkdown(receipt, "es"))).toBe(true);
  });

  it("names every screen in Spanish and keeps the receipt vocabulary", () => {
    const es = receiptStrings("es");
    for (const key of SLIDE_KEYS) expect(es.sectionLabels[key], key).toBeTruthy();
    const md = render(loadReport(MIHAO), "es").md;
    expect(md).toContain("# Recibo de Solana Wrapped");
    expect(md).toContain("- Cobertura: ");
    expect(md).toContain("- Ventana: ");
    expect(es.page.title).toBe("Tu año, con recibos.");
  });

  it("the attribution stays the shared constant in both locales", () => {
    const report = loadReport(MIHAO);
    const en = render(report, "en").md;
    const es = render(report, "es").md;
    const attribution = /\[Powered by CoinGecko API\]\(https:\/\/www\.coingecko\.com[^)]*\)/g;
    expect(es.match(attribution)).toEqual(en.match(attribution));
  });
});
