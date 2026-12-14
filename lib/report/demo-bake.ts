import "server-only";
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { createMemoryCache } from "@/lib/cache/memory";
import { createCoinGeckoClient } from "@/lib/clients/coingecko";
import { CapReachedError } from "@/lib/clients/errors";
import type { FetchImpl } from "@/lib/clients/fetch-with-budget";
import type { HeliusClient } from "@/lib/clients/helius";
import { toSlideViewModel } from "@/lib/slides/view-model";
import { rerenderReport } from "../../scripts/rerender-punchlines";
import type { Diagnostics } from "./diagnostics";
import { DEFAULT_LIMITS, reportKey } from "./constants";
import { DEMO_REPORT_DIR } from "./demo";
import { getJob, startJob, stepJob, type JobDeps } from "./job";
import { readNfts } from "./nfts";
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

export interface NftsPatchOptions {
  /** Where the existing fixture and its meta are read from (default: the fixture dir). */
  readonly fromDir?: string;
  /** Where the patched pair is written (default: the fixture dir). */
  readonly outDir: string;
  readonly client: Pick<HeliusClient, "getAssetsByOwner" | "usage">;
  readonly now?: () => number;
}

export interface NftsPatchResult {
  readonly file: string;
  /** True when `extras.nfts` was written; false when the page could not be trusted (the field stays absent, `reason` says why). */
  readonly patched: boolean;
  readonly reason?: "page full" | "malformed items";
  readonly calls: number;
}

/** The DAS call failed (budget, HTTP, key, shape). Nothing was written for this wallet, so nothing can be promoted. */
export class NftsPatchError extends Error {
  override readonly name = "NftsPatchError";
}

type Json = Record<string, unknown>;

/**
 * `demo:bake --nfts-only`: adds `extras.nfts` to an already baked fixture with one DAS call, then re-renders the stored
 * punchlines and metrics from the patched report (same path as scripts/rerender-punchlines.ts). Nothing else changes.
 * The meta is copied with `nftsPatchedAt` and `nftsCalls` added (promotePair reads only `address` from it).
 */
export async function patchNftsFixture(address: string, options: NftsPatchOptions): Promise<NftsPatchResult> {
  const now = options.now ?? Date.now;
  const fromDir = path.resolve(process.cwd(), options.fromDir ?? DEMO_REPORT_DIR);
  const outDir = path.resolve(process.cwd(), options.outDir);
  const fixture = JSON.parse(readFileSync(path.join(fromDir, `${address}.json`), "utf8")) as Json;
  const meta = JSON.parse(readFileSync(path.join(fromDir, `${address}.meta.json`), "utf8")) as Json;
  const callsBefore = options.client.usage().calls;
  const read = await readNfts(options.client, address, now);
  const calls = options.client.usage().calls - callsBefore;
  if (read.kind === "failed") throw new NftsPatchError(`${address}: DAS call failed after ${calls} call(s): ${read.error}`);
  const nfts = read.kind === "summary" ? read.summary : null;
  const patched: Json = { ...fixture };
  if (nfts !== null) patched.extras = { ...((fixture.extras as Json | undefined) ?? {}), nfts };
  // Same selection path as the pipeline's render stage: punchlines from rerenderReport, numeric metrics and bestMoment from the view model.
  const rendered = rerenderReport(patched);
  const vm = toSlideViewModel(reportSchema.parse(patched));
  const metrics: Record<string, number | boolean> = {};
  for (const [key, value] of Object.entries(vm.metrics)) if (typeof value === "number" || typeof value === "boolean") metrics[key] = value;
  const withMetrics: Json = { ...rendered, metrics, bestMoment: vm.bestMoment };
  const report = reportSchema.parse(withMetrics);
  const nextMeta: Json = { ...meta, nftsPatchedAt: new Date(now()).toISOString(), nftsCalls: calls };
  mkdirSync(outDir, { recursive: true });
  const file = path.join(outDir, `${address}.json`);
  writeFileSync(file, `${JSON.stringify(report, null, 2)}\n`);
  writeFileSync(path.join(outDir, `${address}.meta.json`), `${JSON.stringify(nextMeta, null, 2)}\n`);
  if (read.kind === "untrustworthy") return { file, patched: false, reason: read.reason, calls };
  return { file, patched: true, calls };
}

/** Calls each wallet may spend in `--nfts-only`: the one DAS call plus two retries. Budgeted per wallet, never shared. */
export const NFTS_PATCH_CALLS_PER_WALLET = 3;

export interface NftsTargetResult {
  readonly address: string;
  readonly outcome: "patched" | "untrustworthy" | "failed";
  readonly calls: number;
  readonly file?: string;
  readonly reason?: string;
  readonly error?: string;
}

/**
 * `--nfts-only` over several wallets. `makeClient` is called once per wallet, so each one gets its own call budget and one
 * wallet's retries can never starve the next. A failed wallet is reported as failed and has nothing written for it.
 */
export async function patchNftsTargets(
  addresses: readonly string[],
  options: Omit<NftsPatchOptions, "client"> & { readonly makeClient: () => Pick<HeliusClient, "getAssetsByOwner" | "usage"> },
): Promise<readonly NftsTargetResult[]> {
  const results: NftsTargetResult[] = [];
  for (const address of addresses) {
    const client = options.makeClient();
    try {
      const r = await patchNftsFixture(address, { ...options, client });
      const outcome = r.patched ? "patched" : "untrustworthy";
      results.push({ address, outcome, calls: r.calls, file: r.file, ...(r.reason === undefined ? {} : { reason: r.reason }) });
    } catch (err) {
      results.push({ address, outcome: "failed", calls: client.usage().calls, error: err instanceof Error ? err.message : "unknown error" });
    }
  }
  return results;
}
