// The receipt's honesty gate (W1.2). Pure checks, shared by tests/lib/receipt/honesty.test.ts and
// scripts/check-receipt-honesty.ts. Each returns a list of violations; an empty list is a pass.
//   (a) every number printed in receipt.md is a value in the view model, the Report's extras, sections or coverage;
//   (b) a cut history and a spent pricing budget each render as a plain sentence;
//   (c) receipt.json validates against the v1 JSON Schema;
//   (d) every field in receipt.json traces back to the Report (or, for prose, to the view model).
import { isDeepStrictEqual } from "node:util";
import { z } from "zod";
import type { Report } from "@/lib/report/types";
import { reconcileReport } from "@/lib/report/consistency";
import { toSlideViewModel, type SlideViewModel } from "@/lib/slides/view-model";
import { ReceiptSchema, type Receipt, type ReceiptAmount } from "./types";

const ISO_DATE = /\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?Z?)?/g;
const URL_RE = /https?:\/\/[^\s)]+/g;
/** A field path in a code span (`extras.counterfactuals[3].missedUsd`): its indices name a row, they are not figures. (d) resolves every path. */
const FIELD_PATH_RE = /`(?:extras|sections)(?:\.[A-Za-z]+|\[\d+\])+`/g;
const BASE58_RE = /[1-9A-HJ-NP-Za-km-z]{32,44}/g;
/** A number not glued to a word or a decimal point on its left ("v1" and "0.5" inner digits are not separate numbers). */
// Thousands separators: a comma (English) or U+202F NARROW NO-BREAK SPACE (Spanish, lib/receipt/i18n.ts).
const NUMBER_RE = /(?<![A-Za-z0-9_.])\d[\d,\u202F]*(?:\.\d+)?/g;
const MAX_DECIMALS = 4;

export interface Tokens {
  readonly numbers: readonly string[];
  readonly dates: readonly string[];
  readonly ids: readonly string[];
}

/** Splits text into the dates, long base58 ids (addresses, mints) and numbers it contains. Numbers lose their commas. */
export function tokensOf(text: string): Tokens {
  const dates: string[] = [];
  const ids: string[] = [];
  let rest = text.replace(URL_RE, " ").replace(FIELD_PATH_RE, " ");
  rest = rest.replace(ISO_DATE, (m) => {
    dates.push(m);
    return " ";
  });
  rest = rest.replace(BASE58_RE, (m) => {
    ids.push(m);
    return " ";
  });
  const numbers = [...rest.matchAll(NUMBER_RE)].map((m) => m[0].replace(/[,\u202F]+$/, "").replace(/[,\u202F]/g, ""));
  return { numbers, dates, ids };
}

/** Every way the receipt may print a number: as is, and fixed at 0 to 4 decimals. Unsigned (the sign is printed apart). */
function renderingsOf(value: number): string[] {
  const v = Math.abs(value);
  const out = [String(v)];
  for (let d = 0; d <= MAX_DECIMALS; d++) out.push(v.toFixed(d));
  return out;
}

class Allowed {
  readonly numbers = new Set<string>();
  readonly dates = new Set<string>();
  readonly ids = new Set<string>();

  addText(text: string): void {
    const t = tokensOf(text);
    t.numbers.forEach((n) => this.numbers.add(n));
    t.dates.forEach((d) => this.dates.add(d));
    t.ids.forEach((i) => this.ids.add(i));
  }

  addNumber(value: number): void {
    if (!Number.isFinite(value)) return;
    renderingsOf(value).forEach((r) => this.numbers.add(r));
  }

  walk(value: unknown): void {
    if (typeof value === "string") this.addText(value);
    else if (typeof value === "number") this.addNumber(value);
    else if (Array.isArray(value)) value.forEach((v) => this.walk(v));
    else if (value !== null && typeof value === "object") Object.values(value).forEach((v) => this.walk(v));
  }
}

function isoDayOf(unixSeconds: number): string {
  return new Date(unixSeconds * 1000).toISOString().slice(0, 10);
}

