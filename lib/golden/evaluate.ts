// Scores one built receipt against one golden question (lib/golden/questions.ts). Pure, structural: it checks that the fields
// an answer needs are present and non-empty, and that a refusal has its limit sentence. It never reads a model or a provider.
import type { Receipt } from "@/lib/receipt/types";
import type { GoldenQuestion, Need } from "./questions";

export const STATUSES = ["answerable", "partial", "refuses", "missing"] as const;
export type Status = (typeof STATUSES)[number];

export interface Evaluation {
  readonly status: Status;
  /** Core needs that are not met, described. */
  readonly unmetCore: readonly string[];
  /** Full needs that are not met, described. */
  readonly unmetFull: readonly string[];
  /** The limit code that carried the refusal, when the status is "refuses". */
  readonly refusalCode: string | null;
}

export interface EvaluateOptions {
  /** Proposal ids (and proposed limit codes) to treat as present: the --what-if simulation. */
  readonly assume?: ReadonlySet<string>;
}

/** Turns `extras.counterfactuals[].missedUsd` into a pattern where `[]` matches any index. */
function pathPattern(path: string): RegExp {
  const escaped = path.replace(/[.*+?^${}()|\\]/g, "\\$&").replace(/\[\]/g, "\\[\\d+\\]");
  return new RegExp(`^${escaped}$`);
}

function isSet(value: unknown): boolean {
  if (typeof value === "boolean") return value;
  if (typeof value === "number") return value > 0;
  return false;
}

/** A limit sentence with that code, or an `unmeasured` entry with that path: either one says in words what the receipt lacks. */
function hasLimit(receipt: Receipt, code: string, assume: ReadonlySet<string>): boolean {
  if (assume.has(code)) return true;
  if (receipt.limits.some((l) => l.code === code && l.text.trim().length > 0)) return true;
  return hasUnmeasured(receipt, code);
}

function hasUnmeasured(receipt: Receipt, path: string): boolean {
  return (receipt.unmeasured ?? []).some((u) => u.path === path && u.value === null && u.text.trim().length > 0);
}

export function isNeedMet(receipt: Receipt, need: Need, assume: ReadonlySet<string> = new Set()): boolean {
  const canBeProposed = need.kind !== "anyOf" && need.kind !== "window" && need.kind !== "coverageLimits" && need.kind !== "unmeasured";
  if (canBeProposed && need.proposed !== undefined && assume.has(need.proposed)) {
    return true;
  }
  switch (need.kind) {
    case "amount": {
      const pattern = pathPattern(need.path);
      return receipt.amounts.some((a) => {
        if (!pattern.test(a.path) || !Number.isFinite(a.value)) return false;
        if (need.equals !== undefined && a.value !== need.equals) return false;
        if (need.token === true && (a.token ?? "").length === 0) return false;
        if (need.date === true && (a.date ?? "").length === 0) return false;
        return true;
      });
    }
    case "series":
      return receipt.series.some((s) => s.path === need.path && s.points.length > 0);
    case "limit":
      return hasLimit(receipt, need.code, assume);
    case "unmeasured":
      return hasUnmeasured(receipt, need.path);
    case "window":
      return receipt.window[need.field].trim().length > 0;
    case "coverage": {
      const coverage = receipt.coverage as Record<string, unknown> | null;
      return coverage !== null && coverage[need.field] !== undefined && coverage[need.field] !== null;
    }
    case "coverageLimits": {
      const coverage = receipt.coverage as Record<string, unknown> | null;
      if (coverage === null) return false;
      return need.codes.every((code) => !isSet(coverage[code]) || hasLimit(receipt, code, assume));
    }
    case "anyOf":
      return need.options.some((option) => option.every((n) => isNeedMet(receipt, n, assume)));
  }
}

export function describeNeed(need: Need): string {
  const proposed = "proposed" in need && need.proposed !== undefined ? " (not in receipt v1)" : "";
  switch (need.kind) {
    case "amount": {
      const extras = [need.token === true ? "token" : null, need.date === true ? "date" : null].filter((x) => x !== null);
      const withPart = extras.length > 0 ? ` with ${extras.join(" and ")}` : "";
      const equalsPart = need.equals !== undefined ? ` = ${need.equals}` : "";
      return `amount ${need.path}${equalsPart}${withPart}${proposed}`;
    }
    case "series":
      return `series ${need.path}${proposed}`;
    case "limit":
      return `limit ${need.code}${proposed}`;
    case "unmeasured":
      return `unmeasured ${need.path} with its sentence`;
    case "window":
      return `window.${need.field}`;
    case "coverage":
      return `coverage.${need.field}${proposed}`;
    case "coverageLimits":
      return `a limit sentence for each set coverage flag of ${need.codes.join(", ")}`;
    case "anyOf":
      return `one of: ${need.options.map((o) => o.map(describeNeed).join(" + ")).join(" | ")}`;
  }
}

export function evaluateQuestion(receipt: Receipt, question: GoldenQuestion, options: EvaluateOptions = {}): Evaluation {
  const assume = options.assume ?? new Set<string>();
  const unmetCore = question.core.filter((n) => !isNeedMet(receipt, n, assume)).map(describeNeed);
  const unmetFull = question.full.filter((n) => !isNeedMet(receipt, n, assume)).map(describeNeed);
  if (unmetCore.length === 0) {
    return { status: unmetFull.length === 0 ? "answerable" : "partial", unmetCore, unmetFull, refusalCode: null };
  }
  const refusalCode = question.refusal.codes.find((code) => hasLimit(receipt, code, assume)) ?? null;
  return { status: refusalCode === null ? "missing" : "refuses", unmetCore, unmetFull, refusalCode };
}

/** Every proposal id a question references, in core, full or refusal. */
export function proposalsOf(question: GoldenQuestion, proposalIds: ReadonlySet<string>): string[] {
  const out = new Set<string>();
  const walk = (need: Need): void => {
    if (need.kind === "anyOf") {
      need.options.forEach((o) => o.forEach(walk));
      return;
    }
    if ("proposed" in need && need.proposed !== undefined) out.add(need.proposed);
  };
  [...question.core, ...question.full].forEach(walk);
  question.refusal.codes.filter((c) => proposalIds.has(c)).forEach((c) => out.add(c));
  return [...out];
}

/** Lower is better: answerable < partial < refuses < missing. A refusal is honest but answers nothing. */
export function statusRank(status: Status): number {
  return STATUSES.indexOf(status);
}
