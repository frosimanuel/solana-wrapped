// Long-tail dry run: what the CoinGecko pool OHLCV fallback would change on a baked wallet, without re-baking it.
// Live run only: needs SMOKE_LIVE=1, COINGECKO_API_KEY and HELIUS_API_KEY in the environment. Never prints a key.
// Writes one Markdown file and nothing else: fixtures/report/ is never touched.
//
//   pnpm dry-run:long-tail [--max-calls 200] [--out <file.md>] <address>...
//
// Per wallet, two pipeline runs in one process over one shared memory cache:
//   1. today's pricing (pool fallback off, maxPoolFallbackMints = 0): the same method as the bake, run today;
//   2. pool fallback on (MAX_POOL_FALLBACK_MINTS): reads run 1's cache, so it spends only the fallback's own calls.
// The diff splits every changed report value into "method" (run 1 ≠ run 2) and "drift" (only time since the bake).
// --max-calls is one running CoinGecko cap across both runs and every wallet (default 200). A run that would pass it
// stops at the cap; that wallet is reported as incomplete and the run moves on to writing the file.
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { createMemoryCache } from "../lib/cache/memory";
import type { Cache } from "../lib/cache/types";
import { createCoinGeckoClient } from "../lib/clients/coingecko";
import { bakeGuard, cappedFetch, type CallLimit } from "../lib/report/demo-bake";
import { DEMO_REPORT_DIR } from "../lib/report/demo";
import { DEFAULT_LIMITS, readLimits, reportKey } from "../lib/report/constants";
import { renderWalletSection, type WalletDryRun } from "../lib/report/dry-run";
import { getJob, startJob, stepJob, type JobDeps } from "../lib/report/job";
import { createStages, defaultStageDeps, MAX_POOL_FALLBACK_MINTS } from "../lib/report/stages/pipeline";
import { reportSchema, type Report } from "../lib/report/types";
import type { Diagnostics } from "../lib/report/diagnostics";

const DEFAULT_MAX_CALLS = 200;
const MAX_STEPS = 400;

interface Args {
  readonly maxCalls: number;
  readonly out: string;
  readonly addresses: readonly string[];
}

function parseArgs(argv: readonly string[]): Args {
  let maxCalls = DEFAULT_MAX_CALLS;
  let out = path.join("docs", "research", "long-tail-dry-run.md");
  const addresses: string[] = [];
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i] ?? "";
    if (arg === "" || arg === "--") continue;
    if (arg === "--max-calls") {
      maxCalls = Number(argv[i + 1]);
      i += 1;
    } else if (arg === "--out") {
      out = argv[i + 1] ?? out;
      i += 1;
    } else {
      addresses.push(arg);
    }
  }
  return { maxCalls, out, addresses };
}

interface RunResult {
  readonly report: Report | null;
  readonly diagnostics: Diagnostics | null;
  readonly calls: number;
  readonly error: string | null;
}

async function runOnce(address: string, env: Readonly<Record<string, string | undefined>>, cache: Cache, limit: CallLimit, poolMints: number): Promise<RunResult> {
  const spentBefore = limit.spent;
  // A report cached by the previous run would short-circuit this one: the job would return it without pricing.
  await cache.delete(reportKey(address));
  const stages = createStages({
    ...defaultStageDeps,
    maxPoolFallbackMints: poolMints,
    makeCoinGecko: (stageEnv, stageCache) => createCoinGeckoClient({ env: stageEnv, cache: stageCache, fetchImpl: cappedFetch(fetch, limit) }),
  });
  const deps: JobDeps = { cache, mode: "memory", env, now: Date.now, stages, limits: DEFAULT_LIMITS, ensureReady: async () => undefined };
  try {
    const { jobId } = await startJob(address, deps);
    let state = await getJob(jobId, deps);
    for (let i = 0; i < MAX_STEPS && state?.status === "running"; i += 1) state = await stepJob(jobId, deps);
    if (state === null || state.status !== "done") {
      return { report: null, diagnostics: state?.diagnostics ?? null, calls: limit.spent - spentBefore, error: state?.error?.code ?? "did not finish" };
    }
    const report = reportSchema.parse(await cache.get(reportKey(address)));
    return { report, diagnostics: state.diagnostics, calls: limit.spent - spentBefore, error: null };
  } catch (err) {
    return { report: null, diagnostics: null, calls: limit.spent - spentBefore, error: err instanceof Error ? err.name : "error" };
  }
}

