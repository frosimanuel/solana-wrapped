/**
 * pnpm ledger:check — honesty check for the second surface ("your books" and the ledger export).
 *
 * For every baked demo report (fixtures/report/<address>.json) and one synthetic pricing-ledger seed:
 *   1. the ledger validates against the v1 schema and carries the Report's coverage block verbatim;
 *   2. the export (the JSON the ledger.json route sends) round-trips to the same ledger and carries coverage;
 *   3. the books screen, rendered by the same component the page uses, shows no number that is not a ledger field:
 *      every table cell matches its ledger field's value and formatting, every footer fact matches its ledger path,
 *      and once the tagged elements are removed no digit is left on the screen;
 *   4. no cell is a bare dash (a missing value says why), every position is on screen at least once, and a ledger built
 *      from the report alone shows none of the money columns it cannot compute and says so in its limits sentence.
 * Zero provider calls and zero cache access: everything is pure. Exit 1 on any failure.
 */
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { isDeepStrictEqual } from "node:util";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { BooksView } from "@/components/books/BooksView";
import { bookCell, EMPTY_CELL, footerFacts, limitsNote, MONEY_FIELDS, type BookField } from "@/lib/ledger/books";
import { buildLedger } from "@/lib/ledger/build";
import { buildLedgerSeed } from "@/lib/ledger/seed";
import { ledgerSchema, type Ledger } from "@/lib/ledger/types";
import type { DailySeries, Ledger as PricingLedger, TokenPnl } from "@/lib/report/pricing/types";
import { reportSchema, type Report } from "@/lib/report/types";

const FIXTURE_DIR = path.resolve(process.cwd(), "fixtures/report");
const BAKED = /^[1-9A-HJ-NP-Za-km-z]{32,44}\.json$/;

function decode(text: string): string {
  return text
    .replace(/&#x27;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");
}

function resolvePath(ledger: Ledger, dotted: string): unknown {
  let node: unknown = ledger;
  for (const key of dotted.split(".")) {
    if (node === null || typeof node !== "object") return undefined;
    node = (node as Record<string, unknown>)[key];
  }
  return node;
}

/** Expected text of every tagged non-table element, by ledger path. */
function expectedTexts(ledger: Ledger): Map<string, string> {
  const out = new Map<string, string>([
    ["address", `${ledger.address.slice(0, 4)}…${ledger.address.slice(-4)}`],
    ["year", String(ledger.year)],
  ]);
  for (const f of footerFacts(ledger)) out.set(f.path, f.text);
  return out;
}

/** Problems with the rendered books screen for this ledger; empty when honest. */
export function checkRenderedBooks(ledger: Ledger, html: string): string[] {
  const problems: string[] = [];
  const byMint = new Map(ledger.positions.map((p) => [p.mint, p]));
  let rest = html;

  const rowRe = /<tr[^>]*data-mint="([^"]+)"[^>]*>([\s\S]*?)<\/tr>/g;
  const mintsSeen = new Set<string>();
  for (const row of html.matchAll(rowRe)) {
    const mint = row[1] ?? "";
    mintsSeen.add(mint);
    const position = byMint.get(mint);
    if (position === undefined) {
      problems.push(`row for ${mint} has no ledger position`);
      continue;
    }
    const cellRe = /<td[^>]*data-field="([^"]+)"[^>]*data-value="([^"]*)"[^>]*>([\s\S]*?)<\/td>/g;
    for (const cell of (row[2] ?? "").matchAll(cellRe)) {
      const field = cell[1] ?? "";
      const value = decode(cell[2] ?? "");
      const text = decode(cell[3] ?? "");
      const raw = (position as Record<string, unknown>)[field];
      if (raw === undefined) problems.push(`${mint}: cell "${field}" is not a ledger field`);
      const rawText = raw === null || raw === undefined ? "" : String(raw);
      if (rawText !== value) problems.push(`${mint}.${field}: rendered value ${value} != ledger ${rawText}`);
      const want = raw === undefined ? undefined : bookCell(position, field as BookField).text;
      if (want !== text) problems.push(`${mint}.${field}: rendered text "${text}" != "${want ?? "?"}"`);
      if (text.trim() === EMPTY_CELL) problems.push(`${mint}.${field}: bare dash instead of a reason`);
      if (ledger.source === "report" && MONEY_FIELDS.has(field as BookField)) {
        problems.push(`${mint}.${field}: a report-only ledger cannot compute this column, so it must not be on screen`);
      }
    }
    rest = rest.replace(row[0], "");
  }
  for (const p of ledger.positions) if (!mintsSeen.has(p.mint)) problems.push(`position ${p.mint} is not on screen`);

  const limits = limitsNote(ledger);
  const limitsRe = /<p[^>]*data-slot="books-limits"[^>]*>([\s\S]*?)<\/p>/;
  const limitsShown = html.match(limitsRe);
  if (limits !== null && decode(limitsShown?.[1] ?? "") !== limits) problems.push("report-only ledger: the limits sentence is missing or changed");
  if (limits === null && limitsShown !== null) problems.push("full ledger: shows a limits sentence it does not need");

  const texts = expectedTexts(ledger);
  const tagRe = /<span[^>]*data-path="([^"]+)"[^>]*data-value="([^"]*)"[^>]*>([\s\S]*?)<\/span>|<span[^>]*data-path="([^"]+)"[^>]*>([\s\S]*?)<\/span>/g;
  for (const tag of html.matchAll(tagRe)) {
    const p = tag[1] ?? tag[4] ?? "";
    const text = decode(tag[3] ?? tag[5] ?? "");
    const resolved = resolvePath(ledger, p);
    if (resolved === undefined) problems.push(`footer path "${p}" is not a ledger field`);
    if (tag[2] !== undefined && decode(tag[2]) !== String(resolved)) problems.push(`${p}: rendered value ${tag[2]} != ledger ${String(resolved)}`);
    if (texts.get(p) !== text) problems.push(`${p}: rendered text "${text}" != "${texts.get(p) ?? "?"}"`);
    rest = rest.replace(tag[0], "");
  }

  const visible = decode(
    rest
      .replace(/<script[\s\S]*?<\/script>/g, "")
      .replace(/<style[\s\S]*?<\/style>/g, "")
      .replace(/<[^>]+>/g, " "),
  );
  const stray = visible.match(/[^\s]*\d[^\s]*/g);
  if (stray !== null) problems.push(`untagged numbers on screen: ${stray.slice(0, 8).join(", ")}`);
  return problems;
}