/** What receipt.md may print: values from the view model, the Report's extras, sections and coverage, and their dates. */
function allowedFor(report: Report, model: SlideViewModel): Allowed {
  const allowed = new Allowed();
  allowed.walk(model);
  allowed.walk(report.extras ?? null);
  allowed.walk(report.sections);
  allowed.walk(report.coverage ?? null);
  allowed.addText(report.address);
  allowed.addText(report.generatedAt);
  allowed.dates.add(`${report.year}-01-01`);
  allowed.dates.add(`${report.year}-12-31`);
  allowed.dates.add(report.generatedAt.slice(0, 10));
  if (report.coverage !== undefined) {
    allowed.dates.add(isoDayOf(report.coverage.from));
    allowed.dates.add(isoDayOf(report.coverage.to));
    allowed.dates.add(isoDayOf(report.coverage.windowEnd));
    if (report.coverage.windowStart !== undefined) allowed.dates.add(isoDayOf(report.coverage.windowStart));
  }
  return allowed;
}

/** (a) Every number, date and id printed in the markdown exists in the view model or the Report. */
export function checkMarkdownNumbers(markdown: string, report: Report): string[] {
  const allowed = allowedFor(reconcileReport(report), toSlideViewModel(report));
  const found = tokensOf(markdown);
  const problems: string[] = [];
  for (const n of new Set(found.numbers)) if (!allowed.numbers.has(n)) problems.push(`number "${n}" in receipt.md is not a view-model or Report value`);
  for (const d of new Set(found.dates)) if (!allowed.dates.has(d)) problems.push(`date "${d}" in receipt.md is not in the view model or Report`);
  for (const i of new Set(found.ids)) if (!allowed.ids.has(i)) problems.push(`id "${i}" in receipt.md is not in the view model or Report`);
  return problems;
}

/** (b) A cut history and a spent pricing budget each show up as a plain sentence, coded with their coverage field. */
export function checkLimitSentences(receipt: Receipt, markdown: string): string[] {
  const c = receipt.coverage;
  if (c === null) return [];
  const problems: string[] = [];
  const flags: ReadonlyArray<readonly ["truncated" | "pricingBudgetHit", boolean]> = [
    ["truncated", c.truncated],
    ["pricingBudgetHit", c.pricingBudgetHit],
  ];
  for (const [code, isSet] of flags) {
    const limit = receipt.limits.find((l) => l.code === code);
    if (isSet && limit === undefined) {
      problems.push(`coverage.${code} is set but the receipt has no limit sentence for it`);
      continue;
    }
    if (!isSet && limit !== undefined) problems.push(`coverage.${code} is not set but the receipt has a limit sentence for it`);
    if (limit === undefined) continue;
    const isSentence = /^[A-Z0-9].*[.!]$/.test(limit.text) && limit.text.split(" ").length >= 6;
    if (!isSentence) problems.push(`limit ${code} is not a plain sentence: "${limit.text}"`);
    if (!markdown.includes(limit.text)) problems.push(`limit ${code} is missing from receipt.md`);
  }
  return problems;
}

// ---- (c) a small JSON Schema validator: the keywords z.toJSONSchema emits ----

type JsonSchema = { readonly [key: string]: unknown };

function typeOf(value: unknown): string {
  if (value === null) return "null";
  if (Array.isArray(value)) return "array";
  return typeof value;
}

function matchesType(value: unknown, type: string): boolean {
  if (type === "integer") return Number.isInteger(value);
  return typeOf(value) === type;
}

/** Validates `value` against a JSON Schema (draft 2020-12 subset). Returns one message per failure. */
export function validateJsonSchema(schema: JsonSchema, value: unknown, at = "$"): string[] {
  const out: string[] = [];
  const types = schema.type === undefined ? [] : [schema.type].flat().map(String);
  if (types.length > 0 && !types.some((t) => matchesType(value, t))) return [`${at}: expected ${types.join("|")}, got ${typeOf(value)}`];
  if ("const" in schema && !isDeepStrictEqual(schema.const, value)) out.push(`${at}: expected const ${JSON.stringify(schema.const)}`);
  if (Array.isArray(schema.enum) && !schema.enum.some((e) => isDeepStrictEqual(e, value))) out.push(`${at}: ${JSON.stringify(value)} not in enum`);
  if (Array.isArray(schema.anyOf)) {
    const isAny = (schema.anyOf as JsonSchema[]).some((s) => validateJsonSchema(s, value, at).length === 0);
    if (!isAny) out.push(`${at}: matches no anyOf branch`);
  }
  if (typeof value === "string") {
    if (typeof schema.minLength === "number" && value.length < schema.minLength) out.push(`${at}: shorter than ${schema.minLength}`);
    if (typeof schema.pattern === "string" && !new RegExp(schema.pattern).test(value)) out.push(`${at}: does not match ${schema.pattern}`);
  }
  if (typeof value === "number") {
    if (typeof schema.minimum === "number" && value < schema.minimum) out.push(`${at}: below ${schema.minimum}`);
    if (typeof schema.maximum === "number" && value > schema.maximum) out.push(`${at}: above ${schema.maximum}`);
  }
  if (Array.isArray(value)) out.push(...validateArray(schema, value, at));
  if (typeOf(value) === "object") out.push(...validateObject(schema, value as Record<string, unknown>, at));
  return out;
}

