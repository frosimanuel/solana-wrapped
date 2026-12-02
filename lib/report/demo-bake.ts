import "server-only";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { createMemoryCache } from "@/lib/cache/memory";
import type { Diagnostics } from "./diagnostics";
import { DEFAULT_LIMITS, reportKey } from "./constants";
import { DEMO_REPORT_DIR } from "./demo";
import { getJob, startJob, stepJob, type JobDeps } from "./job";
import { createStages } from "./stages/pipeline";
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

export type PipelineRunner = (address: string, env: Readonly<Record<string, string | undefined>>) => Promise<PipelineRun>;

const MAX_STEPS = 400;

/** The real pipeline over a throwaway memory cache: the same stages the API runs. */
export const runLivePipeline: PipelineRunner = async (address, env) => {
  const cache = createMemoryCache();
  const deps: JobDeps = {
    cache,
    mode: "memory",
    env,
    now: Date.now,
    stages: createStages(),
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
}

/** Runs the pipeline for one wallet and writes <address>.json plus <address>.meta.json. Returns the report path. */
export async function bakeWallet(address: string, options: BakeOptions): Promise<string> {
  const guard = bakeGuard(options.env);
  if (!guard.ok) throw new Error(guard.reason);
  const run = options.run ?? runLivePipeline;
  const now = options.now ?? Date.now;
  const outDir = path.resolve(process.cwd(), options.outDir ?? DEMO_REPORT_DIR);
  const result = await run(address, options.env);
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
