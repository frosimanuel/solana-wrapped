import { describe, expect, it, vi } from "vitest";
import demoReport from "@/fixtures/report/demo-report.json";
import { progressOf } from "@/lib/report/job";
import { mapErrorCode, runReportJob, type PollProgress } from "@/lib/slides/report-client";

const ADDRESS = "9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM";
const JOB = "11111111-1111-4111-8111-111111111111";

type Route = (url: string, init?: RequestInit) => Response | Promise<Response> | undefined;

function json(body: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", ...headers } });
}
function apiError(code: string, status: number, headers: Record<string, string> = {}): Response {
  return json({ error: { code, message: code } }, status, headers);
}
function state(over: Record<string, unknown>): Record<string, unknown> {
  return { jobId: JOB, address: ADDRESS, status: "running", nextStage: 0, progress: { done: 0, total: 6, current: "classify" }, ...over };
}

/** A fake fetch: each call is answered by the first route that returns a response; calls are recorded. */
function fakeFetch(routes: readonly Route[]): { fetchImpl: typeof fetch; calls: string[] } {
  const calls: string[] = [];
  const fetchImpl = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    calls.push(`${init?.method ?? "GET"} ${url}`);
    for (const route of routes) {
      const res = await route(url, init);
      if (res !== undefined) return res;
    }
    throw new Error(`unexpected call ${init?.method ?? "GET"} ${url}`);
  }) as typeof fetch;
  return { fetchImpl, calls };
}

const noCache: Route = (url, init) => (init?.method === undefined && url === `/api/report/${ADDRESS}` ? apiError("JOB_NOT_FOUND", 404) : undefined);
const start: Route = (url, init) => (init?.method === "POST" && url === "/api/report/start" ? json({ jobId: JOB }, 202) : undefined);
const sleep = vi.fn(async () => {});

