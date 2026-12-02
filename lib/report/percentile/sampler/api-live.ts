import { ProviderHttpError } from "../../../clients/errors";
import { createBudgetedFetch, type FetchImpl } from "../../../clients/fetch-with-budget";
import { SAMPLE_RPS } from "../constants";
import { parseWalletTradeRows } from "../rows";
import type { Candle } from "../../graveyard/types";
import type { CgSampleApi, PoolSource } from "./types";

const BASE = "https://pro-api.coingecko.com/api/v3/onchain/networks/solana";

/**
 * Live CoinGecko client for the sampler. The key is read by the caller from the environment, sent only in the header,
 * and never logged. Listing paths and the `cursor` parameter were confirmed live on 2026-12-02 (docs/research/sampler-measurements.md).
 */
export function createLiveApi(apiKey: string, maxCalls: number, fetchImpl?: FetchImpl, requestsPerSecond: number = SAMPLE_RPS): CgSampleApi {
  const budget = createBudgetedFetch({ provider: "coingecko-sampler", maxCalls, requestsPerSecond, fetchImpl });

  interface Body {
    readonly data: readonly { readonly attributes: Readonly<Record<string, unknown>> }[];
    readonly meta?: { readonly next_cursor?: string | null };
  }
  interface OhlcvBody {
    readonly data: { readonly attributes: { readonly ohlcv_list: Candle[] } };
  }

  async function get<T>(pathAndQuery: string): Promise<T> {
    const res = await budget.fetch(`${BASE}${pathAndQuery}`, { headers: { "x-cg-pro-api-key": apiKey, accept: "application/json" } });
    if (!res.ok) {
      const error = new ProviderHttpError("coingecko-sampler", res.status);
      // Keep the path (no query, no key) in the message so a log line says which endpoint failed.
      error.message = `CoinGecko HTTP ${res.status} for ${pathAndQuery.split("?")[0]}`;
      throw error;
    }
    return (await res.json()) as T;
  }

  function listingPath(source: PoolSource, page: number): string {
    if (source === "trending") return "/trending_pools?page=1";
    if (source === "new") return `/new_pools?page=${page}`;
    return `/pools?sort=h24_volume_usd_desc&page=${page}`;
  }

  return {
    async listPools(source, page) {
      const json = await get<Body>(listingPath(source, page));
      return json.data.map((p) => String(p.attributes.address));
    },
    async poolTradeAddresses(pool, cursor) {
      const q = cursor === null ? "" : `?cursor=${encodeURIComponent(cursor)}`;
      const json = await get<Body>(`/pools/${pool}/trades${q}`);
      const addresses = json.data.map((r) => String(r.attributes.tx_from_address));
      return { addresses, nextCursor: json.meta?.next_cursor ?? null };
    },
    async walletTrades(wallet, from, to, cursor) {
      const c = cursor === null ? "" : `&cursor=${encodeURIComponent(cursor)}`;
      const json = await get<Body>(`/wallets/${wallet}/trades?from=${from}&to=${to}&per_page=300${c}`);
      return { rows: parseWalletTradeRows(json), nextCursor: json.meta?.next_cursor ?? null };
    },
    async tokenOhlcvDay(mint) {
      const json = await get<OhlcvBody>(`/tokens/${mint}/ohlcv/day?limit=365&include_inactive_source=true`);
      return json.data.attributes.ohlcv_list;
    },
  };
}
