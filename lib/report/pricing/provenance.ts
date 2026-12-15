import { POOL_OHLCV_METHOD } from "./constants";
import type { Provenance } from "./provenance-types";
import type { PoolFill } from "./types";

export const WINDOW_START = "2026-01-01";

export function realizedProvenance(asOfIso: string, notes: readonly string[]): Provenance {
  return {
    source: "coingecko+helius",
    endpoint:
      "helius getTransactionsForAddress + coins/solana/market_chart/range + (coins/{id}/market_chart/range | onchain/networks/solana/tokens/{mint}/ohlcv/day)",
    method: "moving-average cost basis; SOL and USDC/USDT as cash legs; daily close prices; before network fees",
    window: `${WINDOW_START}..2026-12-31 UTC (through ${asOfIso})`,
    notes,
  };
}

export function unrealizedProvenance(asOfIso: string, usesCandle: boolean, notes: readonly string[]): Provenance {
  return {
    source: "coingecko",
    endpoint: usesCandle
      ? "onchain/networks/solana/tokens/{mint}/ohlcv/day"
      : "onchain/simple/networks/solana/token_price/{mints}",
    method: "qty x current price - moving-average cost",
    window: `as of ${asOfIso}`,
    notes,
  };
}

export function feesProvenance(asOfIso: string, notes: readonly string[]): Provenance {
  return {
    source: "helius",
    endpoint: "getTransactionsForAddress (meta.fee)",
    method: "sum of lamports / 1e9; USD at SOL daily close (coins/solana/market_chart/range)",
    window: `${WINDOW_START}..2026-12-31 UTC (through ${asOfIso})`,
    notes,
  };
}

export function counterfactualProvenance(args: {
  readonly seriesEndpoint: string;
  readonly seriesOrigin: string;
  readonly windowStart: string;
  readonly windowEnd: string;
  readonly peakDay: string | null;
  readonly isComplete: boolean;
  readonly isMirror: boolean;
  readonly poolFill?: PoolFill;
}): Provenance {
  const method = args.isMirror
    ? "min daily close in the 30 days after the buy vs. the price you bought at (window D+1..D+30 UTC, complete|partial)"
    : "max daily close in the 30 days after the sale vs. the price you sold at (window D+1..D+30 UTC, complete|partial)";
  const notes = [`window ${args.isComplete ? "complete" : "partial"}`, `series origin ${args.seriesOrigin}`];
  if (args.peakDay !== null) notes.push(`${args.isMirror ? "trough" : "peak"} day ${args.peakDay}`);
  const fill = args.poolFill;
  if (fill !== undefined) {
    notes.push(`pool OHLCV fill: ${fill.days} days ${fill.firstDay}..${fill.lastDay} from ${fill.dexId ?? "unknown"} pool ${fill.pool}`);
    notes.push(POOL_OHLCV_METHOD);
  }
  const hasBothEndpoints = fill !== undefined && fill.endpoint !== args.seriesEndpoint;
  return {
    source: "coingecko",
    endpoint: hasBothEndpoints ? `${args.seriesEndpoint} + ${fill.endpoint}` : args.seriesEndpoint,
    method,
    window: `${args.windowStart}..${args.windowEnd}`,
    notes,
  };
}

export function openingProvenance(substituteDay: string | null): Provenance {
  const suffix = substituteDay === null ? "" : ` (first candle after it: ${substituteDay})`;
  return {
    source: "coingecko",
    endpoint: "coins/{id}/market_chart/range | onchain/networks/solana/tokens/{mint}/ohlcv/day",
    method: `Jan 1 2026 daily close${suffix}`,
    window: WINDOW_START,
  };
}

export function deathProvenance(endpoint: string): Provenance {
  return {
    source: "coingecko",
    endpoint,
    method: "last daily candle with volume >= $100 (DEATH_VOLUME_USD)",
    window: "full candle history returned (~365 days)",
  };
}