function validateArray(schema: JsonSchema, value: readonly unknown[], at: string): string[] {
  const out: string[] = [];
  const prefix = Array.isArray(schema.prefixItems) ? (schema.prefixItems as JsonSchema[]) : [];
  prefix.forEach((s, i) => {
    if (i < value.length) out.push(...validateJsonSchema(s, value[i], `${at}[${i}]`));
  });
  if (typeof schema.minItems === "number" && value.length < schema.minItems) out.push(`${at}: fewer than ${schema.minItems} items`);
  if (typeof schema.maxItems === "number" && value.length > schema.maxItems) out.push(`${at}: more than ${schema.maxItems} items`);
  const items = schema.items;
  if (items !== null && typeof items === "object") value.slice(prefix.length).forEach((v, i) => out.push(...validateJsonSchema(items as JsonSchema, v, `${at}[${i + prefix.length}]`)));
  if (items === false && value.length > prefix.length) out.push(`${at}: more items than the tuple allows`);
  return out;
}

function validateObject(schema: JsonSchema, value: Readonly<Record<string, unknown>>, at: string): string[] {
  const out: string[] = [];
  const props = (schema.properties ?? {}) as Record<string, JsonSchema>;
  for (const key of (schema.required ?? []) as string[]) if (!(key in value)) out.push(`${at}.${key}: required`);
  for (const [key, v] of Object.entries(value)) {
    const child = props[key];
    if (child !== undefined) out.push(...validateJsonSchema(child, v, `${at}.${key}`));
    else if (schema.additionalProperties === false) out.push(`${at}.${key}: not allowed by the schema`);
  }
  return out;
}

/** The v1 contract as JSON Schema, generated from `ReceiptSchema`: the local copy when public/schema/receipt.v1.json is absent. */
export function localReceiptJsonSchema(): JsonSchema {
  return z.toJSONSchema(ReceiptSchema) as JsonSchema;
}

/** Field paths a JSON Schema declares (`sections[].hero.text`), each marked required or optional. Representation-agnostic. */
export function schemaFieldPaths(schema: JsonSchema, at = ""): string[] {
  const out = new Set<string>();
  const visit = (s: unknown, path: string): void => {
    if (s === null || typeof s !== "object") return;
    const node = s as JsonSchema;
    const required = new Set((node.required ?? []) as string[]);
    for (const [key, child] of Object.entries((node.properties ?? {}) as Record<string, unknown>)) {
      const childPath = path === "" ? key : `${path}.${key}`;
      out.add(`${childPath}${required.has(key) ? "" : "?"}`);
      visit(child, childPath);
    }
    for (const k of ["anyOf", "oneOf", "allOf", "prefixItems"]) if (Array.isArray(node[k])) (node[k] as unknown[]).forEach((c) => visit(c, k === "prefixItems" ? `${path}[]` : path));
    if (node.items !== undefined) visit(node.items, `${path}[]`);
  };
  visit(schema, at);
  return [...out].sort();
}

/** (c) Validates the JSON against `schema`, and checks that `schema` declares the same fields as `ReceiptSchema`. */
export function checkJsonSchema(receiptJson: unknown, schema: JsonSchema): string[] {
  const problems = validateJsonSchema(schema, receiptJson).map((p) => `schema: ${p}`);
  const local = new Set(schemaFieldPaths(localReceiptJsonSchema()));
  const given = new Set(schemaFieldPaths(schema));
  for (const f of local) if (!given.has(f)) problems.push(`schema drift: ReceiptSchema has "${f}", the JSON Schema does not`);
  for (const f of given) if (!local.has(f)) problems.push(`schema drift: the JSON Schema has "${f}", ReceiptSchema does not`);
  return problems;
}

// ---- (d) every field traces back to the Report ----

