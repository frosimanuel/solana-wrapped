import type { Provenance } from "./provenance-types";

import type {
  Leg,
  Mint,
  PnlEvent,
  PnlSwapEvent as SwapEvent,
  PnlTransferInEvent as TransferInEvent,
  PnlTransferOutEvent as TransferOutEvent,
} from "@/lib/events/types";

export type { Leg, Mint, PnlEvent, SwapEvent, TransferInEvent, TransferOutEvent };

export type Denomination = "usd" | "sol" | "unresolved";

export interface Candle {
  /** YYYY-MM-DD UTC. */
  readonly day: string;
  readonly close: number;
  /** Null for market_chart series (no per-candle volume). */
  readonly volumeUsd: number | null;
}

export type SeriesOrigin = "coins/market_chart/range" | "onchain/ohlcv/day";

export interface DailySeries {
  readonly mint: Mint;
  readonly denomination: Denomination;
  /** Sparse: absent day = no data, never 0. */
  readonly candles: ReadonlyMap<string, Candle>;
  readonly origin: SeriesOrigin;
  /** Exact path for provenance. */
  readonly endpoint: string;
  readonly coingeckoCoinId: string | null;
  /** Set when days before the token series start were filled from the launch pool's OHLCV. */
  readonly poolFill?: PoolFill;
}

export interface PoolFill {
  readonly pool: string;
  readonly dexId: string | null;
  readonly days: number;
  readonly firstDay: string;
  readonly lastDay: string;
  /** onchain/networks/solana/pools/{pool}/ohlcv/day */
  readonly endpoint: string;
}

export type UnpricedReason = "no-series" | "no-candle-in-lookback" | "denomination-unresolved" | "non-positive";

export type PriceLookup =
  | { readonly kind: "exact"; readonly usd: number; readonly day: string }
  | { readonly kind: "carried"; readonly usd: number; readonly day: string; readonly ageDays: number }
  | { readonly kind: "unpriced"; readonly reason: UnpricedReason };

export type OpeningPrice =
  | { readonly kind: "exact"; readonly usd: number; readonly day: string }
  | { readonly kind: "substitute"; readonly usd: number; readonly day: string; readonly substituteDay: string }
  | { readonly kind: "unpriced"; readonly reason: UnpricedReason };

/** Everything the engine reads. No I/O: the caller loads these through the client. */
export interface PricingInputs {
  /** SOL/USD daily series (coins/solana/market_chart/range). Null = unavailable. */
  readonly sol: DailySeries | null;
  /** Token series by mint. Absent = no price history (R1). */
  readonly series: ReadonlyMap<Mint, DailySeries>;
  /** Current USD price per mint (token_price). Null or absent = no current price, never 0. */
  readonly currentPrices: ReadonlyMap<Mint, number | null>;
  /** When the report was requested; decides current price vs. as-of candle. Defaults to asOf. */
  readonly requestTime?: Date;
}

export type NotCountedKind =
  | "invalid-event"
  | "duplicate-signature"
  | "unpriced-swap"
  | "no-basis"
  | "unpriced-holding"
  | "no-price-history";

export interface NotCountedEntry {
  readonly kind: NotCountedKind;
  readonly mint: Mint | null;
  readonly signature: string | null;
  readonly day: string | null;
  readonly qty: number | null;
  readonly proceedsUsd: number | null;
  readonly reason: string;
}

export interface Coverage {
  readonly notCounted: readonly NotCountedEntry[];
  readonly counts: {
    readonly invalid: number;
    readonly duplicates: number;
    readonly unpricedSwaps: number;
    readonly noBasis: number;
    readonly unpricedHoldings: number;
    readonly noPriceHistory: number;
    readonly feeDaysUnpriced: number;
  };
  /** True when no fee data came with the events (e.g. CoinGecko trade rows carry none). */
  readonly feesUnknown: boolean;
}

export interface Realization {
  readonly mint: Mint;
  readonly signature: string;
  readonly blockTime: number;
  readonly qty: number;
  readonly proceedsUsd: number;
  readonly basisUsd: number;
  readonly pnlUsd: number;
  readonly basisKind: "average" | "opening";
  /** Set on opening realizations: where the Jan 1 price came from. */
  readonly openingPrice?: OpeningPrice;
}

/** A priced sell, whatever its basis. Counterfactual input. */
export interface SellRecord {
  readonly mint: Mint;
  readonly signature: string;
  readonly blockTime: number;
  readonly qty: number;
  readonly unitPriceUsd: number;
  readonly proceedsUsd: number;
}

export interface BuyRecord {
  readonly mint: Mint;
  readonly signature: string;
  readonly blockTime: number;
  readonly qty: number;
  readonly unitPriceUsd: number;
  readonly costUsd: number;
  /** The mint the wallet gave for this buy (SOL, a stablecoin or another token). Absent on hand-built records. */
  readonly paidMint?: Mint;
}

export interface TokenPnl {
  readonly mint: Mint;
  readonly realizedUsd: number;
  readonly unrealizedUsd: number | null;
  readonly qty: number;
  readonly unknownQty: number;
  readonly avgCostUsd: number;
  readonly buys: number;
  readonly sells: number;
  readonly tradedUsd: number;
  readonly realizations: readonly Realization[];
  readonly openingOnly: boolean;
  readonly dust: boolean;
  readonly valuedAt: "current" | "candle" | "unpriced" | "none";
  readonly currentPriceUsd: number | null;
  readonly holdingValueUsd: number | null;
}

export interface Ledger {
  readonly perToken: ReadonlyMap<Mint, TokenPnl>;
  readonly realizations: readonly Realization[];
  readonly sells: readonly SellRecord[];
  readonly buys: readonly BuyRecord[];
  readonly totals: {
    readonly realizedUsd: number;
    readonly unrealizedUsd: number;
    readonly totalPnlUsd: number;
    readonly feesPaidSol: number;
    readonly feesPaidUsd: number;
    readonly totalPnlAfterFeesUsd: number;
    readonly transfersOutUsd: number;
    readonly stillHolding: number;
  };
  readonly biggest: {
    readonly winToken: Mint | null;
    readonly lossToken: Mint | null;
    readonly winEvidence: readonly Realization[];
    readonly lossEvidence: readonly Realization[];
    readonly bestRealization: Realization | null;
    readonly worstRealization: Realization | null;
  };
  readonly coverage: Coverage;
  readonly provenance: {
    readonly realizedPnl: Provenance;
    readonly unrealizedPnl: Provenance;
    readonly feesPaid: Provenance;
  };
}

export type SwapPriceSource = "stable" | "sol" | "token-token" | "unpriced";

export interface SwapPrice {
  readonly valueUsd: number | null;
  readonly source: SwapPriceSource;
  readonly priceDisagreement: boolean;
  readonly detail: string;
}
