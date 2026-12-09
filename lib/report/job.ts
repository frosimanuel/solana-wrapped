import "server-only";
import { randomUUID } from "node:crypto";
import { getBreakerState, recordCoingeckoCalls, recordHeliusCalls } from "@/lib/api/breaker";
import { refundStart } from "@/lib/api/rate-limit";
import { ApiError, ERROR_TABLE } from "@/lib/api/errors";
import { ensureCacheReady, getCache, getCacheMode, isVercelEnv, type CacheMode } from "@/lib/cache";
import { CacheValueTooLargeError } from "@/lib/cache/errors";
import type { Cache } from "@/lib/cache/types";
import {
  INFLIGHT_TTL_SECONDS,
  JOB_TTL_SECONDS,
  LOCK_TTL_SECONDS,
  REPORT_TTL_SECONDS,
  inflightKey,
  jobKey,
  lockKey,
  readLimits,
  reportKey,
  type ReportLimits,
} from "./constants";
import { BudgetExceededError } from "@/lib/clients/fetch-with-budget";
import { createStages } from "./stages/pipeline";
import { createDiagnostics, emptyDiagnostics, logJobFinished } from "./diagnostics";
import {
  reportSchema,
  type JobState,
  type PublicJobState,
  type Stage,
  type StageContext,
  type StageName,
  type ProgressCounts,
  type StageOutput,
} from "./types";

export interface JobDeps {
  readonly cache: Cache;
  readonly mode: CacheMode;
  readonly env: Readonly<Record<string, string | undefined>>;
  readonly now: () => number;
  readonly stages: readonly Stage[];
  readonly limits: ReportLimits;
  readonly ensureReady: () => Promise<void>;
}

export const defaultStages: readonly Stage[] = createStages();

export function defaultDeps(): JobDeps {
  return {
    cache: getCache(),
    mode: getCacheMode(),
    env: process.env,
    now: Date.now,
    stages: defaultStages,
    limits: readLimits(process.env),
    ensureReady: ensureCacheReady,
  };
}

export function toPublicState(state: JobState): PublicJobState {
  const { outputs: _outputs, startCharge: _startCharge, ...rest } = state;
  void _outputs;
  void _startCharge;
  return rest;
}

/**
 * Error codes that give the hourly start back: the address was not a wallet (classify, one cheap call), or the job
 * failed on our side before any report existed. Not WALLET_TOO_LARGE (a retry fails the same way and spends again) and
 * not BUDGET_EXHAUSTED (no new job can start anyway). Spend per connection stays bounded by the step limiter.
 */
const REFUNDABLE_CODES: ReadonlySet<string> = new Set(["NOT_A_WALLET_TOKEN_ACCOUNT", "NOT_A_WALLET_PROGRAM", "STAGE_FAILED", "REPORT_INVALID"]);

function refundKey(jobId: string): string {
  return `refund:start:${jobId}`;
}

/** Once per job (an atomic claim), and never able to turn a finished state into an error response. */
async function refundStartIfEligible(state: JobState, cache: Cache): Promise<void> {
  const code = state.error?.code;
  const isEligible = state.status === "error" && code !== undefined && REFUNDABLE_CODES.has(code) && state.startCharge !== undefined;
  if (!isEligible) return;
  try {
    const first = await cache.setIfAbsent(refundKey(state.jobId), 1, JOB_TTL_SECONDS);
    if (first) await refundStart(cache, state.startCharge as string);
  } catch {
    // Best effort: a lost refund costs one start, a thrown one would hide the real error from the user.
  }
}

function currentStageName(stages: readonly Stage[], index: number): StageName | null {
  return stages[index]?.name ?? null;
}

function num(out: Readonly<Record<string, unknown>> | undefined, key: string): number | undefined {
  const value = out?.[key];
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}

function listLength(out: Readonly<Record<string, unknown>> | undefined, key: string): number | undefined {
  const value = out?.[key];
  return Array.isArray(value) ? value.length : undefined;
}

/** Counts derived from stage outputs (partial state included). Only fields a stage really stored appear. */
export function progressOf(outputs: JobState["outputs"]): { stage: StageName | null; counts?: ProgressCounts } {
  const fetched = outputs["fetch-events"];
  const normalized = outputs.normalize;
  const priced = outputs.price;
  const counts: { transactions?: number; swaps?: number; tokens?: number; months?: number } = {};
  let stage: StageName | null = null;
  const transactions = num(fetched, "kept");
  const months = num(fetched, "monthIndex");
  if (transactions !== undefined) counts.transactions = transactions;
  if (months !== undefined) counts.months = months;
  if (fetched !== undefined) stage = "fetch-events";
  const swaps = num(normalized, "swaps");
  if (swaps !== undefined) {
    counts.swaps = swaps;
    stage = "normalize";
  }
  const tokens = listLength(priced, "fetched");
  if (tokens !== undefined) {
    counts.tokens = tokens;
    stage = "price";
  }
  return Object.keys(counts).length === 0 ? { stage } : { stage, counts };
}

