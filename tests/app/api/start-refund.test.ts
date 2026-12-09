import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Stage, StageName } from "@/lib/report/types";

// Busy-wallet lane, goal 3: a start that ends as "not a wallet", or fails on our side before any report exists, gives
// the hourly start back, once per job. A wallet that is simply too large, a finished report and a running job keep it.
const behaviour = vi.hoisted(() => ({ classify: "ok" as "ok" | "not-a-wallet" | "stage-failed" | "too-large" }));

vi.mock("@/lib/report/stages/pipeline", async () => {
  const { ApiError } = await import("@/lib/api/errors");
  const { BudgetExceededError } = await import("@/lib/clients/fetch-with-budget");
  return {
    createStages: (): readonly Stage[] =>
      (["classify", "fetch-events", "normalize", "price", "metrics", "render"] as readonly StageName[]).map((name) => ({
        name,
        async run() {
          if (name === "classify" && behaviour.classify === "not-a-wallet") throw new ApiError("NOT_A_WALLET_PROGRAM");
          if (name === "classify" && behaviour.classify === "stage-failed") throw new Error("boom");
          if (name === "classify" && behaviour.classify === "too-large") throw new BudgetExceededError("helius", 200);
          return { data: { stub: true } };
        },
      })),
  };
});
import { POST as start } from "@/app/api/report/start/route";
import { POST as step } from "@/app/api/report/[id]/step/route";
import { setCacheForTesting } from "@/lib/cache";
import { createMemoryCache } from "@/lib/cache/memory";

const PROGRAM = "JUP6LkbZbjS1jKKwapdHNy74zcZ3tLUZoi5QNyVTaV4";
const OTHER = "11111111111111111111111111111111";
const IP = { "x-forwarded-for": "7.7.7.7" };

function post(url: string, body: unknown): Request {
  return new Request(`http://localhost${url}`, { method: "POST", headers: { "content-type": "application/json", ...IP }, body: JSON.stringify(body) });
}

async function startJob(address: string): Promise<Response> {
  return start(post("/api/report/start", { address }));
}

async function stepOnce(jobId: string): Promise<{ status: string; error?: { code: string } }> {
  const res = await step(post(`/api/report/${jobId}/step`, {}), { params: Promise.resolve({ id: jobId }) });
  return (await res.json()) as { status: string; error?: { code: string } };
}

async function jobIdOf(res: Response): Promise<string> {
  return ((await res.json()) as { jobId: string }).jobId;
}

beforeEach(() => {
  setCacheForTesting(createMemoryCache(), "memory");
  delete process.env.DEMO_WALLETS;
  process.env.HELIUS_API_KEY = "test-helius-key";
  process.env.COINGECKO_API_KEY = "test-coingecko-key";
  process.env.START_LIMIT_PER_HOUR = "1";
  delete process.env.STEP_LIMIT_PER_HOUR;
  delete process.env.VERCEL;
  behaviour.classify = "ok";
});

describe("hourly start refunds", () => {
  it("a job that ends as NOT_A_WALLET in classify gives its start back, so the user can paste the right wallet", async () => {
    behaviour.classify = "not-a-wallet";
    const first = await startJob(PROGRAM);
    expect(first.status).toBe(202);
    const ended = await stepOnce(await jobIdOf(first));
    expect(ended.status).toBe("error");
    expect(ended.error?.code).toBe("NOT_A_WALLET_PROGRAM");
    behaviour.classify = "ok";
    expect((await startJob(OTHER)).status).toBe(202);
  });

  it("refunds once per job: stepping the finished job again gives nothing more back", async () => {
    behaviour.classify = "not-a-wallet";
    const jobId = await jobIdOf(await startJob(PROGRAM));
    await stepOnce(jobId);
    await stepOnce(jobId);
    await stepOnce(jobId);
    behaviour.classify = "ok";
    expect((await startJob(OTHER)).status).toBe(202);
    // One refund only: the limit of 1 holds again.
    expect((await startJob(PROGRAM)).status).toBe(429);
  });

  it("a failure on our side before any report (STAGE_FAILED) gives the start back", async () => {
    behaviour.classify = "stage-failed";
    const ended = await stepOnce(await jobIdOf(await startJob(PROGRAM)));
    expect(ended.error?.code).toBe("STAGE_FAILED");
    expect((await startJob(OTHER)).status).toBe(202);
  });

  it("a wallet too large for us keeps the start charged (a retry would fail the same way)", async () => {
    behaviour.classify = "too-large";
    const ended = await stepOnce(await jobIdOf(await startJob(PROGRAM)));
    expect(ended.error?.code).toBe("WALLET_TOO_LARGE");
    expect((await startJob(OTHER)).status).toBe(429);
  });

  it("a job that is still running or finished fine keeps the start charged", async () => {
    const jobId = await jobIdOf(await startJob(OTHER));
    await stepOnce(jobId);
    expect((await startJob(PROGRAM)).status).toBe(429);
  });

  it("never shows the charge key in the public job state", async () => {
    behaviour.classify = "not-a-wallet";
    const ended = await stepOnce(await jobIdOf(await startJob(PROGRAM)));
    expect(JSON.stringify(ended)).not.toContain("rl:");
    expect(Object.keys(ended)).not.toContain("startCharge");
  });
});