/** Reads `extras.counterfactuals[3].missedUsd` or `sections[0].tradeCount` from the Report. Undefined when absent. */
/**
 * The mint of the Report row an amount was copied from: `<row>.token.mint` (win, loss, counterfactuals, topTokens) or
 * `<row>.mint` (graveyardDetails), where `<row>` is the amount's path without its last field.
 */
function rowMintOf(report: Report, path: string): string | undefined {
  const row = resolvePath(report, path.slice(0, path.lastIndexOf(".")));
  if (row === null || typeof row !== "object") return undefined;
  const r = row as { readonly mint?: unknown; readonly token?: { readonly mint?: unknown } };
  const mint = r.token?.mint ?? r.mint;
  return typeof mint === "string" ? mint : undefined;
}

/** A token row carries its own mint: never missing when the Report has one, never another row's. */
function traceMint(a: ReceiptAmount, report: Report): string[] {
  if (a.token === undefined && a.mint === undefined) return [];
  const expected = rowMintOf(report, a.path);
  if (a.mint === expected) return [];
  if (a.mint === undefined) return [`amount ${a.path} names token "${a.token}" without its mint ${expected}`];
  return [`amount ${a.path} carries mint ${a.mint}, but the Report row's mint is ${expected ?? "absent"}`];
}

export function resolvePath(root: unknown, path: string): unknown {
  const parts = path.match(/[^.[\]]+/g) ?? [];
  let cur: unknown = root;
  for (const part of parts) {
    if (cur === null || typeof cur !== "object") return undefined;
    cur = (cur as Record<string, unknown>)[part];
  }
  return cur;
}

function stringsOf(value: unknown, out = new Set<string>()): Set<string> {
  if (typeof value === "string") out.add(value);
  else if (Array.isArray(value)) value.forEach((v) => stringsOf(v, out));
  else if (value !== null && typeof value === "object") Object.values(value).forEach((v) => stringsOf(v, out));
  return out;
}

/**
 * (d) No field in the receipt that is absent from the Report (or, for the deck's prose, from its view model). Paths resolve
 * against the reconciled Report (lib/report/consistency.ts), the corrected one the deck reads; a stored report's legacy
 * values are not a source.
 */
export function checkTraceability(receipt: Receipt, storedReport: Report): string[] {
  const report = reconcileReport(storedReport);
  const model = toSlideViewModel(storedReport);
  const problems: string[] = [];
  const parsed = ReceiptSchema.safeParse(receipt);
  if (!parsed.success) problems.push(`receipt does not parse as v1: ${parsed.error.message}`);
  else if (!isDeepStrictEqual(parsed.data, receipt)) problems.push("receipt carries fields outside the v1 contract");

  if (receipt.address !== report.address) problems.push("address differs from report.address");
  if (receipt.generatedAt !== report.generatedAt) problems.push("generatedAt differs from report.generatedAt");
  if (!isDeepStrictEqual(receipt.coverage, report.coverage ?? null)) problems.push("coverage is not report.coverage verbatim");
  problems.push(...traceWindow(receipt, report, model));
  problems.push(...traceSections(receipt, model));

  for (const s of receipt.series) {
    const raw = resolvePath(report, s.path);
    const expected = s.id === "activeDays" ? (raw as { date: string; swaps: number }[] | undefined)?.map((d) => [d.date, d.swaps]) : raw;
    if (!isDeepStrictEqual(s.points, expected)) problems.push(`series ${s.id} is not ${s.path} verbatim`);
  }

  const reportStrings = stringsOf(report);
  for (const a of receipt.amounts) {
    if (resolvePath(report, a.path) !== a.value) problems.push(`amount ${a.path} = ${a.value} is not the Report's value`);
    if (a.token !== undefined && !reportStrings.has(a.token)) problems.push(`amount ${a.path} names token "${a.token}", absent from the Report`);
    if (a.date !== undefined && !reportStrings.has(a.date)) problems.push(`amount ${a.path} names date "${a.date}", absent from the Report`);
    problems.push(...traceMint(a, report));
    problems.push(...traceMeasured(a, report));
  }

  for (const l of receipt.limits) problems.push(...traceLimit(l.code, report));
  return problems;
}

