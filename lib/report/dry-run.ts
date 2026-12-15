// Long-tail dry run (coingecko-depth, 2026-12-15): compares a baked report with two fresh runs of the same wallet,
// one with today's pricing and one with the CoinGecko pool OHLCV fallback on, and says which numbers move and why.
// Pure: no I/O, no provider call. The live runner is scripts/dry-run-long-tail.ts.

/** Report fields that change on every run whatever the data says. */
const VOLATILE_PATHS: readonly string[] = ["generatedAt"];

/** The report subtrees every deck, receipt and card number is read from. */
export const COMPARED_ROOTS: readonly string[] = ["coverage", "metrics", "punchlines", "bestMoment", "extras", "sections"];

export type Leaf = string | number | boolean | null;

export interface LeafChange {
  readonly path: string;
  readonly baked: Leaf | undefined;
  readonly today: Leaf | undefined;
  readonly withPool: Leaf | undefined;
  /** "method": the pool fallback changes it (today ≠ withPool). "drift": only time since the bake changes it. */
  readonly cause: "method" | "drift";
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Flattens a JSON value into `path -> leaf`. Arrays index as `[i]`. */
export function flattenLeaves(value: unknown, prefix = "", out: Map<string, Leaf> = new Map()): Map<string, Leaf> {
  if (Array.isArray(value)) {
    if (value.length === 0) out.set(prefix, "[]");
    value.forEach((item, i) => flattenLeaves(item, `${prefix}[${i}]`, out));
    return out;
  }
  if (isPlainObject(value)) {
    const keys = Object.keys(value);
    if (keys.length === 0) out.set(prefix, "{}");
    for (const key of keys) flattenLeaves(value[key], prefix === "" ? key : `${prefix}.${key}`, out);
    return out;
  }
  if (value === undefined) return out;
  out.set(prefix, value as Leaf);
  return out;
}

function pick(report: unknown): Record<string, unknown> {
  if (!isPlainObject(report)) return {};
  const picked: Record<string, unknown> = {};
  for (const root of COMPARED_ROOTS) if (root in report) picked[root] = report[root];
  return picked;
}

function isVolatile(path: string): boolean {
  return VOLATILE_PATHS.some((v) => path === v || path.startsWith(`${v}.`));
}

/** Every compared leaf whose value differs between any two of the three reports, method changes first. */
export function compareRuns(baked: unknown, today: unknown, withPool: unknown): readonly LeafChange[] {
  const a = flattenLeaves(pick(baked));
  const b = flattenLeaves(pick(today));
  const c = flattenLeaves(pick(withPool));
  const paths = new Set<string>([...a.keys(), ...b.keys(), ...c.keys()]);
  const changes: LeafChange[] = [];
  for (const path of paths) {
    if (isVolatile(path)) continue;
    const x = a.get(path);
    const y = b.get(path);
    const z = c.get(path);
    if (x === y && y === z) continue;
    changes.push({ path, baked: x, today: y, withPool: z, cause: y === z ? "drift" : "method" });
  }
  return changes.sort((p, q) => {
    if (p.cause !== q.cause) return p.cause === "method" ? -1 : 1;
    return p.path < q.path ? -1 : 1;
  });
}

export interface CoverageLine {
  readonly label: string;
  readonly baked: Leaf | undefined;
  readonly today: Leaf | undefined;
  readonly withPool: Leaf | undefined;
}

const COVERAGE_KEYS: readonly string[] = [
  "tokensRequested",
  "tokensPriced",
  "tokensFailed",
  "tokensPoolFilled",
  "pricingBudgetHit",
  "noPriceHistory",
  "unpricedSwaps",
  "noBasis",
  "unpricedHoldings",
];

/** The coverage counters side by side, always listed even when equal. */
export function coverageTable(baked: unknown, today: unknown, withPool: unknown): readonly CoverageLine[] {
  const read = (r: unknown, key: string): Leaf | undefined => {
    if (!isPlainObject(r) || !isPlainObject(r.coverage)) return undefined;
    return r.coverage[key] as Leaf | undefined;
  };
  return COVERAGE_KEYS.map((key) => ({ label: `coverage.${key}`, baked: read(baked, key), today: read(today, key), withPool: read(withPool, key) }));
}

function cell(value: Leaf | undefined): string {
  if (value === undefined) return "(absent)";
  const text = typeof value === "string" ? value : JSON.stringify(value);
  const clipped = text.length > 90 ? `${text.slice(0, 87)}...` : text;
  return clipped.replaceAll("|", "\\|").replaceAll("\n", " ");
}

export interface WalletDryRun {
  readonly address: string;
  readonly baked: unknown;
  readonly today: unknown;
  readonly withPool: unknown;
  /** CoinGecko HTTP attempts of each run (the second run reads the first run's cache). */
  readonly callsToday: number;
  readonly callsWithPool: number;
  /** byStage families of the fallback run, as diagnostics recorded them. */
  readonly poolFamilies: Readonly<Record<string, number>>;
}

const MAX_ROWS = 150;

/** One wallet's section of the dry-run report, in Markdown. */
export function renderWalletSection(run: WalletDryRun): string {
  const lines: string[] = [];
  lines.push(`## ${run.address}`, "");
  lines.push(`CoinGecko calls: ${run.callsToday} for the run with today's pricing, ${run.callsWithPool} more for the run with the pool fallback (it reads the first run's cache).`);
  const families = Object.entries(run.poolFamilies);
  if (families.length > 0) lines.push(`Fallback run, price stage calls: ${families.map(([f, n]) => `\`${f}\` ${n}`).join(", ")}.`);
  lines.push("", "| Coverage | Baked | Today | Today + pool fallback |", "|---|---|---|---|");
  for (const row of coverageTable(run.baked, run.today, run.withPool)) {
    lines.push(`| \`${row.label}\` | ${cell(row.baked)} | ${cell(row.today)} | ${cell(row.withPool)} |`);
  }
  const changes = compareRuns(run.baked, run.today, run.withPool);
  const method = changes.filter((c) => c.cause === "method");
  lines.push("", `${method.length} report values change because of the pool fallback; ${changes.length - method.length} change only because time passed since the bake.`, "");
  if (changes.length > 0) {
    lines.push("| Path | Cause | Baked | Today | Today + pool fallback |", "|---|---|---|---|---|");
    for (const c of changes.slice(0, MAX_ROWS)) {
      lines.push(`| \`${c.path}\` | ${c.cause} | ${cell(c.baked)} | ${cell(c.today)} | ${cell(c.withPool)} |`);
    }
    if (changes.length > MAX_ROWS) lines.push("", `(${changes.length - MAX_ROWS} more rows not shown.)`);
  }
  lines.push("");
  return lines.join("\n");
}
