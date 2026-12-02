import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { POST as start } from "@/app/api/report/start/route";
import { GET as getReport } from "@/app/api/report/[id]/route";
import { resetCacheForTesting, setCacheForTesting } from "@/lib/cache";
import { createMemoryCache } from "@/lib/cache/memory";
import { demoJobId } from "@/lib/report/demo";

const DEMO = "11111111111111111111111111111111";
const OTHER = "So11111111111111111111111111111111111111112";
const report = {
  address: DEMO,
  year: 2026,
  generatedAt: "2026-12-01T12:00:00Z",
  sections: [
    { kind: "totals", provenance: { source: "helius", endpoint: "getTransactionsForAddress" }, tradeCount: 3, realizedPnlUsd: 10 },
  ],
};

let dir: string;
beforeEach(() => {
  dir = mkdtempSync(path.join(os.tmpdir(), "demo-reports-"));
  process.env.DEMO_REPORT_DIR = dir;
  process.env.DEMO_WALLETS = DEMO;
  // D-035: a live job needs both provider keys, so a test that starts one declares them (dummy values, never sent).
  process.env.HELIUS_API_KEY = "test-helius-key";
  process.env.COINGECKO_API_KEY = "test-coingecko-key";
  setCacheForTesting(createMemoryCache(), "memory");
});
afterEach(() => {
  rmSync(dir, { recursive: true, force: true });
  delete process.env.DEMO_REPORT_DIR;
  delete process.env.DEMO_WALLETS;
  delete process.env.HELIUS_API_KEY;
  delete process.env.COINGECKO_API_KEY;
  delete process.env.VERCEL;
  resetCacheForTesting();
});

function post(address: string): Request {
  return new Request("http://localhost/api/report/start", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ address }),
  });
}
function ctx(id: string): { params: Promise<{ id: string }> } {
  return { params: Promise.resolve({ id }) };
}

describe("demo reports (D-014)", () => {
  it("serves the committed report by job id without running a job", async () => {
    writeFileSync(path.join(dir, `${DEMO}.json`), JSON.stringify(report));
    const res = await start(post(DEMO));
    expect(res.status).toBe(202);
    const { jobId } = (await res.json()) as { jobId: string };
    expect(jobId).toBe(demoJobId(DEMO));
    const got = await getReport(new Request("http://localhost"), ctx(jobId));
    const body = (await got.json()) as { status: string; cached: boolean; report: { address: string } };
    expect(body.status).toBe("done");
    expect(body.cached).toBe(true);
    expect(body.report.address).toBe(DEMO);
  });

  it("works on Vercel in memory mode, where normal jobs are unavailable", async () => {
    process.env.VERCEL = "1";
    writeFileSync(path.join(dir, `${DEMO}.json`), JSON.stringify(report));
    const res = await start(post(DEMO));
    expect(res.status).toBe(202);
    const normal = await start(post(OTHER));
    expect(normal.status).toBeGreaterThanOrEqual(500);
  });

  it("serves the report straight by address", async () => {
    writeFileSync(path.join(dir, `${DEMO}.json`), JSON.stringify(report));
    const got = await getReport(new Request("http://localhost"), ctx(DEMO));
    expect(got.status).toBe(200);
  });

  it("falls through to a normal job when the file is missing", async () => {
    const res = await start(post(DEMO));
    expect(res.status).toBe(202);
    const { jobId } = (await res.json()) as { jobId: string };
    expect(jobId).not.toBe(demoJobId(DEMO));
  });

  it("ignores an invalid fixture file", async () => {
    writeFileSync(path.join(dir, `${DEMO}.json`), "{not json");
    const res = await start(post(DEMO));
    const { jobId } = (await res.json()) as { jobId: string };
    expect(jobId).not.toBe(demoJobId(DEMO));
  });

  it("does not serve a wallet that is not in DEMO_WALLETS", async () => {
    writeFileSync(path.join(dir, `${OTHER}.json`), JSON.stringify({ ...report, address: OTHER }));
    const res = await start(post(OTHER));
    const { jobId } = (await res.json()) as { jobId: string };
    expect(jobId).not.toBe(demoJobId(OTHER));
  });
});
