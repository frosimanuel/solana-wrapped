import "server-only";
import { z } from "zod";
import { getCache } from "@/lib/cache";
import type { Cache } from "@/lib/cache/types";
import { MissingApiKeyError, ProviderHttpError, ProviderShapeError } from "./errors";
import { createBudgetedFetch, type BudgetedFetch, type FetchImpl } from "./fetch-with-budget";

export const COINGECKO_BASE_URL = "https://pro-api.coingecko.com/api/v3";
export const COINGECKO_KEY_VAR = "COINGECKO_API_KEY";

const marketChartRangeSchema = z.object({
  prices: z.array(z.tuple([z.number(), z.number()])),
});

const numberishEarly = z.union([z.string(), z.number(), z.null()]).optional();

const ohlcvSchema = z.object({
  data: z.object({
    attributes: z.object({
      ohlcv_list: z.array(z.tuple([z.number(), z.number(), z.number(), z.number(), z.number(), z.number()])),
    }),
  }),
  meta: z.object({ base: z.object({ coingecko_coin_id: z.string().nullable().optional() }).optional() }).optional(),
});

const tokenPoolsSchema = z.object({
  data: z.array(
    z.object({
      id: z.string().optional(),
      attributes: z.object({
        address: z.string(),
        pool_created_at: z.string().nullable().optional(),
        reserve_in_usd: numberishEarly,
      }),
      relationships: z
        .object({
          base_token: z.object({ data: z.object({ id: z.string() }).nullable().optional() }).optional(),
          quote_token: z.object({ data: z.object({ id: z.string() }).nullable().optional() }).optional(),
          dex: z.object({ data: z.object({ id: z.string() }).nullable().optional() }).optional(),
        })
        .optional(),
    }),
  ),
});

const launchpadSchema = z
  .object({
    graduation_percentage: z.number().nullable().optional(),
    completed: z.boolean().nullable().optional(),
    completed_at: z.string().nullable().optional(),
    migrated_destination_pool_address: z.string().nullable().optional(),
  })
  .nullable()
  .optional();

const tokenInfoSchema = z.object({
  data: z.object({
    attributes: z.object({
      name: z.string().nullable().optional(),
      symbol: z.string().nullable().optional(),
      image_url: z.string().nullable().optional(),
      coingecko_coin_id: z.string().nullable().optional(),
      launchpad_details: launchpadSchema,
      categories: z.array(z.string()).nullable().optional(),
      holders: z.object({ count: z.number().nullable().optional() }).nullable().optional(),
    }),
  }),
});

const numberish = z.union([z.string(), z.number(), z.null()]).optional();

const topTradersSchema = z.object({
  data: z.object({
    attributes: z.object({
      traders: z.array(z.object({ address: z.string(), realized_pnl_usd: numberish })),
    }),
  }),
});

const walletBalancesSchema = z.object({
  data: z.object({
    attributes: z.object({
      total_value_usd: numberish,
      total_holdings: z.number().nullable().optional(),
      balances: z.array(z.object({ address: z.string(), value_usd: numberish })),
    }),
  }),
});

const walletPnlSchema = z.object({
  data: z.object({
    attributes: z.object({ total_realized_pnl_usd: numberish, total_unrealized_pnl_usd: numberish, total_tokens: z.number().nullable().optional() }),
  }),
});

function toNumberOrNull(value: string | number | null | undefined): number | null {
  if (value === null || value === undefined) return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

const tokenPriceSchema = z.object({
  data: z.object({
    attributes: z.object({ token_prices: z.record(z.string(), z.union([z.string(), z.number(), z.null()])) }),
  }),
});

const DAY_SECONDS = 86_400;
const IMMUTABLE_TTL_SECONDS = 30 * DAY_SECONDS;
const LIVE_TTL_SECONDS = 3600;
const INFO_TTL_SECONDS = DAY_SECONDS;
const PRICE_TTL_SECONDS = 300;
export const TOKEN_PRICE_BATCH = 100;
const DEFAULT_MAX_HISTORY_PAGES = 3;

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
  /** Cache behind every priced call. Omitted means no caching (tests); the shared client passes getCache(). */
  readonly cache?: Cache;
}