type StateBase = Pick<JobState, "jobId" | "address" | "createdAt" | "startCharge">;

/** The fields every later state of a job keeps from its first one. */
function baseOf(state: JobState): StateBase {
  const charge = state.startCharge === undefined ? {} : { startCharge: state.startCharge };
  return { jobId: state.jobId, address: state.address, createdAt: state.createdAt, ...charge };
}

function buildState(
  base: StateBase,
  patch: Pick<JobState, "status" | "nextStage" | "outputs" | "diagnostics" | "updatedAt"> & Partial<JobState>,
  stages: readonly Stage[],
): JobState {
  return {
    ...base,
    ...patch,
    progress: { done: patch.nextStage, total: stages.length, current: currentStageName(stages, patch.nextStage), ...progressOf(patch.outputs) },
  };
}

export async function getJob(jobId: string, deps: JobDeps = defaultDeps()): Promise<JobState | null> {
  return deps.cache.get<JobState>(jobKey(jobId));
}

export interface StartOptions {
  /** The hourly start counter the start route charged (`checkRateLimit(...).key`). Kept only on a new running job. */
  readonly startCharge?: string;
}

export async function startJob(
  address: string,
  deps: JobDeps = defaultDeps(),
  options: StartOptions = {},
): Promise<{ readonly jobId: string; readonly state: JobState }> {
  const needsRedis = isVercelEnv(deps.env) && deps.mode !== "redis";
  if (needsRedis) throw new ApiError("JOBS_UNAVAILABLE");
  await deps.ensureReady();

  const now = deps.now();
  const cached = await deps.cache.get(reportKey(address));
  const jobId = randomUUID();
  const base = { jobId, address, createdAt: now };

  if (cached !== null) {
    const state = buildState(
      base,
      { status: "done", nextStage: deps.stages.length, outputs: {}, diagnostics: emptyDiagnostics(), updatedAt: now, cached: true },
      deps.stages,
    );
    await deps.cache.set(jobKey(jobId), state, JOB_TTL_SECONDS);
    return { jobId, state };
  }

  // One running job per wallet. A demo-listed wallet with a baked fixture never gets here (the start route serves
  // it first), so there is no breaker exemption: a demo address without a loadable fixture is any other address.
  const running = await findRunningJob(address, deps);
  if (running !== null) return running;

  const breaker = await getBreakerState({ cache: deps.cache, limits: deps.limits, now });
  if (breaker.tripped) throw new ApiError("BUDGET_EXHAUSTED");

  const claimed = await deps.cache.setIfAbsent(inflightKey(address), jobId, INFLIGHT_TTL_SECONDS);
  if (!claimed) {
    const winner = await findRunningJob(address, deps);
    if (winner !== null) return winner;
    await deps.cache.set(inflightKey(address), jobId, INFLIGHT_TTL_SECONDS);
  }

  const charge = options.startCharge === undefined ? {} : { startCharge: options.startCharge };
  const state = buildState(
    base,
    { status: "running", nextStage: 0, outputs: {}, diagnostics: emptyDiagnostics(), updatedAt: now, ...charge },
    deps.stages,
  );
  await deps.cache.set(jobKey(jobId), state, JOB_TTL_SECONDS);
  return { jobId, state };
}

async function findRunningJob(
  address: string,
  deps: JobDeps,
): Promise<{ readonly jobId: string; readonly state: JobState } | null> {
  const existingId = await deps.cache.get<string>(inflightKey(address));
  if (typeof existingId !== "string") return null;
  const state = await deps.cache.get<JobState>(jobKey(existingId));
  const isRunning = state !== null && state.status === "running";
  return isRunning ? { jobId: existingId, state } : null;
}

async function releaseInflight(address: string, jobId: string, cache: Cache): Promise<void> {
  const holder = await cache.get<string>(inflightKey(address));
  if (holder === jobId) await cache.delete(inflightKey(address));
}

function describeFailure(err: unknown): { code: string; message: string } {
  if (err instanceof ApiError) return { code: err.code, message: err.message };
  // A per-job call budget overflow means this wallet is too big for one job. It is not the daily
  // breaker (D-016), so it never says "try again tomorrow".
  if (err instanceof BudgetExceededError) return { code: "WALLET_TOO_LARGE", message: ERROR_TABLE.WALLET_TOO_LARGE.message };
  // So is a stage result too big to keep between steps: the wallet's size, not a busy service or a bug.
  if (err instanceof CacheValueTooLargeError) return { code: "WALLET_TOO_LARGE", message: ERROR_TABLE.WALLET_TOO_LARGE.message };
  // Raw error text can carry URLs or keys; never store it.
  return { code: "STAGE_FAILED", message: "This step failed. Please try again." };
}

