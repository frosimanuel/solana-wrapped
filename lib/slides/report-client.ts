import { reportSchema, type ProgressCounts, type Report } from "@/lib/report/types";
import type { ErrorCase } from "@/lib/slides/copy";

/** Browser side of the report job: cache check, start, step until done. Pure over an injected fetch and sleep. */

/** Same shape the server emits in `progress.counts`; imported so the two sides cannot drift. */
export type PollCounts = ProgressCounts;

export interface PollProgress {
  readonly jobId: string | null;
  /** Name of the stage the job is on, null before the first state or after the last. */
  readonly current: string | null;
  readonly done: number;
  readonly total: number;
  /** Only numbers the job state really carries (`progress.counts`); never invented. */
  readonly counts: PollCounts;
  /** True once the job ran past `slowAfter` steps. The loop keeps going. */
  readonly slow: boolean;
}

export type PollOutcome =
  | { readonly kind: "done"; readonly report: Report; readonly jobId: string | null; readonly cached: boolean }
  | {
      readonly kind: "error";
      readonly error: ErrorCase;
      readonly code: string;
      readonly retryAfterSeconds?: number;
      readonly jobId: string | null;
    }
  /** The attempt cap was reached. The job may still finish; resume it with `resumeJobId`. */
  | { readonly kind: "stalled"; readonly jobId: string }
  | { readonly kind: "aborted" };

export interface PollOptions {
  readonly address: string;
  readonly fetchImpl?: typeof fetch;
  readonly sleep?: (ms: number) => Promise<void>;
  readonly onProgress?: (progress: PollProgress) => void;
  readonly maxAttempts?: number;
  readonly slowAfter?: number;
  readonly resumeJobId?: string;
  readonly signal?: AbortSignal;
}

export const DEFAULT_MAX_ATTEMPTS = 90;
export const DEFAULT_SLOW_AFTER = 25;
/** Wait applied when a step returned the same state as before (another call holds the 30 s lease). */
const LEASE_WAIT_MS = 1500;

const ERROR_CASES: Readonly<Record<string, ErrorCase>> = {
  INVALID_ADDRESS: "invalid-address",
  INVALID_INPUT: "invalid-address",
  NOT_A_WALLET_TOKEN_ACCOUNT: "not-a-wallet",
  NOT_A_WALLET_PROGRAM: "not-a-wallet",
  JOB_NOT_FOUND: "job-expired",
  REPORT_NOT_READY: "not-ready",
  RATE_LIMITED: "rate-limit",
  BUDGET_EXHAUSTED: "budget-exhausted",
  WALLET_TOO_LARGE: "wallet-too-large",
  // A step the platform killed at the route's maxDuration (60 s). It would only repeat: too much activity, not a retry.
  STEP_TIMEOUT: "wallet-too-large",
  FUNCTION_INVOCATION_TIMEOUT: "wallet-too-large",
  CACHE_UNAVAILABLE: "busy",
  JOBS_UNAVAILABLE: "jobs-off",
  MISSING_KEY: "missing-key",
  INTERNAL_ERROR: "unknown",
};

export function mapErrorCode(code: string): ErrorCase {
  if (code === "NETWORK") return "offline";
  return ERROR_CASES[code] ?? "unknown";
}

function defaultSleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

/** HTTP statuses a platform timeout answers with (Vercel: 504 FUNCTION_INVOCATION_TIMEOUT), with no JSON body of ours. */
const TIMEOUT_STATUSES: ReadonlySet<number> = new Set([504, 408]);

/** The error code of a failed step: our own JSON code, else a timeout when the platform cut the step off. */
function stepErrorCodeOf(response: Response, body: unknown): string {
  const code = errorCodeOf(body);
  const isPlatformTimeout = code === "INTERNAL_ERROR" && TIMEOUT_STATUSES.has(response.status);
  return isPlatformTimeout ? "STEP_TIMEOUT" : code;
}

function errorCodeOf(body: unknown): string {
  if (!isRecord(body) || !isRecord(body.error)) return "INTERNAL_ERROR";
  return typeof body.error.code === "string" ? body.error.code : "INTERNAL_ERROR";
}

function retryAfterOf(response: Response): number | undefined {
  const raw = response.headers.get("Retry-After");
  if (raw === null) return undefined;
  const seconds = Number(raw);
  return Number.isFinite(seconds) && seconds >= 0 ? Math.ceil(seconds) : undefined;
}