export interface RawCandle {
  /** Unix seconds, 00:00 UTC of the candle day. */
  readonly timestamp: number;
  readonly open: number;
  readonly high: number;
  readonly low: number;
  readonly close: number;
  /** USD volume of the candle (index 5 of the ohlcv_list row). */
  readonly volumeUsd: number;
}

export interface CandlePage {
  readonly mint: string;
  readonly beforeTimestamp: number | null;
  /** As returned: newest first. */
  readonly candles: readonly RawCandle[];
  readonly coingeckoCoinId: string | null;
  readonly endpoint: string;
}

export interface CandleHistory {
  readonly mint: string;
  /** Merged across pages, deduplicated by timestamp, oldest first. */
  readonly candles: readonly RawCandle[];
  readonly coingeckoCoinId: string | null;
  readonly endpoint: string;
  readonly pages: number;
}

export interface TokenPool {
  readonly address: string;
  /** Relationship id of the DEX, e.g. "pump-fun", "raydium". */
  readonly dexId: string | null;
  /** Unix seconds; null when CoinGecko has no creation time. */
  readonly createdAtUnix: number | null;
  readonly reserveUsd: number | null;
  /** Mint ids with the "solana_" prefix stripped. */
  readonly baseMint: string | null;
  readonly quoteMint: string | null;
}

export interface TopTrader {
  readonly address: string;
  readonly realizedPnlUsd: number | null;
}

export interface TopTraders {
  readonly mint: string;
  /** As returned: best realized PnL first. */
  readonly traders: readonly TopTrader[];
  readonly endpoint: string;
}

export interface WalletBalances {
  readonly totalValueUsd: number;
  /** `total_holdings` as CoinGecko reports it (can exceed the rows returned). */
  readonly count: number;
  readonly holdings: readonly { readonly mint: string; readonly valueUsd: number }[];
  /** The snapshot lists fewer rows than the wallet holds (50 of 79 in the probe, no cursor). */
  readonly truncated: boolean;
  readonly endpoint: string;
}

export interface WalletPnl {
  /** All-time, not the report window. */
  readonly realizedUsd: number;
  readonly unrealizedUsd: number;
  readonly tokens: number;
  readonly endpoint: string;
}

export interface TokenInfo {
  readonly mint: string;
  readonly name: string | null;
  readonly symbol: string | null;
  readonly imageUrl: string | null;
  readonly coingeckoCoinId: string | null;
  /** CoinGecko's labels for the token today (not at the time of the trade). */
  readonly categories: readonly string[];
  /** Holder count now; null when the response carries none. */
  readonly holders: number | null;
  readonly launchpad: {
    readonly graduationPercentage: number | null;
    readonly completed: boolean | null;
    readonly completedAt: string | null;
    readonly migratedPoolAddress: string | null;
  } | null;
}

export interface TokenPrices {
  /** Mints with a current USD price. */
  readonly prices: Readonly<Record<string, number>>;
  /** Present in the response with a null price: no active pool (dead token). */
  readonly dead: readonly string[];
  /** Absent from the response: invalid address or unknown token (CoinGecko drops them silently). */
  readonly dropped: readonly string[];
}

type PriceState = { readonly state: "price"; readonly usd: number } | { readonly state: "dead" } | { readonly state: "dropped" };

