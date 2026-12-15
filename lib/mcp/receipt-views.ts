import { toMarkdown } from "@/lib/receipt/markdown";
import type { Locale } from "@/lib/receipt/i18n";
import type { Receipt, ReceiptAmount } from "@/lib/receipt/types";

/**
 * Smaller views of a receipt for get_receipt. A busy wallet's full receipt runs to ~100 KB (6rq8: 515 named amounts, most of
 * them one row per sale in `extras.counterfactuals[]`), over what an MCP client such as Claude Code passes to the model
 * inline. These views only drop rows; every row they keep is the receipt's own row, rendered by the same toMarkdown, so no
 * figure is new or rounded differently. The full view is not built here: it stays byte-equal to /api/receipt.
 */

/** Elements kept per dollar field of a large array of amounts in the summary (the ones with the largest dollar value). */
export const SUMMARY_ARRAY_KEEP = 5;
/** Amount rows per page in a section view. */
export const SECTION_PAGE_SIZE = 100;
/** Pseudo-sections beside the deck's own keys. */
export const ALL_AMOUNTS_SECTION = "amounts";
export const DAILY_SECTION = "daily";

export interface OmittedArray {
  readonly path: string;
  readonly total: number;
  readonly kept: number;
}

export interface ViewOutline {
  /** The deck sections of this receipt, with how many named amounts each holds. */
  readonly sections: readonly { readonly key: string; readonly amounts: number }[];
  readonly amountRows: number;
  readonly seriesPoints: number;
}

export interface SummaryView {
  readonly receipt: Receipt;
  readonly omittedArrays: readonly OmittedArray[];
  readonly omittedAmountRows: number;
  readonly omittedSeriesPoints: number;
  readonly outline: ViewOutline;
}

export type SectionView =
  | {
      readonly ok: true;
      readonly receipt: Receipt;
      readonly section: string;
      readonly page: number;
      readonly pages: number;
      readonly totalRows: number;
    }
  | { readonly ok: false; readonly message: string };

/** `extras.counterfactuals[12].missedUsd` → { group: "extras.counterfactuals[]", element: "extras.counterfactuals[12]" }. */
function arrayElementOf(path: string): { readonly group: string; readonly element: string } | null {
  const match = /^(.*?)\[(\d+)\]/.exec(path);
  if (match === null) return null;
  const head = match[1] as string;
  return { group: `${head}[]`, element: `${head}[${match[2] as string}]` };
}

function seriesPointsOf(r: Receipt): number {
  return r.series.reduce((sum, s) => sum + s.points.length, 0);
}

export function outlineOf(r: Receipt): ViewOutline {
  return {
    sections: r.sections.map((s) => ({ key: s.key, amounts: r.amounts.filter((a) => a.section === s.key).length })),
    amountRows: r.amounts.length,
    seriesPoints: seriesPointsOf(r),
  };
}

/**
 * Every scalar amount and every small array. For an array of more than SUMMARY_ARRAY_KEEP elements, the elements with the
 * largest value in each of its dollar fields (so `extras.counterfactuals[]` keeps the 5 biggest missed AND the 5 biggest
 * saved sales; ties keep receipt order). No dated tables. Rows keep their receipt order.
 */
export function summaryView(r: Receipt): SummaryView {
  const elementsByGroup = new Map<string, Set<string>>();
  // `${group}|${field}` → element → dollars, e.g. "extras.counterfactuals[]|missedUsd".
  const dollarsByField = new Map<string, Map<string, number>>();
  for (const a of r.amounts) {
    const el = arrayElementOf(a.path);
    if (el === null) continue;
    const elements = elementsByGroup.get(el.group) ?? new Set<string>();
    elements.add(el.element);
    elementsByGroup.set(el.group, elements);
    if (a.unit !== "usd") continue;
    const field = `${el.group}|${a.path.slice(el.element.length)}`;
    const byElement = dollarsByField.get(field) ?? new Map<string, number>();
    byElement.set(el.element, Math.abs(a.value));
    dollarsByField.set(field, byElement);
  }
  const kept = new Set<string>();
  const largeGroups = new Set([...elementsByGroup].filter(([, elements]) => elements.size > SUMMARY_ARRAY_KEEP).map(([group]) => group));
  for (const [group, elements] of elementsByGroup) {
    if (!largeGroups.has(group)) for (const element of elements) kept.add(element);
  }
  for (const [field, byElement] of dollarsByField) {
    if (!largeGroups.has(field.split("|")[0] as string)) continue;
    const ranked = [...byElement.entries()].map(([element, dollars], order) => ({ element, dollars, order }));
    ranked.sort((x, y) => y.dollars - x.dollars || x.order - y.order);
    for (const k of ranked.slice(0, SUMMARY_ARRAY_KEEP)) kept.add(k.element);
  }
  // A large array with no dollar field keeps its first elements, in receipt order.
  const groupsWithDollars = new Set([...dollarsByField.keys()].map((field) => field.split("|")[0] as string));
  for (const group of largeGroups) {
    if (groupsWithDollars.has(group)) continue;
    for (const element of [...(elementsByGroup.get(group) ?? [])].slice(0, SUMMARY_ARRAY_KEEP)) kept.add(element);
  }
  const omittedArrays: OmittedArray[] = [...largeGroups].map((group) => {
    const elements = elementsByGroup.get(group) ?? new Set<string>();
    const keptHere = [...elements].filter((element) => kept.has(element)).length;
    return { path: group, total: elements.size, kept: keptHere };
  });
  const isKept = (a: ReceiptAmount): boolean => {
    const el = arrayElementOf(a.path);
    return el === null || kept.has(el.element);
  };
  const amounts = r.amounts.filter(isKept);
  return {
    receipt: { ...r, amounts, series: [] },
    omittedArrays,
    omittedAmountRows: r.amounts.length - amounts.length,
    omittedSeriesPoints: seriesPointsOf(r),
    outline: outlineOf(r),
  };
}

