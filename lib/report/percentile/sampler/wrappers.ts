import type { CgSampleApi, KvStore } from "./types";

export type CapKind = "max-calls" | "daily-cap" | "cache-miss";

export class SamplerCapReached extends Error {
  constructor(
    readonly maxCalls: number,
    readonly kind: CapKind = "max-calls",
  ) {
    let message = `--max-calls cap reached (${maxCalls})`;
    if (kind === "daily-cap") message = `daily cap reached (${maxCalls} calls today)`;
    if (kind === "cache-miss") message = "offline mode: request not in the cache";
    super(message);
    this.name = "SamplerCapReached";
  }
}

export interface CallCounter {
  stage: string;
  total(): number;
  byStage(): Readonly<Record<string, number>>;
  byEndpoint(): Readonly<Record<string, number>>;
}

/** Counts every call that reaches `api` by stage and endpoint and refuses call number maxCalls + 1. */
export function withCap(api: CgSampleApi, maxCalls: number): { api: CgSampleApi; counter: CallCounter } {
  let total = 0;
  const stages: Record<string, number> = {};
  const endpoints: Record<string, number> = {};
  const counter: CallCounter = {
    stage: "init",
    total: () => total,
    byStage: () => stages,
    byEndpoint: () => endpoints,
  };

  function take(endpoint: string): void {
    if (total >= maxCalls) throw new SamplerCapReached(maxCalls);
    total += 1;
    stages[counter.stage] = (stages[counter.stage] ?? 0) + 1;
    endpoints[endpoint] = (endpoints[endpoint] ?? 0) + 1;
  }

  return {
    counter,
    api: {
      async listPools(source, page) {
        take("pools");
        return api.listPools(source, page);
      },
      async poolTradeAddresses(pool, cursor) {
        take("pool-trades");
        return api.poolTradeAddresses(pool, cursor);
      },
      async walletTrades(wallet, from, to, cursor) {
        take("wallet-trades");
        return api.walletTrades(wallet, from, to, cursor);
      },
      async tokenOhlcvDay(mint) {
        take("ohlcv-day");
        return api.tokenOhlcvDay(mint);
      },
    },
  };
}

/** Request-keyed cache so a crash or a rerun does not re-spend credits (resumable). Sits above `withCap`. */
export function withCache(api: CgSampleApi, store: KvStore): CgSampleApi {
  async function cached<T>(key: unknown[], load: () => Promise<T>): Promise<T> {
    const k = JSON.stringify(key);
    const hit = store.get(k);
    if (hit !== undefined) return JSON.parse(hit) as T;
    const value = await load();
    store.set(k, JSON.stringify(value));
    return value;
  }
  return {
    listPools: (source, page) => cached(["listPools", source, page], () => api.listPools(source, page)),
    poolTradeAddresses: (pool, cursor) => cached(["poolTrades", pool, cursor], () => api.poolTradeAddresses(pool, cursor)),
    walletTrades: (wallet, from, to, cursor) =>
      cached(["walletTrades", wallet, from, to, cursor], () => api.walletTrades(wallet, from, to, cursor)),
    tokenOhlcvDay: (mint) => cached(["ohlcv", mint], () => api.tokenOhlcvDay(mint)),
  };
}