export interface CoinGeckoClient {
  /** coins/solana/market_chart/range?vs_currency=usd. Granularity is chosen by CoinGecko from the range (daily above 90 days). */
  getSolDailyUsd(fromUnix: number, toUnix: number): Promise<readonly SolPricePoint[]>;
  /** coins/{id}/market_chart/range?vs_currency=usd. Same shape as getSolDailyUsd, for listed tokens. */
  getCoinDailyUsd(coinId: string, fromUnix: number, toUnix: number): Promise<readonly SolPricePoint[]>;
  /** One page of onchain/networks/solana/tokens/{mint}/ohlcv/day (about 183 candles, newest first). USD by default. */
  getTokenDayCandles(mint: string, options: { readonly beforeTimestamp?: number; readonly includeInactive?: boolean }): Promise<CandlePage>;
  /** Pages back with before_timestamp until a candle at or before windowStartUnix, an empty page or maxPages. */
  getTokenDayCandleHistory(mint: string, options: { readonly windowStartUnix: number; readonly maxPages?: number }): Promise<CandleHistory>;
  /** onchain/networks/solana/tokens/{mint}/pools, every pool of the token (launch pool included). Cached per token and UTC day. A 404 is an empty list. */
  getTokenPools(mint: string): Promise<readonly TokenPool[]>;
  /** onchain/networks/solana/pools/{pool}/ohlcv/day priced in USD for `tokenMint`; pages like getTokenDayCandleHistory. A 404 is empty candles. */
  getPoolDayCandleHistory(pool: string, tokenMint: string, options: { readonly windowStartUnix: number; readonly maxPages?: number }): Promise<CandleHistory>;
  /** onchain/networks/solana/tokens/{mint}/info. Null when CoinGecko does not know the token (404). */
  getTokenInfo(mint: string): Promise<TokenInfo | null>;
  /** C1: onchain/networks/solana/tokens/{mint}/top_traders sorted by realized PnL. Cached per token and UTC day. A 404 is an empty list. */
  getTopTraders(mint: string, options: { readonly limit: number }): Promise<TopTraders>;
  /** C2: onchain/wallets/{address}/balances?networks=solana. Cached per wallet and UTC day. Null on 404. */
  getWalletBalances(address: string): Promise<WalletBalances | null>;
  /** C3: onchain/wallets/{address}/pnl?networks=solana, all-time. Scout probe only, never in a report. Null on 404. */
  getWalletPnl(address: string): Promise<WalletPnl | null>;
  /** onchain/simple/networks/solana/token_price/{addresses}, 100 per call. */
  getTokenPrices(mints: readonly string[]): Promise<TokenPrices>;
  readonly budget: BudgetedFetch;
}

function stripNetwork(id: string | undefined): string | null {
  if (id === undefined) return null;
  return id.startsWith("solana_") ? id.slice("solana_".length) : id;
}

const MINT_SEGMENT = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

/** Endpoint family of a CoinGecko URL: path without query, mint segments collapsed. */
export function coingeckoFamilyOf(url: string): string {
  const withoutQuery = url.split("?")[0] ?? url;
  const path = withoutQuery.startsWith(`${COINGECKO_BASE_URL}/`) ? withoutQuery.slice(COINGECKO_BASE_URL.length + 1) : withoutQuery;
  return path
    .split("/")
    .map((segment) => {
      if (MINT_SEGMENT.test(segment)) return "{mint}";
      const parts = segment.split(",");
      if (parts.length > 1 && parts.every((p) => MINT_SEGMENT.test(p))) return "{mints}";
      return segment;
    })
    .join("/");
}

