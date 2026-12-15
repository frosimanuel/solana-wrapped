import { amountAnchorId, LIMITS_ANCHOR_ID } from "@/lib/receipt/anchor";
import type { Receipt } from "@/lib/receipt/types";
import { findFigure, type AskFigure } from "./figures";

/** What an answer can link into: the receipt's amount paths and its limit codes. */
export interface ReceiptIndex {
  readonly paths: ReadonlySet<string>;
  readonly limitCodes: ReadonlySet<string>;
}

export function receiptIndex(receipt: Receipt): ReceiptIndex {
  const limitCodes = new Set(receipt.limits.map((l) => l.code));
  for (const u of receipt.unmeasured ?? []) limitCodes.add(u.path);
  return { paths: new Set(receipt.amounts.map((a) => a.path)), limitCodes };
}

export function receiptHref(address: string): string {
  return `/w/${address}/receipt`;
}

/**
 * The receipt row (or limits section) a code span in an answer names: an exact amount path, a row prefix
 * (`extras.counterfactuals[7]`, `extras.win.*`), or a limit code (`truncated`, `extras.fees.tipsUsd`). Null for anything
 * else, such as a bare `[35]` or `.savedUsd`, which an answer uses as shorthand for a row named earlier.
 */
export function citationHref(address: string, code: string, index: ReceiptIndex): string | null {
  const base = receiptHref(address);
  if (index.paths.has(code)) return `${base}#${amountAnchorId(code)}`;
  if (index.limitCodes.has(code)) return `${base}#${LIMITS_ANCHOR_ID}`;
  const prefix = code.endsWith(".*") ? code.slice(0, -1) : `${code}.`;
  const isPathLike = /^(extras|sections)[.[]/.test(code);
  if (!isPathLike) return null;
  for (const path of index.paths) if (path.startsWith(prefix)) return `${base}#${amountAnchorId(path)}`;
  return null;
}

export interface Segment {
  readonly text: string;
  readonly href?: string;
}

/**
 * A text node split around the cited figures it contains, each linked to its receipt row. Uncited figures, limits and
 * autopsy facts stay plain text: the page only links what the answer itself sourced to a receipt field.
 */
export function figureSegments(text: string, figures: readonly AskFigure[], address: string): readonly Segment[] {
  const linkable = figures
    .filter((f): f is Extract<AskFigure, { kind: "amount" }> => f.kind === "amount" && f.cited)
    .sort((a, b) => b.text.length - a.text.length);
  const out: Segment[] = [];
  let rest = text;
  while (rest.length > 0) {
    let best: { at: number; figure: (typeof linkable)[number] } | null = null;
    for (const figure of linkable) {
      const at = findFigure(rest, figure.text);
      if (at !== -1 && (best === null || at < best.at)) best = { at, figure };
    }
    if (best === null) {
      out.push({ text: rest });
      break;
    }
    if (best.at > 0) out.push({ text: rest.slice(0, best.at) });
    out.push({ text: best.figure.text, href: `${receiptHref(address)}#${amountAnchorId(best.figure.path)}` });
    rest = rest.slice(best.at + best.figure.text.length);
  }
  return out;
}

/** "claude-opus-5-5" → "Claude Opus 5.5"; any other id is shown as it is. */
export function modelLabel(id: string): string {
  const m = /^claude-([a-z]+)-(\d+)-(\d+)$/.exec(id);
  if (m === null) return id;
  const family = (m[1] ?? "").charAt(0).toUpperCase() + (m[1] ?? "").slice(1);
  return `Claude ${family} ${m[2]}.${m[3]}`;
}