async function runStage(state: JobState, stage: Stage, deps: JobDeps): Promise<JobState> {
  const diagnostics = createDiagnostics(state.diagnostics);
  const before = diagnostics.snapshot();
  const started = deps.now();
  const ctx: StageContext = {
    jobId: state.jobId,
    address: state.address,
    outputs: state.outputs,
    cache: diagnostics.instrumentCache(deps.cache),
    env: deps.env,
    diagnostics,
    now: deps.now,
  };

  let output: StageOutput = {};
  let failure: { code: string; message: string } | undefined;
  try {
    output = await stage.run(ctx);
  } catch (err) {
    failure = describeFailure(err);
  }

  if (failure === undefined && output.report !== undefined) {
    const parsed = reportSchema.safeParse(output.report);
    if (parsed.success) {
      await deps.cache.set(reportKey(state.address), parsed.data, REPORT_TTL_SECONDS);
    } else {
      failure = { code: "REPORT_INVALID", message: "The report could not be built. Please try again." };
    }
  }

  for (const provider of ["coingecko", "helius"] as const) {
    diagnostics.addCalls(provider, output.calls?.[provider] ?? 0);
    diagnostics.addCredits(provider, output.credits?.[provider] ?? 0);
  }
  const ms = Math.max(0, deps.now() - started);
  if (failure !== undefined) {
    diagnostics.recordStage({ name: stage.name, ms, status: "error", error: failure });
  } else {
    diagnostics.recordStage({ name: stage.name, ms, status: output.status ?? "ok" });
  }
  const after = diagnostics.snapshot();

  const coingeckoSpent = after.calls.coingecko - before.calls.coingecko;
  const heliusSpent = after.calls.helius - before.calls.helius;
  await recordCoingeckoCalls(deps.cache, coingeckoSpent, deps.now());
  await recordHeliusCalls(deps.cache, heliusSpent, deps.now());

  const base = baseOf(state);
  const updatedAt = deps.now();
  if (failure !== undefined) {
    return buildState(base, { status: "error", nextStage: state.nextStage, outputs: state.outputs, diagnostics: after, updatedAt, error: failure }, deps.stages);
  }

  const outputs =
    output.data === undefined ? state.outputs : { ...state.outputs, [stage.name]: output.data };
  const nextStage = output.repeat === true ? state.nextStage : state.nextStage + 1;
  const isLast = nextStage >= deps.stages.length;
  const finished = isLast || output.done === true;
  return buildState(
    base,
    {
      status: finished ? "done" : "running",
      nextStage: finished ? deps.stages.length : nextStage,
      outputs,
      diagnostics: after,
      updatedAt,
    },
    deps.stages,
  );
}

/**
 * Advance one stage. The step is a claim on `lock:job:{id}` (SET NX, 65 s lease holding a per-step token); a racing or
 * duplicate call gets the current state back and spends nothing. A claim whose function timed out
 * becomes retryable when the lease expires.
 */
export async function stepJob(jobId: string, deps: JobDeps = defaultDeps()): Promise<JobState> {
  const first = await deps.cache.get<JobState>(jobKey(jobId));
  if (first === null) throw new ApiError("JOB_NOT_FOUND");
  if (first.status !== "running") return first;

  const token = randomUUID();
  const claimed = await deps.cache.setIfAbsent(lockKey(jobId), token, LOCK_TTL_SECONDS);
  if (!claimed) return first;

  try {
    // Re-read: a previous holder may have finished between our read and our claim.
    const current = (await deps.cache.get<JobState>(jobKey(jobId))) ?? first;
    if (current.status !== "running") return current;
    const stage = deps.stages[current.nextStage];
    if (stage === undefined) return current;

    // The daily breaker is rechecked on every step, not only at start (MEDIUM-1): a burst of jobs started before
    // the first step landed cannot all run to the end after the budget is spent.
    const breaker = await getBreakerState({ cache: deps.cache, limits: deps.limits, now: deps.now() });
    if (breaker.tripped) {
      const base = baseOf(current);
      const stopped = buildState(
        base,
        {
          status: "error",
          nextStage: current.nextStage,
          outputs: current.outputs,
          diagnostics: current.diagnostics,
          updatedAt: deps.now(),
          error: describeFailure(new ApiError("BUDGET_EXHAUSTED")),
        },
        deps.stages,
      );
      await deps.cache.set(jobKey(jobId), stopped, JOB_TTL_SECONDS);
      await releaseInflight(current.address, jobId, deps.cache);
      return stopped;
    }

    const next = await runStage(current, stage, deps);
    await deps.cache.set(jobKey(jobId), next, JOB_TTL_SECONDS);
    if (next.status === "running") {
      await deps.cache.set(inflightKey(next.address), jobId, INFLIGHT_TTL_SECONDS);
    } else {
      await releaseInflight(next.address, jobId, deps.cache);
      logJobFinished({ jobId, address: next.address, status: next.status, diagnostics: next.diagnostics });
      await refundStartIfEligible(next, deps.cache);
    }
    return next;
  } finally {
    // Compare-and-delete: if the lease expired and another step claimed the stage, its lock is not ours to
    // release. The Cache interface has no atomic compare-and-delete, so this is read-then-delete; the window
    // between the two calls is tiny next to the 65 s lease and the worst case is the lock expiring on its own.
    const holder = await deps.cache.get<string>(lockKey(jobId));
    if (holder === token) await deps.cache.delete(lockKey(jobId));
  }
}