/** The section names get_receipt accepts for this receipt. */
export function sectionNames(r: Receipt): string[] {
  return [...r.sections.map((s) => s.key), ALL_AMOUNTS_SECTION, DAILY_SECTION];
}

/**
 * One part of the receipt: a deck section (its screen, its named amounts, its dated table), `amounts` (every named amount)
 * or `daily` (the dated tables). Amount rows are paged by SECTION_PAGE_SIZE; the limits are always kept.
 */
export function sectionView(r: Receipt, section: string, page: number): SectionView {
  const names = sectionNames(r);
  if (!names.includes(section)) {
    return { ok: false, message: `This receipt has no section \`${section}\`. Sections: ${names.join(", ")}.` };
  }
  const isDaily = section === DAILY_SECTION;
  const isAllAmounts = section === ALL_AMOUNTS_SECTION;
  const isDeck = !isDaily && !isAllAmounts;
  const sections = isDeck ? r.sections.filter((s) => s.key === section) : [];
  const rows = isDaily ? [] : r.amounts.filter((a) => isAllAmounts || a.section === section);
  const series = r.series.filter((s) => isDaily || (isDeck && s.section === section));
  const pages = Math.max(1, Math.ceil(rows.length / SECTION_PAGE_SIZE));
  if (!Number.isInteger(page) || page < 1 || page > pages) {
    return { ok: false, message: `Section \`${section}\` has ${pages} page${pages === 1 ? "" : "s"}; \`page\` must be 1 to ${pages}.` };
  }
  const amounts = rows.slice((page - 1) * SECTION_PAGE_SIZE, page * SECTION_PAGE_SIZE);
  return { ok: true, receipt: { ...r, sections, amounts, series }, section, page, pages, totalRows: rows.length };
}

function sectionList(outline: ViewOutline): string {
  const deck = outline.sections.map((s) => `${s.key} (${s.amounts} amount${s.amounts === 1 ? "" : "s"})`).join(", ");
  return `${deck}, ${ALL_AMOUNTS_SECTION} (${outline.amountRows} amounts), ${DAILY_SECTION} (${outline.seriesPoints} dated points)`;
}

/** What the summary left out and how to fetch it, as plain sentences for the model. */
export function summaryNote(view: SummaryView): string {
  const lines = ["This is the summary view of the receipt: every section, every figure that is not part of a list, and the limits."];
  for (const a of view.omittedArrays) {
    lines.push(`- \`${a.path}\`: ${a.kept} of ${a.total} entries shown: the ones with the largest dollar amount in each dollar field (for sales: the biggest missed and the biggest saved), else the first ones.`);
  }
  if (view.omittedSeriesPoints > 0) lines.push(`- The dated tables (${view.omittedSeriesPoints} points) are left out.`);
  lines.push(
    "",
    `Nothing else is left out. For the rest, call get_receipt again with \`section\` (one of: ${sectionList(view.outline)}) and \`page\` for long sections, or with \`view: "full"\` for the whole receipt (it can be over 100 KB).`,
  );
  return lines.join("\n");
}

export function sectionNote(view: Extract<SectionView, { ok: true }>): string {
  const shown = view.receipt.amounts.length;
  const first = shown === 0 ? 0 : (view.page - 1) * SECTION_PAGE_SIZE + 1;
  const last = first === 0 ? 0 : first + shown - 1;
  const more = view.page < view.pages ? ` Next: \`section: "${view.section}", page: ${view.page + 1}\`.` : "";
  return [
    `Section \`${view.section}\`, page ${view.page} of ${view.pages}: named amounts ${first} to ${last} of ${view.totalRows}.${more} Call get_receipt without \`section\` for the summary of every section.`,
  ].join("\n");
}

/** The view as markdown: the receipt's own renderer, then the note. */
export function viewMarkdown(receipt: Receipt, note: string, locale: Locale): string {
  return `${toMarkdown(receipt, locale)}\n## About this view\n\n${note}\n`;
}

/**
 * The view as JSON: the note and the paging beside a receipt whose arrays are cut, so it never passes for the full one.
 * Compact (no indentation), since it is read by a model, not a person: indentation alone would double the size.
 */
export function viewJson(view: "summary" | "section", receipt: Receipt, note: string, extra: Readonly<Record<string, unknown>> = {}): string {
  return `${JSON.stringify({ view, note, ...extra, receipt })}\n`;
}