export function createCoinGeckoClient(options: CoinGeckoClientOptions = {}): CoinGeckoClient {
  const budget = createBudgetedFetch({
    provider: "coingecko",
    familyOf: coingeckoFamilyOf,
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

  async function cached<T>(key: string, ttlSeconds: number, load: () => Promise<T>): Promise<T> {
    const cache = options.cache;
    if (cache === undefined) return load();
    // Boxed so a legitimate null result (unknown token) is distinguishable from a miss.
    const hit = await cache.get<{ readonly v: T }>(key);
    if (hit !== null) return hit.v;
    const value = await load();
    await cache.set(key, { v: value }, ttlSeconds);
    return value;
  }

  const nowMs = options.now ?? Date.now;

  function todayKey(): string {
    return new Date(nowMs()).toISOString().slice(0, 10);
  }

  async function getJson(path: string): Promise<Response> {
    const key = readKey();
    return budget.fetch(`${COINGECKO_BASE_URL}/${path}`, {
      headers: { accept: "application/json", "x-cg-pro-api-key": key },
    });
  }

  async function marketChartRange(coinId: string, fromUnix: number, toUnix: number): Promise<readonly SolPricePoint[]> {
    const isRecent = toUnix * 1000 > nowMs() - 2 * DAY_SECONDS * 1000;
    const ttl = isRecent ? LIVE_TTL_SECONDS : IMMUTABLE_TTL_SECONDS;
    const toDay = Math.floor(toUnix / DAY_SECONDS);
    const key = `cg:market_chart:${coinId}:${fromUnix}:${toDay}:${isRecent ? todayKey() : "final"}`;
    return cached(key, ttl, async () => {
      const response = await getJson(
        `coins/${encodeURIComponent(coinId)}/market_chart/range?vs_currency=usd&from=${fromUnix}&to=${toUnix}`,
      );
      if (!response.ok) throw new ProviderHttpError("coingecko", response.status);
      const parsed = marketChartRangeSchema.safeParse(await response.json());
      if (!parsed.success) throw new ProviderShapeError("coingecko", "market_chart/range");
      return parsed.data.prices.map(([timestampMs, priceUsd]) => ({ timestampMs, priceUsd }));
    });
  }

  function ohlcvEndpoint(mint: string): string {
    return `onchain/networks/solana/tokens/${mint}/ohlcv/day`;
  }

  async function getTokenDayCandles(
    mint: string,
    opts: { readonly beforeTimestamp?: number; readonly includeInactive?: boolean },
  ): Promise<CandlePage> {
    const includeInactive = opts.includeInactive ?? true;
    const before = opts.beforeTimestamp ?? null;
    // The newest page moves with the clock: key it by UTC day and keep it short. Older pages never change.
    const key =
      before === null
        ? `cg:ohlcv:day:${mint}:latest:${todayKey()}:${includeInactive}`
        : `cg:ohlcv:day:${mint}:before:${before}:${includeInactive}`;
    const ttl = before === null ? LIVE_TTL_SECONDS : IMMUTABLE_TTL_SECONDS;
    return cached(key, ttl, async () => {
      const params = new URLSearchParams({ limit: "1000" });
      if (includeInactive) params.set("include_inactive_source", "true");
      if (before !== null) params.set("before_timestamp", String(before));
      const endpoint = ohlcvEndpoint(mint);
      const response = await getJson(`${endpoint}?${params.toString()}`);
      if (response.status === 404) {
        return { mint, beforeTimestamp: before, candles: [], coingeckoCoinId: null, endpoint };
      }
      if (!response.ok) throw new ProviderHttpError("coingecko", response.status);
      const parsed = ohlcvSchema.safeParse(await response.json());
      if (!parsed.success) throw new ProviderShapeError("coingecko", "ohlcv/day");
      const candles = parsed.data.data.attributes.ohlcv_list.map(([timestamp, open, high, low, close, volumeUsd]) => ({
        timestamp,
        open,
        high,
        low,
        close,
        volumeUsd,
      }));
      const coingeckoCoinId = parsed.data.meta?.base?.coingecko_coin_id ?? null;
      return { mint, beforeTimestamp: before, candles, coingeckoCoinId, endpoint };
    });
  }

  async function pageHistory(
    fetchPage: (before: number | undefined) => Promise<CandlePage>,
    opts: { readonly windowStartUnix: number; readonly maxPages?: number },
  ): Promise<{ readonly candles: readonly RawCandle[]; readonly coingeckoCoinId: string | null; readonly pages: number }> {
    const maxPages = opts.maxPages ?? DEFAULT_MAX_HISTORY_PAGES;
    const byTimestamp = new Map<number, RawCandle>();
    let coingeckoCoinId: string | null = null;
    let before: number | undefined;
    let pages = 0;
    while (pages < maxPages) {
      const page = await fetchPage(before);
      pages += 1;
      coingeckoCoinId = coingeckoCoinId ?? page.coingeckoCoinId;
      if (page.candles.length === 0) break;
      let oldest = Number.POSITIVE_INFINITY;
      for (const candle of page.candles) {
        byTimestamp.set(candle.timestamp, candle);
        oldest = Math.min(oldest, candle.timestamp);
      }
      const isWindowCovered = oldest <= opts.windowStartUnix;
      if (isWindowCovered) break;
      // The probe fetched the older page with the previous day's timestamp (page 2 started at oldest - 1 day).
      before = oldest - DAY_SECONDS;
    }
    const candles = [...byTimestamp.values()].sort((a, b) => a.timestamp - b.timestamp);
    return { candles, coingeckoCoinId, pages };
  }

  async function getTokenDayCandleHistory(
    mint: string,
    opts: { readonly windowStartUnix: number; readonly maxPages?: number },
  ): Promise<CandleHistory> {
    const h = await pageHistory((before) => getTokenDayCandles(mint, { beforeTimestamp: before, includeInactive: true }), opts);
    return { mint, ...h, endpoint: ohlcvEndpoint(mint) };
  }

  function poolOhlcvEndpoint(pool: string): string {
    return `onchain/networks/solana/pools/${pool}/ohlcv/day`;
  }

  async function getPoolDayCandles(pool: string, tokenMint: string, before: number | null): Promise<CandlePage> {
    const key =
      before === null
        ? `cg:pool_ohlcv:day:${pool}:${tokenMint}:latest:${todayKey()}`
        : `cg:pool_ohlcv:day:${pool}:${tokenMint}:before:${before}`;
    const ttl = before === null ? LIVE_TTL_SECONDS : IMMUTABLE_TTL_SECONDS;
    return cached(key, ttl, async () => {
      const params = new URLSearchParams({ limit: "1000", currency: "usd", token: tokenMint });
      if (before !== null) params.set("before_timestamp", String(before));
      const endpoint = poolOhlcvEndpoint(pool);
      const response = await getJson(`${endpoint}?${params.toString()}`);
      if (response.status === 404) return { mint: tokenMint, beforeTimestamp: before, candles: [], coingeckoCoinId: null, endpoint };
      if (!response.ok) throw new ProviderHttpError("coingecko", response.status);
      const parsed = ohlcvSchema.safeParse(await response.json());
      if (!parsed.success) throw new ProviderShapeError("coingecko", "pools/ohlcv/day");
      const candles = parsed.data.data.attributes.ohlcv_list.map(([timestamp, open, high, low, close, volumeUsd]) => ({
        timestamp,
        open,
        high,
        low,
        close,
        volumeUsd,
      }));
      return { mint: tokenMint, beforeTimestamp: before, candles, coingeckoCoinId: null, endpoint };
    });
  }

  async function getPoolDayCandleHistory(
    pool: string,
    tokenMint: string,
    opts: { readonly windowStartUnix: number; readonly maxPages?: number },
  ): Promise<CandleHistory> {
    const h = await pageHistory((before) => getPoolDayCandles(pool, tokenMint, before ?? null), opts);
    return { mint: tokenMint, ...h, endpoint: poolOhlcvEndpoint(pool) };
  }

  async function getTokenPools(mint: string): Promise<readonly TokenPool[]> {
    return cached(`cg:token_pools:${mint}:${todayKey()}`, LIVE_TTL_SECONDS * 6, async () => {
      const response = await getJson(`onchain/networks/solana/tokens/${mint}/pools?page=1&sort=h24_volume_usd_liquidity_desc`);
      if (response.status === 404) return [];
      if (!response.ok) throw new ProviderHttpError("coingecko", response.status);
      const parsed = tokenPoolsSchema.safeParse(await response.json());
      if (!parsed.success) throw new ProviderShapeError("coingecko", "tokens/pools");
      return parsed.data.data.map((item): TokenPool => {
        const created = item.attributes.pool_created_at ?? null;
        const createdMs = created === null ? Number.NaN : Date.parse(created);
        const reserve = item.attributes.reserve_in_usd === null || item.attributes.reserve_in_usd === undefined ? Number.NaN : Number(item.attributes.reserve_in_usd);
        const rel = item.relationships;
        return {
          address: item.attributes.address,
          dexId: rel?.dex?.data?.id ?? null,
          createdAtUnix: Number.isFinite(createdMs) ? Math.floor(createdMs / 1000) : null,
          reserveUsd: Number.isFinite(reserve) ? reserve : null,
          baseMint: stripNetwork(rel?.base_token?.data?.id),
          quoteMint: stripNetwork(rel?.quote_token?.data?.id),
        };
      });
    });
  }

  async function getTokenInfo(mint: string): Promise<TokenInfo | null> {
    return cached(`cg:token_info:${mint}`, INFO_TTL_SECONDS, async () => {
      const response = await getJson(`onchain/networks/solana/tokens/${mint}/info`);
      if (response.status === 404) return null;
      if (!response.ok) throw new ProviderHttpError("coingecko", response.status);
      const parsed = tokenInfoSchema.safeParse(await response.json());
      if (!parsed.success) throw new ProviderShapeError("coingecko", "tokens/info");
      const a = parsed.data.data.attributes;
      const lp = a.launchpad_details ?? null;
      return {
        mint,
        name: a.name ?? null,
        symbol: a.symbol ?? null,
        imageUrl: a.image_url ?? null,
        coingeckoCoinId: a.coingecko_coin_id ?? null,
        categories: a.categories ?? [],
        holders: a.holders?.count ?? null,
        launchpad:
          lp === null
            ? null
            : {
                graduationPercentage: lp.graduation_percentage ?? null,
                completed: lp.completed ?? null,
                completedAt: lp.completed_at ?? null,
                migratedPoolAddress: lp.migrated_destination_pool_address ?? null,
              },
      };
    });
  }

  async function getTopTraders(mint: string, opts: { readonly limit: number }): Promise<TopTraders> {
    const endpoint = `onchain/networks/solana/tokens/${mint}/top_traders`;
    return cached(`cg:top_traders:${mint}:${opts.limit}:${todayKey()}`, LIVE_TTL_SECONDS * 6, async () => {
      const response = await getJson(`${endpoint}?traders=${opts.limit}&sort=realized_pnl_usd_desc`);
      if (response.status === 404) return { mint, traders: [], endpoint };
      if (!response.ok) throw new ProviderHttpError("coingecko", response.status);
      const parsed = topTradersSchema.safeParse(await response.json());
      if (!parsed.success) throw new ProviderShapeError("coingecko", "tokens/top_traders");
      const traders = parsed.data.data.attributes.traders.map((t) => ({ address: t.address, realizedPnlUsd: toNumberOrNull(t.realized_pnl_usd) }));
      return { mint, traders, endpoint };
    });
  }

  async function getWalletBalances(address: string): Promise<WalletBalances | null> {
    const endpoint = `onchain/wallets/${address}/balances`;
    return cached(`cg:wallet_balances:${address}:${todayKey()}`, LIVE_TTL_SECONDS * 6, async () => {
      const response = await getJson(`${endpoint}?networks=solana`);
      if (response.status === 404) return null;
      if (!response.ok) throw new ProviderHttpError("coingecko", response.status);
      const parsed = walletBalancesSchema.safeParse(await response.json());
      if (!parsed.success) throw new ProviderShapeError("coingecko", "wallets/balances");
      const a = parsed.data.data.attributes;
      const holdings = a.balances.map((b) => ({ mint: b.address, valueUsd: toNumberOrNull(b.value_usd) ?? 0 }));
      const count = a.total_holdings ?? holdings.length;
      return { totalValueUsd: toNumberOrNull(a.total_value_usd) ?? 0, count, holdings, truncated: holdings.length < count, endpoint };
    });
  }

  async function getWalletPnl(address: string): Promise<WalletPnl | null> {
    const endpoint = `onchain/wallets/${address}/pnl`;
    return cached(`cg:wallet_pnl:${address}:${todayKey()}`, LIVE_TTL_SECONDS * 6, async () => {
      const response = await getJson(`${endpoint}?networks=solana`);
      if (response.status === 404) return null;
      if (!response.ok) throw new ProviderHttpError("coingecko", response.status);
      const parsed = walletPnlSchema.safeParse(await response.json());
      if (!parsed.success) throw new ProviderShapeError("coingecko", "wallets/pnl");
      const a = parsed.data.data.attributes;
      return { realizedUsd: toNumberOrNull(a.total_realized_pnl_usd) ?? 0, unrealizedUsd: toNumberOrNull(a.total_unrealized_pnl_usd) ?? 0, tokens: a.total_tokens ?? 0, endpoint };
    });
  }

  async function fetchPriceBatch(batch: readonly string[]): Promise<Readonly<Record<string, PriceState>>> {
    const path = `onchain/simple/networks/solana/token_price/${batch.map(encodeURIComponent).join(",")}`;
    const response = await getJson(path);
    if (!response.ok) throw new ProviderHttpError("coingecko", response.status);
    const parsed = tokenPriceSchema.safeParse(await response.json());
    if (!parsed.success) throw new ProviderShapeError("coingecko", "simple/token_price");
    const raw = parsed.data.data.attributes.token_prices;
    const out: Record<string, PriceState> = {};
    for (const mint of batch) {
      const value = raw[mint];
      if (value === undefined) {
        out[mint] = { state: "dropped" };
      } else if (value === null) {
        out[mint] = { state: "dead" };
      } else {
        const usd = Number(value);
        out[mint] = Number.isFinite(usd) && usd > 0 ? { state: "price", usd } : { state: "dead" };
      }
    }
    return out;
  }

  async function getTokenPrices(mints: readonly string[]): Promise<TokenPrices> {
    const unique = [...new Set(mints)];
    const states = new Map<string, PriceState>();
    const misses: string[] = [];
    for (const mint of unique) {
      const hit = options.cache === undefined ? null : await options.cache.get<PriceState>(`cg:token_price:${mint}`);
      if (hit === null) {
        misses.push(mint);
      } else {
        states.set(mint, hit);
      }
    }
    for (let i = 0; i < misses.length; i += TOKEN_PRICE_BATCH) {
      const batch = misses.slice(i, i + TOKEN_PRICE_BATCH);
      const fetched = await fetchPriceBatch(batch);
      for (const mint of batch) {
        const state = fetched[mint] ?? { state: "dropped" as const };
        states.set(mint, state);
        await options.cache?.set(`cg:token_price:${mint}`, state, PRICE_TTL_SECONDS);
      }
    }
    const prices: Record<string, number> = {};
    const dead: string[] = [];
    const dropped: string[] = [];
    for (const mint of unique) {
      const state = states.get(mint);
      if (state?.state === "price") prices[mint] = state.usd;
      else if (state?.state === "dead") dead.push(mint);
      else dropped.push(mint);
    }
    return { prices, dead, dropped };
  }

  return {
    budget,
    getSolDailyUsd(fromUnix: number, toUnix: number): Promise<readonly SolPricePoint[]> {
      return marketChartRange("solana", fromUnix, toUnix);
    },
    getCoinDailyUsd: marketChartRange,
    getTokenDayCandles,
    getTokenDayCandleHistory,
    getPoolDayCandleHistory,
    getTokenPools,
    getTokenInfo,
    getTopTraders,
    getWalletBalances,
    getWalletPnl,
    getTokenPrices,
  };
}

let shared: CoinGeckoClient | undefined;

export function getCoinGeckoClient(): CoinGeckoClient {
  shared ??= createCoinGeckoClient({ cache: getCache() });
  return shared;
}

export function getSolDailyUsd(fromUnix: number, toUnix: number): Promise<readonly SolPricePoint[]> {
  return getCoinGeckoClient().getSolDailyUsd(fromUnix, toUnix);
}
