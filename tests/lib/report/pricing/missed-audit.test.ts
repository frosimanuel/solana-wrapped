// Evidence for docs/research/missed-audit.md, finding G1.
// The price stage can fetch history for at most `maxPricedMints` tokens (60 in production) and picks them by how many
// events touch each mint (`chooseMints` in lib/report/stages/pipeline.ts). A wallet with more tokens than the cap
// loses its biggest trade if that trade is a single swap: in the audit, wallet 44S7K1pt...RADa45 had its top-USD token
// (geeg, $1,634 traded, rank 1 of 102) left without a price series, so its $794 sell came out as "no-price-history".
// `it.fails` keeps the suite green while the bug exists; when the stage ranks by traded value this test starts passing
// and vitest reports it, which is the cue to turn it into a plain `it`.
import { describe, expect, it } from "vitest";
import { createMemoryCache } from "@/lib/cache/memory";
import { createCoinGeckoClient } from "@/lib/clients/coingecko";
import type { FetchImpl } from "@/lib/clients/fetch-with-budget";
import { createDiagnostics } from "@/lib/report/diagnostics";
import { createStages, defaultStageDeps } from "@/lib/report/stages/pipeline";
import type { StageContext, StageOutput } from "@/lib/report/types";
import type { SwapEvent } from "@/lib/events/types";

const ADDRESS = "FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND";
const NOW = Date.UTC(2026, 11, 1, 12);
const DAY = 86_400;
const WSOL = "So11111111111111111111111111111111111111112";
const MANY_SMALL = "MintManySmall1";
const ONE_BIG = "MintOneBigSwap2";

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
}

function fakeCoinGecko(): FetchImpl {
  return async (input) => {
    const url = new URL(String(input));
    if (url.pathname.includes("/market_chart/range")) {
      const from = Number(url.searchParams.get("from"));
      const prices: [number, number][] = [];
      for (let t = from; t < NOW / 1000; t += DAY) prices.push([t * 1000, 150]);
      return json({ prices });
    }
    if (url.pathname.includes("/ohlcv/day")) {
      const start = Date.UTC(2026, 0, 1) / 1000;
      const list: number[][] = [];
      for (let d = 0; d < 330; d += 1) list.push([start + d * DAY, 0.001, 0.0011, 0.0009, 0.001, 5000]);
      return json({ data: { attributes: { ohlcv_list: list.reverse() } }, meta: { base: { coingecko_coin_id: null } } });
    }
    if (url.pathname.includes("/token_price/")) {
      const mints = decodeURIComponent(url.pathname.split("/token_price/")[1] as string).split(",");
      return json({ data: { attributes: { token_prices: Object.fromEntries(mints.map((m) => [m, "0.001"])) } } });
    }
    return json({}, 404);
  };
}

function buySwap(signature: string, mint: string, solAmount: string, slot: number): SwapEvent {
  const lamports = String(Math.round(Number(solAmount) * 1e9));
  return {
    kind: "swap",
    signature,
    blockTime: Math.floor(NOW / 1000) - 40 * DAY + slot,
    slot,
    failed: false,
    feeLamports: 5000,
    source: "helius",
    tokenIn: { mint: WSOL, raw: lamports, decimals: 9, amount: solAmount },
    tokenOut: { mint, raw: "1000000000", decimals: 6, amount: "1000" },
    protocol: "jupiter",
    hops: 0,
    circular: false,
    attribution: "summary",
  };
}

async function runPrice(maxPricedMints: number): Promise<StageOutput> {
  const cache = createMemoryCache({ now: () => NOW });
  const stages = createStages({
    ...defaultStageDeps,
    maxPricedMints,
    makeCoinGecko: (env, c) => createCoinGeckoClient({ env, cache: c, fetchImpl: fakeCoinGecko(), sleep: async () => {}, requestsPerSecond: 1000, now: () => NOW }),
  });
  const stage = stages.find((s) => s.name === "price");
  if (stage === undefined) throw new Error("no price stage");
  const jobId = "00000000-0000-4000-8000-000000000002";
  // Three tiny buys of one token (0.01 SOL each) and a single 50 SOL buy of another.
  const events = [
    buySwap("s1", MANY_SMALL, "0.01", 1),
    buySwap("s2", MANY_SMALL, "0.01", 2),
    buySwap("s3", MANY_SMALL, "0.01", 3),
    buySwap("s4", ONE_BIG, "50", 4),
  ];
  await cache.set(`job:${jobId}:events`, events);
  const diagnostics = createDiagnostics();
  const outputs: Record<string, Record<string, unknown>> = {};
  let out: StageOutput = { data: {} };
  for (let i = 0; i < 20; i += 1) {
    const ctx: StageContext = { jobId, address: ADDRESS, outputs: outputs as StageContext["outputs"], cache, env: { COINGECKO_API_KEY: "test-key", NODE_ENV: "development" }, diagnostics, now: () => NOW };
    out = await stage.run(ctx);
    outputs.price = (out.data ?? {}) as Record<string, unknown>;
    if (out.repeat !== true) break;
  }
  return out;
}

describe("missed-audit G1: priced-mint cap ranks by event count, not by traded value", () => {
  it.fails("with room for one token, the 50 SOL token is the one that gets a price series", async () => {
    const out = await runPrice(1);
    const state = out.data as { mints: string[] };
    expect(state.mints).toEqual([ONE_BIG]);
  });
});