function countsOf(progress: unknown): PollCounts {
  if (!isRecord(progress) || !isRecord(progress.counts)) return {};
  const raw = progress.counts;
  const pick = (key: keyof ProgressCounts): number | undefined => {
    const value = raw[key];
    return typeof value === "number" && Number.isFinite(value) ? value : undefined;
  };
  const transactions = pick("transactions");
  const swaps = pick("swaps");
  const tokens = pick("tokens");
  const months = pick("months");
  return {
    ...(transactions === undefined ? {} : { transactions }),
    ...(swaps === undefined ? {} : { swaps }),
    ...(tokens === undefined ? {} : { tokens }),
    ...(months === undefined ? {} : { months }),
  };
}

function parseReport(body: unknown): Report | null {
  if (!isRecord(body)) return null;
  const parsed = reportSchema.safeParse(body.report);
  return parsed.success ? parsed.data : null;
}

export async function runReportJob(options: PollOptions): Promise<PollOutcome> {
  const { address, signal, onProgress, resumeJobId } = options;
  const fetchImpl = options.fetchImpl ?? fetch;
  const sleep = options.sleep ?? defaultSleep;
  const maxAttempts = options.maxAttempts ?? DEFAULT_MAX_ATTEMPTS;
  const slowAfter = options.slowAfter ?? DEFAULT_SLOW_AFTER;
  let jobId: string | null = resumeJobId ?? null;

  function fail(code: string, retryAfterSeconds?: number): PollOutcome {
    return {
      kind: "error",
      error: mapErrorCode(code),
      code,
      ...(retryAfterSeconds === undefined ? {} : { retryAfterSeconds }),
      jobId,
    };
  }

  async function fetchJobReport(id: string): Promise<PollOutcome> {
    const response = await fetchImpl(`/api/report/${encodeURIComponent(id)}`, { cache: "no-store", ...(signal ? { signal } : {}) });
    const body = await readJson(response);
    if (!response.ok) return fail(errorCodeOf(body));
    const report = parseReport(body);
    if (report === null) return fail("INTERNAL_ERROR");
    return { kind: "done", report, jobId: id, cached: false };
  }

  try {
    if (resumeJobId === undefined) {
      // Fast path: a finished report for this address is shown at once. Any miss or failure falls through to start.
      try {
        const cachedResponse = await fetchImpl(`/api/report/${encodeURIComponent(address)}`, { cache: "no-store", ...(signal ? { signal } : {}) });
        if (cachedResponse.ok) {
          const report = parseReport(await readJson(cachedResponse));
          if (report !== null) return { kind: "done", report, jobId: null, cached: true };
        }
      } catch (err) {
        if (signal?.aborted) throw err;
      }

      const startResponse = await fetchImpl("/api/report/start", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ address }),
        ...(signal ? { signal } : {}),
      });
      const startBody = await readJson(startResponse);
      if (!startResponse.ok) return fail(errorCodeOf(startBody), retryAfterOf(startResponse));
      if (!isRecord(startBody) || typeof startBody.jobId !== "string") return fail("INTERNAL_ERROR");
      jobId = startBody.jobId;
    }

    const id = jobId as string;
    let lastNextStage = -1;
    for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
      if (signal?.aborted) return { kind: "aborted" };

      const stepResponse = await fetchImpl(`/api/report/${encodeURIComponent(id)}/step`, { method: "POST", ...(signal ? { signal } : {}) });
      const stepBody = await readJson(stepResponse);
      if (!stepResponse.ok) return fail(stepErrorCodeOf(stepResponse, stepBody), retryAfterOf(stepResponse));
      if (!isRecord(stepBody)) return fail("INTERNAL_ERROR");

      const progress = isRecord(stepBody.progress) ? stepBody.progress : {};
      onProgress?.({
        jobId: id,
        current: typeof progress.current === "string" ? progress.current : null,
        done: typeof progress.done === "number" ? progress.done : 0,
        total: typeof progress.total === "number" ? progress.total : 0,
        counts: countsOf(progress),
        slow: attempt >= slowAfter,
      });

      if (stepBody.status === "error") {
        const code = isRecord(stepBody.error) && typeof stepBody.error.code === "string" ? stepBody.error.code : "INTERNAL_ERROR";
        return fail(code);
      }
      if (stepBody.status === "done") return fetchJobReport(id);

      const nextStage = typeof stepBody.nextStage === "number" ? stepBody.nextStage : -1;
      const retryAfterMs = typeof stepBody.retryAfterMs === "number" ? stepBody.retryAfterMs : undefined;
      const unchanged = nextStage === lastNextStage;
      lastNextStage = nextStage;
      const waitMs = retryAfterMs ?? (unchanged ? LEASE_WAIT_MS : 0);
      if (waitMs > 0) await sleep(waitMs);
    }
    return { kind: "stalled", jobId: id };
  } catch {
    if (signal?.aborted) return { kind: "aborted" };
    return fail("NETWORK");
  }
}
