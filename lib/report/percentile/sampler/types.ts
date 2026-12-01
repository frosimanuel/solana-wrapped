import type { Candle } from "../../graveyard/types";
import type { WalletTradeRow } from "../rows";

export type PoolSource = "top" | "mid" | "trending" | "new";

export interface WalletTradesPage {
  readonly rows: readonly WalletTradeRow[];
  readonly nextCursor: string | null;
}

export interface PoolTradesPage {
  readonly addresses: readonly string[];
  readonly nextCursor: string | null;
}

/** Everything the sampler needs from CoinGecko. Live, fixture and cached implementations share it. */
export interface CgSampleApi {
  /** Up to 20 pool addresses of one listing page. `mid` is page 3 of the top listing (ranks 41-60 are sliced by the caller). */
  listPools(source: PoolSource, page: number): Promise<readonly string[]>;
  /** `tx_from_address` of every row of one page of `pools/{pool}/trades`. */
  poolTradeAddresses(pool: string, cursor: string | null): Promise<PoolTradesPage>;
  /** One page (300 rows, newest first) of `wallets/{wallet}/trades` for a window of at most 30 days. */
  walletTrades(wallet: string, from: number, to: number, cursor: string | null): Promise<WalletTradesPage>;
  /** Latest ~183 day candles of `tokens/{mint}/ohlcv/day`. */
  tokenOhlcvDay(mint: string): Promise<readonly Candle[]>;
}

export interface SampleWindow {
  /** 1 = newest. */
  readonly index: number;
  /** Unix seconds, inclusive. */
  readonly from: number;
  readonly to: number;
}

export type PoolMix = { readonly [K in PoolSource]: number };

export interface KvStore {
  get(key: string): string | undefined;
  set(key: string, value: string): void;
}