function poolFamilies(diagnostics: Diagnostics | null): Record<string, number> {
  const price = diagnostics?.byStage.price ?? {};
  const out: Record<string, number> = {};
  for (const [family, n] of Object.entries(price)) if (family.includes("/pools")) out[family] = n;
  return out;
}

async function main(): Promise<void> {
  const env = process.env;
  const guard = bakeGuard(env);
  if (!guard.ok) {
    console.error(guard.reason);
    process.exit(2);
  }
  const args = parseArgs(process.argv.slice(2));
  if (args.addresses.length === 0 || !(args.maxCalls > 0)) {
    console.error("usage: pnpm dry-run:long-tail [--max-calls 200] [--out file.md] <address>...");
    process.exit(2);
  }
  // The app's own breaker never sees this script's calls, so it checks the same daily numbers before spending.
  const limits = readLimits(env);
  const spendable = limits.dailyCoingeckoCallBudget - limits.judgingWeekReserve;
  if (args.maxCalls > spendable) {
    console.error(`--max-calls ${args.maxCalls} is above DAILY_COINGECKO_CALL_BUDGET minus JUDGING_WEEK_RESERVE (${spendable}).`);
    process.exit(2);
  }
  const limit: CallLimit = { max: args.maxCalls, spent: 0 };
  const sections: string[] = [];
  for (const address of args.addresses) {
    const bakedPath = path.join(DEMO_REPORT_DIR, `${address}.json`);
    const baked = JSON.parse(readFileSync(bakedPath, "utf8")) as unknown;
    const cache = createMemoryCache();
    const today = await runOnce(address, env, cache, limit, 0);
    const withPool = today.error === null ? await runOnce(address, env, cache, limit, MAX_POOL_FALLBACK_MINTS) : null;
    console.log(`${address}: today ${today.calls} calls${today.error ? ` (${today.error})` : ""}, pool ${withPool?.calls ?? 0} calls${withPool?.error ? ` (${withPool.error})` : ""}; total ${limit.spent}/${limit.max}`);
    if (today.report === null || withPool === null || withPool.report === null) {
      sections.push(`## ${address}\n\nIncomplete: ${today.error ?? withPool?.error ?? "unknown"} after ${limit.spent} of ${limit.max} CoinGecko calls. No numbers are reported for this wallet.\n`);
      continue;
    }
    const run: WalletDryRun = {
      address,
      baked,
      today: today.report,
      withPool: withPool.report,
      callsToday: today.calls,
      callsWithPool: withPool.calls,
      poolFamilies: poolFamilies(withPool.diagnostics),
    };
    sections.push(renderWalletSection(run));
  }
  const header = [
    "# Long-tail dry run: CoinGecko pool OHLCV fallback on the baked wallets",
    "",
    `Generated ${new Date().toISOString()} by \`scripts/dry-run-long-tail.ts\`. Nothing was re-baked: fixtures/report/ is unchanged.`,
    `CoinGecko calls spent: ${limit.spent} of a ${limit.max} cap.`,
    "",
    "Columns: **Baked** is the committed fixture; **Today** is a fresh run with today's method (pool fallback off);",
    "**Today + pool fallback** is the same run with the fallback on. A *method* row is a value the fallback changes; a",
    "*drift* row changes only because days passed since the bake (current prices, candles after the bake date).",
    "",
  ].join("\n");
  writeFileSync(args.out, `${header}\n${sections.join("\n")}`);
  console.log(`wrote ${args.out}`);
}

void main();