function traceWindow(receipt: Receipt, report: Report, model: SlideViewModel): string[] {
  const problems: string[] = [];
  const truncatedAt = report.extras?.coverage.truncatedAt ?? null;
  // A cut that kept the newest transactions (coverage.windowStart set) starts late and is cut where it starts.
  const recentCutFrom = report.coverage?.windowStart === undefined ? null : isoDayOf(report.coverage.windowStart);
  if (receipt.window.truncatedAt !== (recentCutFrom ?? truncatedAt)) problems.push("window.truncatedAt is neither coverage.windowStart nor extras.coverage.truncatedAt");
  if (receipt.window.label !== model.period) problems.push("window.label is not the deck's period");
  const coveredFrom = report.coverage === undefined ? `${report.year}-01-01` : isoDayOf(report.coverage.from);
  const from = recentCutFrom ?? coveredFrom;
  if (receipt.window.from !== from) problems.push("window.from is neither coverage.windowStart nor coverage.from");
  const day = report.generatedAt.slice(0, 10);
  const yearEnd = `${report.year}-12-31`;
  const to = truncatedAt ?? (day > yearEnd ? yearEnd : day);
  if (receipt.window.to !== to) problems.push("window.to is neither the truncation day nor the report day");
  return problems;
}

function traceSections(receipt: Receipt, model: SlideViewModel): string[] {
  const problems: string[] = [];
  if (receipt.sections.length !== model.slides.length) problems.push(`sections: ${receipt.sections.length}, deck: ${model.slides.length}`);
  receipt.sections.forEach((s, i) => {
    const slide = model.slides[i];
    if (slide === undefined || slide.key !== s.key) {
      problems.push(`section ${i} (${s.key}) is not the deck's screen ${i}`);
      return;
    }
    const texts: ReadonlyArray<readonly [string, unknown, unknown]> = [
      ["label", s.label, slide.label],
      ["setup", s.setup, slide.setup],
      ["headline", s.headline, slide.headline],
      ["subline", s.subline, slide.subline],
      ["emptyText", s.emptyText, slide.emptyText],
      ["source", s.source, slide.source],
      ["hero.text", s.hero?.text, slide.hero?.text],
      ["hero.tag", s.hero?.tag, slide.hero?.tag],
      ["hero.unit", s.hero?.unit, slide.hero?.unit],
      ["punchlines", s.punchlines, slide.punchlines.map((p) => p.text)],
      ["provenance.summary", s.provenance.summary, slide.provenance.summary],
      ["provenance.entries", s.provenance.entries, slide.provenance.entries],
      ["provenance.notes", s.provenance.notes, slide.provenance.notes ?? []],
    ];
    for (const [field, mine, deck] of texts) if (!isDeepStrictEqual(mine, deck)) problems.push(`section ${s.key}.${field} is not the deck's text`);
  });
  return problems;
}

/**
 * An amount must be a measurement we made, inside the window: no SOL comparison on a cut report (valued after the window
 * ends), no $0 for tips we never collect, no zero-day lifespan for a dead token.
 */
function traceMeasured(a: Receipt["amounts"][number], report: Report): string[] {
  const isCut = report.extras?.coverage.truncatedAt !== undefined;
  if (isCut && a.path.startsWith("extras.solStory.")) return [`amount ${a.path} compares with SOL valued past the cut window`];
  if (a.path === "extras.fees.tipsUsd" && a.value === 0) return ["amount extras.fees.tipsUsd states $0 for tips that were not measured"];
  const isLifespan = /^extras\.graveyardDetails\[\d+\]\.livedDays$/.test(a.path);
  if (isLifespan && Math.round(a.value) === 0) return [`amount ${a.path} prints a zero-day lifespan`];
  return [];
}

function traceLimit(code: string, report: Report): string[] {
  if (code === "coverageMissing") return report.coverage === undefined ? [] : ["limit coverageMissing on a report that has coverage"];
  if (code === "extras.solStory") {
    const isDropped = report.extras?.solStory !== undefined && report.extras.coverage.truncatedAt !== undefined;
    return isDropped ? [] : ["limit extras.solStory without a SOL comparison on a cut report"];
  }
  if (code === "extras.fees.tipsUsd") return report.extras?.fees?.tipsUsd === 0 ? [] : ["limit extras.fees.tipsUsd on a report with measured tips"];
  if (code.startsWith("extras.")) return resolvePath(report, code) === true ? [] : [`limit ${code} is not set in the Report`];
  const value = report.coverage === undefined ? undefined : (report.coverage as Record<string, unknown>)[code];
  const isSet = value === true || (typeof value === "number" && value > 0);
  return isSet ? [] : [`limit ${code} is not set in report.coverage`];
}
