// Tiny evaluator for the `when` expressions in docs/content/punchlines.md. No eval.
// Grammar: or := and ('||' and)* ; and := not ('&&' not)* ; not := '!' not | cmp ;
// cmp := add (op add)? ; primary := number | metric | abs(expr) | '(' or ')'.
// Three-valued: a metric that is missing makes the comparison `undefined` (not counted), and `undefined` is never
// eligible (rule 4: suppress, never soften).
import type { SlideMetrics } from "@/lib/slides/metrics";

type Value = number | boolean | undefined;

type Token = { readonly kind: "num" | "id" | "op" | "lp" | "rp"; readonly text: string };

const OPERATORS = ["&&", "||", ">=", "<=", "==", "!=", ">", "<", "!"] as const;

function tokenize(source: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  while (i < source.length) {
    const ch = source[i] ?? "";
    if (/\s/.test(ch)) {
      i += 1;
      continue;
    }
    if (ch === "(") {
      tokens.push({ kind: "lp", text: ch });
      i += 1;
      continue;
    }
    if (ch === ")") {
      tokens.push({ kind: "rp", text: ch });
      i += 1;
      continue;
    }
    const prev = tokens[tokens.length - 1];
    const canBeNegative = prev === undefined || prev.kind === "op" || prev.kind === "lp";
    const num = (canBeNegative ? /^-?\d+(\.\d+)?/ : /^\d+(\.\d+)?/).exec(source.slice(i));
    if (num) {
      tokens.push({ kind: "num", text: num[0] });
      i += num[0].length;
      continue;
    }
    const id = /^[A-Za-z_][A-Za-z0-9_.]*/.exec(source.slice(i));
    if (id) {
      tokens.push({ kind: "id", text: id[0] });
      i += id[0].length;
      continue;
    }
    const op = OPERATORS.find((o) => source.startsWith(o, i));
    if (op) {
      tokens.push({ kind: "op", text: op });
      i += op.length;
      continue;
    }
    throw new Error(`Unexpected character "${ch}" in expression: ${source}`);
  }
  return tokens;
}

class Parser {
  private pos = 0;
  constructor(
    private readonly tokens: readonly Token[],
    private readonly metrics: Readonly<Record<string, number | boolean | undefined>>,
    private readonly source: string,
  ) {}

  run(): Value {
    const value = this.or();
    if (this.pos !== this.tokens.length) throw new Error(`Unexpected token in expression: ${this.source}`);
    return value;
  }

  private peek(): Token | undefined {
    return this.tokens[this.pos];
  }

  private isOp(text: string): boolean {
    const t = this.peek();
    return t !== undefined && t.kind === "op" && t.text === text;
  }

  private or(): Value {
    let left = this.and();
    while (this.isOp("||")) {
      this.pos += 1;
      const right = this.and();
      if (left === true || right === true) left = true;
      else if (left === undefined || right === undefined) left = undefined;
      else left = false;
    }
    return left;
  }

  private and(): Value {
    let left = this.not();
    while (this.isOp("&&")) {
      this.pos += 1;
      const right = this.not();
      if (left === false || right === false) left = false;
      else if (left === undefined || right === undefined) left = undefined;
      else left = true;
    }
    return left;
  }

  private not(): Value {
    if (this.isOp("!")) {
      this.pos += 1;
      const inner = this.not();
      if (inner === undefined) return undefined;
      return !inner;
    }
    return this.cmp();
  }

  private cmp(): Value {
    const left = this.primary();
    const t = this.peek();
    const isCompare = t !== undefined && t.kind === "op" && [">=", "<=", "==", "!=", ">", "<"].includes(t.text);
    if (!isCompare) return left;
    this.pos += 1;
    const right = this.primary();
    if (left === undefined || right === undefined) return undefined;
    const a = Number(left);
    const b = Number(right);
    switch (t.text) {
      case ">=":
        return a >= b;
      case "<=":
        return a <= b;
      case "==":
        return a === b;
      case "!=":
        return a !== b;
      case ">":
        return a > b;
      default:
        return a < b;
    }
  }

  private primary(): Value {
    const t = this.peek();
    if (!t) throw new Error(`Unexpected end of expression: ${this.source}`);
    this.pos += 1;
    if (t.kind === "num") return Number(t.text);
    if (t.kind === "lp") {
      const inner = this.or();
      const close = this.peek();
      if (!close || close.kind !== "rp") throw new Error(`Missing ) in expression: ${this.source}`);
      this.pos += 1;
      return inner;
    }
    if (t.kind === "id") {
      if (t.text === "abs" && this.peek()?.kind === "lp") {
        this.pos += 1;
        const inner = this.or();
        const close = this.peek();
        if (!close || close.kind !== "rp") throw new Error(`Missing ) in expression: ${this.source}`);
        this.pos += 1;
        if (inner === undefined) return undefined;
        return Math.abs(Number(inner));
      }
      return this.metrics[t.text];
    }
    throw new Error(`Unexpected token "${t.text}" in expression: ${this.source}`);
  }
}

/** `true` / `false`, or `undefined` when a needed metric is not counted. Throws on unknown syntax. */
export function evaluateWhen(source: string, metrics: SlideMetrics): boolean | undefined {
  const value = new Parser(tokenize(source), metrics as Record<string, number | boolean | undefined>, source).run();
  if (value === undefined) return undefined;
  return Boolean(value);
}

/** First metric named in the expression: its value is the template's magnitude for tie-breaks. */
export function firstMetricName(source: string): string | undefined {
  const match = tokens(source).find((t) => t.kind === "id" && t.text !== "abs");
  return match?.text;
}

function tokens(source: string): Token[] {
  return tokenize(source);
}
