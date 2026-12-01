import "server-only";
import { z } from "zod";
import { MissingApiKeyError, ProviderHttpError, ProviderShapeError } from "./errors";
import { createBudgetedFetch, type BudgetedFetch, type FetchImpl } from "./fetch-with-budget";

export const COINGECKO_BASE_URL = "https://pro-api.coingecko.com/api/v3";
export const COINGECKO_KEY_VAR = "COINGECKO_API_KEY";

const marketChartRangeSchema = z.object({
  prices: z.array(z.tuple([z.number(), z.number()])),
});

export interface SolPricePoint {
  readonly timestampMs: number;
  readonly priceUsd: number;
}

export interface CoinGeckoClientOptions {
  readonly env?: Readonly<Record<string, string | undefined>>;
  readonly fetchImpl?: FetchImpl;
  readonly maxCalls?: number;
  readonly requestsPerSecond?: number;
  readonly sleep?: (ms: number) => Promise<void>;
  readonly now?: () => number;
}

export interface CoinGeckoClient {
  /** coins/solana/market_chart/range?vs_currency=usd. Granularity is chosen by CoinGecko from the range (daily above 90 days). */
  getSolDailyUsd(fromUnix: number, toUnix: number): Promise<readonly SolPricePoint[]>;
  readonly budget: BudgetedFetch;
}

export function createCoinGeckoClient(options: CoinGeckoClientOptions = {}): CoinGeckoClient {
  const budget = createBudgetedFetch({
    provider: "coingecko",
    maxCalls: options.maxCalls ?? 500,
    requestsPerSecond: options.requestsPerSecond ?? 3,
    fetchImpl: options.fetchImpl,
    sleep: options.sleep,
    now: options.now,
  });

  function readKey(): string {
    const env = options.env ?? process.env;
    const key = env[COINGECKO_KEY_VAR];
    if (key === undefined || key === "") throw new MissingApiKeyError(COINGECKO_KEY_VAR);
    return key;
  }

  return {
    budget,
    async getSolDailyUsd(fromUnix: number, toUnix: number): Promise<readonly SolPricePoint[]> {
      const key = readKey();
      const url = `${COINGECKO_BASE_URL}/coins/solana/market_chart/range?vs_currency=usd&from=${fromUnix}&to=${toUnix}`;
      const response = await budget.fetch(url, {
        headers: { accept: "application/json", "x-cg-pro-api-key": key },
      });
      if (!response.ok) throw new ProviderHttpError("coingecko", response.status);
      const parsed = marketChartRangeSchema.safeParse(await response.json());
      if (!parsed.success) throw new ProviderShapeError("coingecko", "market_chart/range");
      return parsed.data.prices.map(([timestampMs, priceUsd]) => ({ timestampMs, priceUsd }));
    },
  };
}

let shared: CoinGeckoClient | undefined;

export function getCoinGeckoClient(): CoinGeckoClient {
  shared ??= createCoinGeckoClient();
  return shared;
}

export function getSolDailyUsd(fromUnix: number, toUnix: number): Promise<readonly SolPricePoint[]> {
  return getCoinGeckoClient().getSolDailyUsd(fromUnix, toUnix);
}