describe("runReportJob", () => {
  it("shows a cached report without starting a job", async () => {
    const { fetchImpl, calls } = fakeFetch([
      (url) => (url === `/api/report/${ADDRESS}` ? json({ status: "done", cached: true, report: demoReport }) : undefined),
    ]);
    const out = await runReportJob({ address: ADDRESS, fetchImpl, sleep });
    expect(out.kind).toBe("done");
    expect(out.kind === "done" && out.cached).toBe(true);
    expect(calls).toEqual([`GET /api/report/${ADDRESS}`]);
  });

  it("starts, steps until done, then reads the report", async () => {
    let step = 0;
    const { fetchImpl, calls } = fakeFetch([
      noCache,
      start,
      (url, init) => {
        if (init?.method !== "POST" || url !== `/api/report/${JOB}/step`) return undefined;
        step += 1;
        if (step < 3) return json(state({ nextStage: step, progress: { done: step, total: 6, current: "fetch-events", counts: { transactions: 120 } } }));
        return json(state({ status: "done", nextStage: 6, progress: { done: 6, total: 6, current: null } }));
      },
      (url, init) => (init?.method === undefined && url === `/api/report/${JOB}` ? json({ status: "done", report: demoReport }) : undefined),
    ]);
    const seen: PollProgress[] = [];
    const out = await runReportJob({ address: ADDRESS, fetchImpl, sleep, onProgress: (p) => seen.push(p) });
    expect(out.kind).toBe("done");
    expect(out.kind === "done" && out.jobId).toBe(JOB);
    expect(calls.filter((c) => c.endsWith("/step")).length).toBe(3);
    expect(seen.some((p) => p.counts.transactions === 120)).toBe(true);
  });

  // Layout lane, item 9 (GhPiJ7..., a bot with ~99% failed transactions): one step pages a whole month of full
  // transactions and labels every signed one, so on a high-frequency wallet the step runs past the route's 60 s
  // maxDuration. The platform then answers 504 with a non-JSON body, which read as INTERNAL_ERROR, the generic "try again
  // in a minute". A retry repeats the same over-long step, so a step timeout is the honest "too much activity" case.
  it("maps a step that times out at the platform (504, non-JSON) to the too-much-activity case, not a retry", async () => {
    const { fetchImpl } = fakeFetch([
      noCache,
      start,
      (url, init) =>
        init?.method === "POST" && url === `/api/report/${JOB}/step`
          ? new Response("An error occurred with your deployment\n\nFUNCTION_INVOCATION_TIMEOUT", { status: 504, headers: { "content-type": "text/plain" } })
          : undefined,
    ]);
    const out = await runReportJob({ address: ADDRESS, fetchImpl, sleep });
    expect(out.kind).toBe("error");
    expect(out.kind === "error" && out.error).toBe("wallet-too-large");
    expect(out.kind === "error" && out.code).toBe("STEP_TIMEOUT");
  });

  it("maps the timeout and step-limit codes to the too-much-activity case", () => {
    expect(mapErrorCode("STEP_TIMEOUT")).toBe("wallet-too-large");
    expect(mapErrorCode("FUNCTION_INVOCATION_TIMEOUT")).toBe("wallet-too-large");
    expect(mapErrorCode("WALLET_TOO_LARGE")).toBe("wallet-too-large");
    expect(mapErrorCode("INTERNAL_ERROR")).toBe("unknown");
  });

  it("reads the progress counts with the keys the server really emits", async () => {
    const counts = progressOf({
      "fetch-events": { kept: 321, monthIndex: 4 },
      normalize: { swaps: 90 },
      price: { fetched: ["a", "b"] },
    }).counts;
    expect(counts).toEqual({ transactions: 321, months: 4, swaps: 90, tokens: 2 });
    const { fetchImpl } = fakeFetch([
      noCache,
      start,
      (url, init) =>
        init?.method === "POST" && url === `/api/report/${JOB}/step`
          ? json(state({ status: "done", nextStage: 6, progress: { done: 6, total: 6, current: null, counts } }))
          : undefined,
      (url, init) => (init?.method === undefined && url === `/api/report/${JOB}` ? json({ status: "done", report: demoReport }) : undefined),
    ]);
    const seen: PollProgress[] = [];
    await runReportJob({ address: ADDRESS, fetchImpl, sleep, onProgress: (p) => seen.push(p) });
    expect(seen[0]?.counts).toEqual({ transactions: 321, months: 4, swaps: 90, tokens: 2 });
  });

  it("honors retryAfterMs from a step", async () => {
    const waits: number[] = [];
    let step = 0;
    const { fetchImpl } = fakeFetch([
      noCache,
      start,
      (url, init) => {
        if (init?.method !== "POST" || !url.endsWith("/step")) return undefined;
        step += 1;
        if (step === 1) return json({ ...state({}), retryAfterMs: 1800 });
        return json(state({ status: "done", nextStage: 6, progress: { done: 6, total: 6, current: null } }));
      },
      (url) => (url === `/api/report/${JOB}` ? json({ status: "done", report: demoReport }) : undefined),
    ]);
    await runReportJob({ address: ADDRESS, fetchImpl, sleep: async (ms) => void waits.push(ms) });
    expect(waits).toContain(1800);
  });

  it("returns the rate-limit error with the Retry-After hint and keeps the job id", async () => {
    const { fetchImpl } = fakeFetch([
      noCache,
      start,
      (url, init) => (init?.method === "POST" && url.endsWith("/step") ? apiError("RATE_LIMITED", 429, { "Retry-After": "42" }) : undefined),
    ]);
    const out = await runReportJob({ address: ADDRESS, fetchImpl, sleep });
    expect(out).toEqual({ kind: "error", error: "rate-limit", code: "RATE_LIMITED", retryAfterSeconds: 42, jobId: JOB });
  });

  it("maps JOBS_UNAVAILABLE on start to the jobs-off state", async () => {
    const { fetchImpl } = fakeFetch([
      noCache,
      (url, init) => (init?.method === "POST" && url === "/api/report/start" ? apiError("JOBS_UNAVAILABLE", 503) : undefined),
    ]);
    const out = await runReportJob({ address: ADDRESS, fetchImpl, sleep });
    expect(out).toMatchObject({ kind: "error", error: "jobs-off", code: "JOBS_UNAVAILABLE", jobId: null });
  });

  it("reports a failed job through its error code", async () => {
    const { fetchImpl } = fakeFetch([
      noCache,
      start,
      (url, init) =>
        init?.method === "POST" && url.endsWith("/step")
          ? json(state({ status: "error", error: { code: "STAGE_FAILED", message: "x" } }))
          : undefined,
    ]);
    const out = await runReportJob({ address: ADDRESS, fetchImpl, sleep });
    expect(out).toMatchObject({ kind: "error", error: "unknown", code: "STAGE_FAILED" });
  });

  it("turns a thrown fetch into the offline error", async () => {
    const fetchImpl = (async () => {
      throw new TypeError("network down");
    }) as typeof fetch;
    const out = await runReportJob({ address: ADDRESS, fetchImpl, sleep });
    expect(out).toMatchObject({ kind: "error", error: "offline", code: "NETWORK" });
  });

  it("stalls after the attempt cap and flags slow before that", async () => {
    const { fetchImpl, calls } = fakeFetch([
      noCache,
      start,
      (url, init) => (init?.method === "POST" && url.endsWith("/step") ? json(state({})) : undefined),
    ]);
    const seen: PollProgress[] = [];
    const out = await runReportJob({ address: ADDRESS, fetchImpl, sleep, maxAttempts: 5, slowAfter: 3, onProgress: (p) => seen.push(p) });
    expect(out).toEqual({ kind: "stalled", jobId: JOB });
    expect(calls.filter((c) => c.endsWith("/step")).length).toBe(5);
    expect(seen.some((p) => p.slow)).toBe(true);
    expect(seen[0]?.slow).toBe(false);
  });

  it("resumes an existing job without a cache check or a new start", async () => {
    const { fetchImpl, calls } = fakeFetch([
      (url, init) =>
        init?.method === "POST" && url === `/api/report/${JOB}/step`
          ? json(state({ status: "done", nextStage: 6, progress: { done: 6, total: 6, current: null } }))
          : undefined,
      (url) => (url === `/api/report/${JOB}` ? json({ status: "done", report: demoReport }) : undefined),
    ]);
    const out = await runReportJob({ address: ADDRESS, fetchImpl, sleep, resumeJobId: JOB });
    expect(out.kind).toBe("done");
    expect(calls.some((c) => c.includes("/start"))).toBe(false);
  });

  it("stops when aborted", async () => {
    const controller = new AbortController();
    controller.abort();
    const { fetchImpl } = fakeFetch([]);
    expect(await runReportJob({ address: ADDRESS, fetchImpl, sleep, signal: controller.signal })).toEqual({ kind: "aborted" });
  });
});

