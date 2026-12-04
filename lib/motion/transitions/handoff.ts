import type { FieldName } from "@/lib/design/fields";
import { toStageSpace } from "./flip";
import type { CarriedStyle, HandoffIn, HandoffInSpec, HandoffKind, HandoffOut, HandoffSpec } from "./types";

const KINDS: readonly HandoffKind[] = ["text", "token", "shape", "card"];

function isKind(value: string | null): value is HandoffKind {
  return value !== null && (KINDS as readonly string[]).includes(value);
}

/** Source side: spread onto the element that leaves. Plain attributes, no runtime registry (S3 section 2.1). */
export function handoffAttrs(spec: HandoffSpec): Record<`data-handoff-${string}`, string> {
  const attrs: Record<`data-handoff-${string}`, string> = {
    "data-handoff-out": spec.id,
    "data-handoff-kind": spec.kind,
  };
  if (spec.value !== undefined) attrs["data-handoff-value"] = spec.value;
  if (spec.numeric !== undefined) attrs["data-handoff-numeric"] = String(spec.numeric);
  return attrs;
}

/** Target side: spread onto the slot that receives. */
export function receiveAttrs(spec: HandoffInSpec): Record<`data-handoff-${string}`, string> {
  return {
    "data-handoff-in": spec.id,
    "data-handoff-accepts": spec.accepts.join(" "),
    "data-handoff-land": spec.land,
  };
}

function carriedStyle(node: HTMLElement): CarriedStyle {
  const css = getComputedStyle(node);
  return {
    fontSizePx: Number.parseFloat(css.fontSize),
    fontFamily: css.fontFamily,
    fontWeight: css.fontWeight,
    letterSpacing: css.letterSpacing,
    lineHeight: css.lineHeight,
    color: css.color,
  };
}

function rectIn(node: HTMLElement, stage: HTMLElement): HandoffOut["rect"] {
  return toStageSpace(node.getBoundingClientRect(), stage.getBoundingClientRect());
}

function fieldOf(node: HTMLElement, root: HTMLElement): FieldName {
  const owner = node.closest<HTMLElement>("[data-field]") ?? root;
  return (owner.getAttribute("data-field") ?? "night") as FieldName;
}

const carriesText = (kind: HandoffKind): boolean => kind === "text" || kind === "token";

/** Reads every `data-handoff-out` under `root`, in stage space, before the swap (the live node still has its real style). */
export function measureOuts(root: HTMLElement | null, stage: HTMLElement): readonly HandoffOut[] {
  if (root === null) return [];
  const outs: HandoffOut[] = [];
  for (const node of root.querySelectorAll<HTMLElement>("[data-handoff-out]")) {
    const kind = node.getAttribute("data-handoff-kind");
    const id = node.getAttribute("data-handoff-out");
    if (!isKind(kind) || id === null || id === "") continue;
    const numericRaw = node.getAttribute("data-handoff-numeric");
    const numeric = numericRaw === null ? Number.NaN : Number(numericRaw);
    outs.push({
      id,
      kind,
      value: node.getAttribute("data-handoff-value") ?? undefined,
      numeric: Number.isFinite(numeric) ? numeric : undefined,
      rect: rectIn(node, stage),
      style: carriesText(kind) ? carriedStyle(node) : null,
      field: fieldOf(node, root),
      node,
    });
  }
  return outs;
}

/** Reads every `data-handoff-in` under `root` after the commit. The receiving slot is hidden by opacity, so its rect is real. */
export function measureIns(root: HTMLElement | null, stage: HTMLElement): readonly HandoffIn[] {
  if (root === null) return [];
  const ins: HandoffIn[] = [];
  for (const node of root.querySelectorAll<HTMLElement>("[data-handoff-in]")) {
    const id = node.getAttribute("data-handoff-in");
    const accepts = (node.getAttribute("data-handoff-accepts") ?? "").split(" ").filter(isKind);
    const land = node.getAttribute("data-handoff-land") === "become" ? "become" : "settle-in";
    if (id === null || id === "" || accepts.length === 0) continue;
    ins.push({
      id,
      accepts,
      land,
      rect: rectIn(node, stage),
      style: accepts.some(carriesText) ? carriedStyle(node) : null,
      node,
    });
  }
  return ins;
}
