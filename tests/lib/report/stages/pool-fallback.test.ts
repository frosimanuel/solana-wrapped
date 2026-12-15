// Launch-pool OHLCV fallback in the price stage: days before the token series starts come from the token's earliest pool.
import { describe, expect, it } from "vitest";
import { createMemoryCache } from "@/lib/cache/memory";
import { coingeckoFamilyOf, createCoinGeckoClient } from "@/lib/clients/coingecko";
import type { FetchImpl } from "@/lib/clients/fetch-with-budget";
import { createDiagnostics } from "@/lib/report/diagnostics";
import { POOL_OHLCV_METHOD } from "@/lib/report/pricing/constants";
import { buildOnchainSeries } from "@/lib/report/pricing/price-series";
import { counterfactualProvenance } from "@/lib/report/pricing/provenance";
import { createStages, defaultStageDeps, type StageDeps } from "@/lib/report/stages/pipeline";
import type { StageContext, StageOutput } from "@/lib/report/types";
import type { SwapEvent } from "@/lib/events/types";

const ADDRESS = "FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND";
const NOW = Date.UTC(2026, 11, 1, 12);
const DAY = 86_400;
const WSOL = "So11111111111111111111111111111111111111112";
const MINT_A = "AaAaAaAaAaAaAaAaAaAaAaAaAaAaAaAaAaAaAaAaAaAa";
const MINT_B = "BbBbBbBbBbBbBbBbBbBbBbBbBbBbBbBbBbBbBbBbBbBb";
const POOL_A = "PqqAaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa";
const POOL_B = "PqqBbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb";
const TOKEN_CLOSE = 0.001;
const POOL_CLOSE = 0.0005;

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
}

function dayStart(offsetDays: number): number {
  return Math.floor(NOW / 1000 / DAY) * DAY + offsetDays * DAY;
}

function candles(fromOffset: number, toOffset: number, close: number): number[][] {
  const list: number[][] = [];
  for (let d = fromOffset; d <= toOffset; d += 1) list.push([dayStart(d), close, close, close, close, 5000]);
  return list.reverse();
}

interface Scenario {
  /** Token OHLCV per mint: null is a 404. */
  readonly token: Readonly<Record<string, number[][] | null>>;
  readonly poolsStatus?: number;
}

interface Run {
  readonly out: StageOutput;
  readonly urls: string[];
  readonly cache: ReturnType<typeof createMemoryCache>;
  readonly jobId: string;
}

function fakeFetch(s: Scenario, urls: string[]): FetchImpl {
  return async (input) => {
    const url = new URL(String(input));
    urls.push(String(input));
    const family = coingeckoFamilyOf(String(input));
    if (url.pathname.includes("/market_chart/range")) {
      const from = Number(url.searchParams.get("from"));
      const prices: [number, number][] = [];
      for (let t = from; t < NOW / 1000; t += DAY) prices.push([t * 1000, 150]);
      return json({ prices });
    }
    if (family.endsWith("/tokens/{mint}/ohlcv/day")) {
      const mint = url.pathname.split("/tokens/")[1]?.split("/")[0] as string;
      const list = s.token[mint] ?? null;
      if (list === null) return json({}, 404);
      if (url.searchParams.has("before_timestamp")) return json({ data: { attributes: { ohlcv_list: [] } } });
      return json({ data: { attributes: { ohlcv_list: list } }, meta: { base: { coingecko_coin_id: null } } });
    }
    if (family.endsWith("/tokens/{mint}/pools")) {
      if (s.poolsStatus !== undefined) return json({}, s.poolsStatus);
      const mint = url.pathname.split("/tokens/")[1]?.split("/")[0] as string;
      const pool = mint === MINT_A ? POOL_A : POOL_B;
      const rel = { base_token: { data: { id: `solana_${mint}` } }, quote_token: { data: { id: `solana_${WSOL}` } } };
      return json({
        data: [
          { attributes: { address: "LaterPqqLaterPqqLaterPqqLaterPqq1", pool_created_at: "2026-11-01T00:00:00Z", reserve_in_usd: "9" }, relationships: { ...rel, dex: { data: { id: "raydium" } } } },
          { attributes: { address: pool, pool_created_at: "2026-09-01T00:00:00Z", reserve_in_usd: "1" }, relationships: { ...rel, dex: { data: { id: "pump-fun" } } } },
          { attributes: { address: "OtherTokenPqqOtherTokenPqqOtherToken1", pool_created_at: "2026-01-01T00:00:00Z" }, relationships: { base_token: { data: { id: "solana_Zzz" } }, quote_token: { data: { id: "solana_Yyy" } } } },
        ],
      });
    }
    if (family.endsWith("/pools/{mint}/ohlcv/day")) {
      if (url.searchParams.has("before_timestamp")) return json({ data: { attributes: { ohlcv_list: [] } } });
      // Overlaps the token series on purpose: those days must stay token-OHLCV.
      return json({ data: { attributes: { ohlcv_list: candles(-70, -5, POOL_CLOSE) } } });
    }
    if (url.pathname.includes("/token_price/")) {
      const mints = decodeURIComponent(url.pathname.split("/token_price/")[1] as string).split(",");
      return json({ data: { attributes: { token_prices: Object.fromEntries(mints.map((m) => [m, "0.001"])) } } });
    }
    return json({}, 404);
  };
}

