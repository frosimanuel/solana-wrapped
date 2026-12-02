import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";
import type { Stage, StageName } from "@/lib/report/types";

vi.mock("@/lib/report/stages/pipeline", () => ({
  createStages: (): readonly Stage[] =>
    (["classify", "fetch-events", "normalize", "price", "metrics", "render"] as readonly StageName[]).map((name) => ({
      name,
      async run() {
        return { data: { stub: true } };
      },
    })),
}));
import { POST as start } from "@/app/api/report/start/route";
import { resetCacheForTesting, setCacheForTesting } from "@/lib/cache";
import { createMemoryCache } from "@/lib/cache/memory";
import type { Cache } from "@/lib/cache/types";
import { BAKED_DEMO_WALLETS, reportKey } from "@/lib/report/constants";
import { demoJobId } from "@/lib/report/demo";

const LIVE = "11111111111111111111111111111111";
const FAKE_KEY = "sk-test-do-not-leak-0123456789";

function post(address: string, ip = "9.9.9.9"): Request {
  return new Request("http://localhost/api/report/start", {
    method: "POST",
    headers: { "content-type": "application/json", "x-forwarded-for": ip },
    body: JSON.stringify({ address }),
  });
}

let cache: Cache;
beforeEach(() => {
  cache = createMemoryCache();
  setCacheForTesting(cache, "memory");
  delete process.env.DEMO_WALLETS;
  delete process.env.HELIUS_API_KEY;
  delete process.env.COINGECKO_API_KEY;
  delete process.env.VERCEL;
  process.env.START_LIMIT_PER_HOUR = "1";
});
afterEach(() => {
  delete process.env.START_LIMIT_PER_HOUR;
  delete process.env.HELIUS_API_KEY;
  delete process.env.COINGECKO_API_KEY;
  resetCacheForTesting();
});

async function codeOf(res: Response): Promise<{ code: string; message: string }> {
  return ((await res.json()) as { error: { code: string; message: string } }).error;
}

describe("POST /api/report/start without provider keys (D-035)", () => {
  it("answers MISSING_KEY for a wallet that needs a live job, when both keys are missing", async () => {
    const res = await start(post(LIVE));
    expect(res.status).toBe(503);
    expect((await codeOf(res)).code).toBe("MISSING_KEY");
  });

  it("answers MISSING_KEY when only the Helius key is missing", async () => {
    process.env.COINGECKO_API_KEY = FAKE_KEY;
    expect((await codeOf(await start(post(LIVE)))).code).toBe("MISSING_KEY");
  });

  it("answers MISSING_KEY when only the CoinGecko key is missing", async () => {
    process.env.HELIUS_API_KEY = FAKE_KEY;
    expect((await codeOf(await start(post(LIVE)))).code).toBe("MISSING_KEY");
  });

  it("spends no rate-limit count: three refusals in a row, and the limit of 1 is still unspent", async () => {
    for (let i = 0; i < 3; i += 1) expect((await start(post(LIVE))).status).toBe(503);
    process.env.HELIUS_API_KEY = FAKE_KEY;
    process.env.COINGECKO_API_KEY = FAKE_KEY;
    expect((await start(post(LIVE))).status).toBe(202);
  });

  it("creates no job", async () => {
    await start(post(LIVE));
    expect(await cache.get(`inflight:${LIVE}`)).toBeNull();
  });

  it("never puts a key value or the variable values in the body", async () => {
    process.env.COINGECKO_API_KEY = FAKE_KEY;
    const text = await (await start(post(LIVE))).text();
    expect(text).not.toContain(FAKE_KEY);
  });

  it("still serves a baked wallet with no keys", async () => {
    const baked = BAKED_DEMO_WALLETS[0] as string;
    const res = await start(post(baked));
    expect(res.status).toBe(202);
    expect(((await res.json()) as { jobId: string }).jobId).toBe(demoJobId(baked));
  });

  it("still lets a wallet through that already has a cached report", async () => {
    await cache.set(reportKey(LIVE), { address: LIVE, year: 2026, generatedAt: "2026-12-01T12:00:00Z", sections: [] }, 600);
    expect((await start(post(LIVE))).status).toBe(202);
  });
});