/** Problems with a ledger and its export against its report; empty when honest. */
export function checkLedgerAndExport(ledger: Ledger, report: Report): string[] {
  const problems: string[] = [];
  const parsed = ledgerSchema.safeParse(ledger);
  if (!parsed.success) problems.push(`ledger fails the v1 schema: ${parsed.error.issues[0]?.message ?? ""}`);
  if (ledger.coverage === null) problems.push("ledger has no coverage block");
  if (!isDeepStrictEqual(ledger.coverage, report.coverage ?? null)) problems.push("ledger coverage differs from the report's");
  const exported: unknown = JSON.parse(JSON.stringify(ledger));
  const exportParsed = ledgerSchema.safeParse(exported);
  if (!exportParsed.success) problems.push("export fails the v1 schema");
  if (exported === null || typeof exported !== "object" || !("coverage" in exported) || (exported as { coverage: unknown }).coverage === null) {
    problems.push("export carries no coverage block");
  }
  if (exportParsed.success && !isDeepStrictEqual(exportParsed.data, parsed.success ? parsed.data : null)) problems.push("export differs from the ledger");
  return problems;
}

function syntheticSeeded(report: Report): Ledger {
  const mint = "SynthA11111111111111111111111111111111111111";
  const t0 = Date.parse("2026-03-01T12:00:00Z") / 1000;
  const token: TokenPnl = {
    mint,
    realizedUsd: 40,
    unrealizedUsd: 15,
    qty: 50,
    unknownQty: 0,
    avgCostUsd: 1,
    buys: 1,
    sells: 1,
    tradedUsd: 190,
    realizations: [],
    openingOnly: false,
    dust: false,
    valuedAt: "candle",
    currentPriceUsd: 1.3,
    holdingValueUsd: 65,
  };
  const pricing: Pick<PricingLedger, "perToken" | "buys" | "sells"> = {
    perToken: new Map([[mint, token]]),
    buys: [{ mint, signature: "b1", blockTime: t0, qty: 100, unitPriceUsd: 1, costUsd: 100 }],
    sells: [{ mint, signature: "s1", blockTime: t0 + 86_400, qty: 50, unitPriceUsd: 1.8, proceedsUsd: 90 }],
  };
  const sol: DailySeries = {
    mint: "So11111111111111111111111111111111111111112",
    denomination: "usd",
    candles: new Map([
      ["2026-03-01", { day: "2026-03-01", close: 100, volumeUsd: null }],
      ["2026-03-02", { day: "2026-03-02", close: 110, volumeUsd: null }],
    ]),
    origin: "coins/market_chart/range",
    endpoint: "coins/solana/market_chart/range",
    coingeckoCoinId: "solana",
  };
  const seed = buildLedgerSeed({
    ledger: pricing,
    events: [
      { blockTime: t0, mints: [mint], isSwap: true },
      { blockTime: t0 + 86_400, mints: [mint], isSwap: true },
    ],
    graveyard: [],
    sol,
    asOfDay: "2026-03-02",
    dollars: new Set(),
  });
  return buildLedger(report, { seed, symbols: { [mint]: "SYNTH" } });
}

function main(): void {
  const files = readdirSync(FIXTURE_DIR).filter((f) => BAKED.test(f)).sort();
  let failures = 0;
  let firstReport: Report | null = null;
  const run = (label: string, ledger: Ledger, report: Report): void => {
    const html = renderToStaticMarkup(createElement(BooksView, { ledger }));
    const problems = [...checkLedgerAndExport(ledger, report), ...checkRenderedBooks(ledger, html)];
    const status = problems.length === 0 ? "PASS" : "FAIL";
    console.log(`${status} ${label}: ${ledger.positions.length} positions, ${ledger.dailyRows.length} daily rows, source ${ledger.source}`);
    for (const p of problems) console.log(`  - ${p}`);
    if (problems.length > 0) failures += 1;
  };
  for (const file of files) {
    const report = reportSchema.parse(JSON.parse(readFileSync(path.join(FIXTURE_DIR, file), "utf8")));
    firstReport ??= report;
    run(file.replace(/\.json$/, ""), buildLedger(report), report);
  }
  if (files.length !== 4) {
    console.log(`FAIL expected 4 baked fixtures, found ${files.length}`);
    failures += 1;
  }
  if (firstReport !== null) run("synthetic pricing-ledger seed", syntheticSeeded(firstReport), firstReport);
  console.log(failures === 0 ? "ledger:check PASS" : `ledger:check FAIL (${failures})`);
  process.exit(failures === 0 ? 0 : 1);
}

const isEntry = process.argv[1]?.endsWith("check-ledger-honesty.ts") ?? false;
if (isEntry) main();