function buy(signature: string, mint: string, slot: number): SwapEvent {
  return {
    kind: "swap",
    signature,
    blockTime: dayStart(-40) + slot,
    slot,
    failed: false,
    feeLamports: 5000,
    source: "helius",
    tokenIn: { mint: WSOL, raw: "1000000000", decimals: 9, amount: "1" },
    tokenOut: { mint, raw: "1000000000", decimals: 6, amount: "1000" },
    protocol: "jupiter",
    hops: 0,
    circular: false,
    attribution: "summary",
  };
}

async function run(s: Scenario, mints: readonly string[], deps: Partial<StageDeps> = {}): Promise<Run> {
  const cache = createMemoryCache({ now: () => NOW });
  const urls: string[] = [];
  const stages = createStages({
    ...defaultStageDeps,
    ...deps,
    makeCoinGecko: (env, c) => createCoinGeckoClient({ env, cache: c, fetchImpl: fakeFetch(s, urls), sleep: async () => {}, requestsPerSecond: 1000, now: () => NOW }),
  });
  const stage = stages.find((x) => x.name === "price");
  if (stage === undefined) throw new Error("no price stage");
  const jobId = "00000000-0000-4000-8000-0000000000aa";
  await cache.set(`job:${jobId}:events`, mints.map((m, i) => buy(`s${i}`, m, i + 1)));
  const diagnostics = createDiagnostics();
  const outputs: Record<string, Record<string, unknown>> = {};
  let out: StageOutput = { data: {} };
  for (let i = 0; i < 20; i += 1) {
    const ctx: StageContext = { jobId, address: ADDRESS, outputs: outputs as StageContext["outputs"], cache, env: { COINGECKO_API_KEY: "k", NODE_ENV: "development" }, diagnostics, now: () => NOW };
    out = await stage.run(ctx);
    outputs.price = (out.data ?? {}) as Record<string, unknown>;
    if (out.repeat !== true) break;
  }
  return { out, urls, cache, jobId };
}

interface State {
  readonly fetched: string[];
  readonly failed: string[];
  readonly poolFilled?: string[];
  readonly poolAttempts?: number;
}

function poolCalls(urls: readonly string[]): number {
  return urls.filter((u) => u.includes("/pools")).length;
}

const gapped = { [MINT_A]: candles(-16, -1, TOKEN_CLOSE), [MINT_B]: candles(-16, -1, TOKEN_CLOSE) };