describe("mapErrorCode", () => {
  it.each([
    ["INVALID_ADDRESS", "invalid-address"],
    ["INVALID_INPUT", "invalid-address"],
    ["NOT_A_WALLET_TOKEN_ACCOUNT", "not-a-wallet"],
    ["NOT_A_WALLET_PROGRAM", "not-a-wallet"],
    ["JOB_NOT_FOUND", "job-expired"],
    ["REPORT_NOT_READY", "not-ready"],
    ["RATE_LIMITED", "rate-limit"],
    ["BUDGET_EXHAUSTED", "budget-exhausted"],
    ["WALLET_TOO_LARGE", "wallet-too-large"],
    ["CACHE_UNAVAILABLE", "busy"],
    ["JOBS_UNAVAILABLE", "jobs-off"],
    ["INTERNAL_ERROR", "unknown"],
    ["NETWORK", "offline"],
    ["SOMETHING_NEW", "unknown"],
  ])("%s -> %s", (code, expected) => {
    expect(mapErrorCode(code)).toBe(expected);
  });
});

describe("runReportJob URL-encodes the address (LOW-4)", () => {
  it("encodes it in the cached-report fetch", async () => {
    const { fetchImpl, calls } = fakeFetch([(url) => (url.startsWith("/api/report/") ? apiError("JOB_NOT_FOUND", 404) : undefined)]);
    await runReportJob({ address: "a/b?c#d", fetchImpl, sleep });
    expect(calls[0]).toBe("GET /api/report/a%2Fb%3Fc%23d");
  });

  it("encodes ids in the step and report fetches", async () => {
    const { fetchImpl, calls } = fakeFetch([
      (url, init) => (init?.method === undefined && url.startsWith("/api/report/") && !url.includes("?") && url !== `/api/report/${JOB}` ? apiError("JOB_NOT_FOUND", 404) : undefined),
      (url, init) => (init?.method === "POST" && url === "/api/report/start" ? json({ jobId: "x/y" }, 202) : undefined),
      (url, init) => (init?.method === "POST" && url.endsWith("/step") ? json(state({ status: "done" })) : undefined),
      () => apiError("JOB_NOT_FOUND", 404),
    ]);
    await runReportJob({ address: ADDRESS, fetchImpl, sleep });
    expect(calls).toContain("POST /api/report/x%2Fy/step");
    expect(calls).toContain("GET /api/report/x%2Fy");
  });
});

describe("mapErrorCode MISSING_KEY (D-035)", () => {
  it("maps the server code to the missing-key copy", () => {
    expect(mapErrorCode("MISSING_KEY")).toBe("missing-key");
  });
});
