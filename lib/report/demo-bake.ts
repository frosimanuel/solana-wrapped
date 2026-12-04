import "server-only";
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { createMemoryCache } from "@/lib/cache/memory";
import { createCoinGeckoClient } from "@/lib/clients/coingecko";
import { CapReachedError } from "@/lib/clients/errors";
import type { FetchImpl } from "@/lib/clients/fetch-with-budget";
import type { Diagnostics } from "./diagnostics";
import { DEFAULT_LIMITS, reportKey } from "./constants";
import { DEMO_REPORT_DIR } from "./demo";
import { getJob, startJob, stepJob, type JobDeps } from "./job";
import { createStages, defaultStageDeps } from "./stages/pipeline";
import { reportSchema, type Report } from "./types";

/** Baking spends real provider credits, so it needs an explicit live flag and both keys. */
export function bakeGuard(env: Readonly<Record<string, string | undefined>>): { readonly ok: true } | { readonly ok: false; readonly reason: string } {
  if (env.SMOKE_LIVE !== "1") return { ok: false, reason: "demo:bake spends real credits: set SMOKE_LIVE=1" };
  const missing = ["HELIUS_API_KEY", "COINGECKO_API_KEY"].filter((name) => (env[name] ?? "") === "");
  // Names only, never values.
  if (missing.length > 0) return { ok: false, reason: `missing keys: ${missing.join(", ")}` };
  return { ok: true };
}

export interface PipelineRun {
  readonly report: Report;
  readonly diagnostics: Diagnostics;
  readonly cacheMode: string;
}

/** One wallet's CoinGecko budget across every client the stages create. `spent` is read back by the caller, also after a failure. */
export interface CallLimit {
  readonly max: number;
  spent: number;
}

/** Counts every HTTP attempt against `limit` and throws before the call that would pass it. */
export function cappedFetch(inner: FetchImpl, limit: CallLimit): FetchImpl {
  return async (input, init) => {
    if (limit.spent >= limit.max) throw new CapReachedError(limit.max);
    limit.spent += 1;
    return inner(input, init);
  };
}

export type PipelineRunner = (address: string, env: Readonly<Record<string, string | undefined>>, limit?: CallLimit) => Promise<PipelineRun>;

const MAX_STEPS = 400;

/** The real pipeline over a throwaway memory cache: the same stages the API runs. */
export const runLivePipeline: PipelineRunner = async (address, env, limit) => {
  const cache = createMemoryCache();
  const stages =
    limit === undefined
      ? createStages()
      : createStages({
          ...defaultStageDeps,
          makeCoinGecko: (stageEnv, stageCache) => createCoinGeckoClient({ env: stageEnv, cache: stageCache, fetchImpl: cappedFetch(fetch, limit) }),
        });
  const deps: JobDeps = {
    cache,
    mode: "memory",
    env,
    now: Date.now,
    stages,
    limits: DEFAULT_LIMITS,
    ensureReady: async () => undefined,
  };
  const { jobId } = await startJob(address, deps);
  let state = await getJob(jobId, deps);
  for (let i = 0; i < MAX_STEPS && state?.status === "running"; i += 1) state = await stepJob(jobId, deps);
  if (state === null || state.status !== "done") throw new Error(`bake failed for ${address}: ${state?.error?.code ?? "did not finish"}`);
  const report = reportSchema.parse(await cache.get(reportKey(address)));
  return { report, diagnostics: state.diagnostics, cacheMode: "memory" };
};

export interface BakeMeta {
  readonly address: string;
  readonly bakedAt: string;
  readonly calls: Diagnostics["calls"];
  readonly byStage: Diagnostics["byStage"];
  readonly credits: Diagnostics["credits"];
  readonly cacheMode: string;
}

export interface BakeOptions {
  readonly env: Readonly<Record<string, string | undefined>>;
  readonly outDir?: string;
  readonly run?: PipelineRunner;
  readonly now?: () => number;
  /** Per-wallet CoinGecko cap (wave-c.md 3.4: 1.25x the cost-model estimate). Read `limit.spent` afterwards. */
  readonly limit?: CallLimit;
}

/** Runs the pipeline for one wallet and writes <address>.json plus <address>.meta.json. Returns the report path. */
export async function bakeWallet(address: string, options: BakeOptions): Promise<string> {
  const guard = bakeGuard(options.env);
  if (!guard.ok) throw new Error(guard.reason);
  const run = options.run ?? runLivePipeline;
  const now = options.now ?? Date.now;
  const outDir = path.resolve(process.cwd(), options.outDir ?? DEMO_REPORT_DIR);
  const result = await run(address, options.env, options.limit);
  const report = reportSchema.parse(result.report);
  const meta: BakeMeta = {
    address,
    bakedAt: new Date(now()).toISOString(),
    calls: result.diagnostics.calls,
    byStage: result.diagnostics.byStage,
    credits: result.diagnostics.credits,
    cacheMode: result.cacheMode,
  };
  mkdirSync(outDir, { recursive: true });
  const reportPath = path.join(outDir, `${address}.json`);
  writeFileSync(reportPath, `${JSON.stringify(report, null, 2)}\n`);
  writeFileSync(path.join(outDir, `${address}.meta.json`), `${JSON.stringify(meta, null, 2)}\n`);
  return reportPath;
}

export type PromoteResult = { readonly ok: true } | { readonly ok: false; readonly reason: string };

/**
 * Copies one wallet's report and meta from a scratch bake dir into the fixture dir, only as a validated pair
 * (wave-c.md 3.4 step 3): both files exist, the report parses, the meta is this wallet's, the Wave C fields are in.
 * Anything else leaves the destination (the old fixture) untouched.
 */
export function promotePair(fromDir: string, toDir: string, address: string): PromoteResult {
  const reportFile = path.join(fromDir, `${address}.json`);
  const metaFile = path.join(fromDir, `${address}.meta.json`);
  if (!existsSync(reportFile) || !existsSync(metaFile)) return { ok: false, reason: "report and meta must both exist" };
  const parsed = reportSchema.safeParse(JSON.parse(readFileSync(reportFile, "utf8")));
  if (!parsed.success) return { ok: false, reason: "report does not parse with reportSchema" };
  if (parsed.data.address !== address) return { ok: false, reason: "report is for another wallet" };
  const meta = JSON.parse(readFileSync(metaFile, "utf8")) as { address?: string };
  if (meta.address !== address) return { ok: false, reason: "meta is for another wallet" };
  const extras = parsed.data.extras as Record<string, unknown> | undefined;
  // firstSwap is honestly absent when the history window was truncated (the real first swap is unknown); lastSwap is always there.
  const truncated = (parsed.data as { coverage?: { truncated?: boolean } }).coverage?.truncated === true;
  const missingMark = extras?.lastSwap === undefined || (extras?.firstSwap === undefined && !truncated);
  if (missingMark) return { ok: false, reason: "extras.firstSwap or lastSwap missing: not a Wave C bake" };
  mkdirSync(toDir, { recursive: true });
  copyFileSync(reportFile, path.join(toDir, `${address}.json`));
  copyFileSync(metaFile, path.join(toDir, `${address}.meta.json`));
  return { ok: true };
}