describe("price stage: launch-pool fallback", () => {
  it("(a) fills only the days before the token series, never overriding a token day", async () => {
    const r = await run({ token: gapped }, [MINT_A]);
    const state = r.out.data as unknown as State;
    expect(state.poolFilled).toEqual([MINT_A]);
    const stored = await r.cache.get<{ candles: { timestamp: number; close: number }[]; endpoint: string; poolFill: { pool: string; dexId: string; days: number; firstDay: string; lastDay: string; endpoint: string } }>(`job:${r.jobId}:candles:${MINT_A}`);
    const byTs = new Map((stored?.candles ?? []).map((c) => [c.timestamp, c.close]));
    expect(byTs.get(dayStart(-40))).toBe(POOL_CLOSE);
    expect(byTs.get(dayStart(-17))).toBe(POOL_CLOSE);
    for (let d = -16; d <= -1; d += 1) expect(byTs.get(dayStart(d))).toBe(TOKEN_CLOSE);
    expect(byTs.has(dayStart(-16))).toBe(true);
    expect(stored?.poolFill).toMatchObject({ pool: POOL_A, dexId: "pump-fun", days: 54, endpoint: `onchain/networks/solana/pools/${POOL_A}/ohlcv/day` });
    expect(stored?.endpoint).toContain("/tokens/");
  });

  it("(b) an empty token series (404) priced from the pool alone counts as fetched, not failed", async () => {
    const r = await run({ token: { [MINT_A]: null } }, [MINT_A]);
    const state = r.out.data as unknown as State;
    expect(state.fetched).toEqual([MINT_A]);
    expect(state.failed).toEqual([]);
    expect(state.poolFilled).toEqual([MINT_A]);
    const stored = await r.cache.get<{ candles: unknown[]; endpoint: string }>(`job:${r.jobId}:candles:${MINT_A}`);
    expect(stored?.candles).toHaveLength(66);
    expect(stored?.endpoint).toBe(`onchain/networks/solana/pools/${POOL_A}/ohlcv/day`);
  });

  it("(c) a token series that already covers the first trade makes zero pool calls", async () => {
    const r = await run({ token: { [MINT_A]: candles(-60, -1, TOKEN_CLOSE) } }, [MINT_A]);
    expect(poolCalls(r.urls)).toBe(0);
    expect((r.out.data as unknown as State).poolFilled).toEqual([]);
  });

  it("(d) cap 0 disables the fallback: zero pool calls, the gapped mint stays as the token series left it", async () => {
    const r = await run({ token: gapped }, [MINT_A], { maxPoolFallbackMints: 0 });
    expect(poolCalls(r.urls)).toBe(0);
    const state = r.out.data as unknown as State;
    expect(state.fetched).toEqual([MINT_A]);
    expect(state.poolFilled).toEqual([]);
    expect(state.poolAttempts).toBe(0);
  });

  it("(e) the cap bounds attempts: cap 1 with two gapped mints tries one", async () => {
    const r = await run({ token: gapped }, [MINT_A, MINT_B], { maxPoolFallbackMints: 1 });
    const state = r.out.data as unknown as State;
    expect(state.poolAttempts).toBe(1);
    expect(state.poolFilled).toHaveLength(1);
    expect(r.urls.filter((u) => u.endsWith("/pools?page=1&sort=h24_volume_usd_liquidity_desc"))).toHaveLength(1);
  });

  it("(f) a pools 404 is no pool data; a pools 500 fails the stage", async () => {
    const notFound = await run({ token: gapped, poolsStatus: 404 }, [MINT_A]);
    expect((notFound.out.data as unknown as State).fetched).toEqual([MINT_A]);
    expect((notFound.out.data as unknown as State).poolFilled).toEqual([]);
    await expect(run({ token: gapped, poolsStatus: 500 }, [MINT_A])).rejects.toThrow();
  });
});

describe("pool fill provenance and coverage", () => {
  const fill = { pool: POOL_A, dexId: "pump-fun", days: 3, firstDay: "2026-10-01", lastDay: "2026-10-03", endpoint: `onchain/networks/solana/pools/${POOL_A}/ohlcv/day` };

  it("a pool-filled series names both endpoints, the fill note and the method; a plain series is untouched", () => {
    const base = { seriesEndpoint: `onchain/networks/solana/tokens/${MINT_A}/ohlcv/day`, seriesOrigin: "onchain/ohlcv/day", windowStart: "a", windowEnd: "b", peakDay: null, isComplete: true, isMirror: false };
    const filled = counterfactualProvenance({ ...base, poolFill: fill });
    expect(filled.endpoint).toBe(`${base.seriesEndpoint} + ${fill.endpoint}`);
    expect(filled.notes).toContain(`pool OHLCV fill: 3 days 2026-10-01..2026-10-03 from pump-fun pool ${POOL_A}`);
    expect(filled.notes).toContain(POOL_OHLCV_METHOD);
    const plain = counterfactualProvenance(base);
    expect(plain.endpoint).toBe(base.seriesEndpoint);
    expect(plain.notes?.join(" ")).not.toContain("pool OHLCV");
  });

  it("buildOnchainSeries carries the fill", () => {
    const series = buildOnchainSeries({ mint: MINT_A, history: { candles: [{ timestamp: DAY, close: 1, volumeUsd: 10 }], coingeckoCoinId: null, endpoint: fill.endpoint, poolFill: fill }, reference: null, sol: null });
    expect(series.poolFill).toEqual(fill);
  });
});
