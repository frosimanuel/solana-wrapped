import { readFileSync } from "node:fs";
import { WSOL_MINT } from "@/lib/report/pricing/constants";
import { dayOfUnix } from "@/lib/report/pricing/dates";
import type { Candle, DailySeries, Denomination, Mint } from "@/lib/report/pricing/types";

export function fixture<T>(name: string): T {
  return JSON.parse(readFileSync(new URL(`../../../../fixtures/coingecko/${name}`, import.meta.url), "utf8")) as T;
}

export const WIF = "EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm";
export const HOMELESS = "BNs4XQRzJcMC1pqhKKjfsJrmFXHXoWhaGo2D1DJGpump";
export const GROK = "569Mcff7sfW4C1JryZN67YUYjNfE6zMhX1Sx4co8pump";

type RawRow = readonly number[];

export function rawCandles(...files: string[]): { timestamp: number; close: number; volumeUsd: number }[] {
  const out: { timestamp: number; close: number; volumeUsd: number }[] = [];
  for (const file of files) {
    const rows = fixture<{ data: { attributes: { ohlcv_list: RawRow[] } } }>(file).data.attributes.ohlcv_list;
    for (const r of rows) out.push({ timestamp: r[0] as number, close: r[4] as number, volumeUsd: r[5] as number });
  }
  return out;
}

export function makeSeries(
  mint: Mint,
  entries: readonly (readonly [string, number, number | null])[],
  denomination: Denomination = "usd",
  origin: DailySeries["origin"] = "onchain/ohlcv/day",
): DailySeries {
  const candles = new Map<string, Candle>();
  for (const [day, close, volumeUsd] of entries) candles.set(day, { day, close, volumeUsd });
  return { mint, denomination, candles, origin, endpoint: `test/${mint}`, coingeckoCoinId: null };
}

export function fixtureSeries(mint: Mint, files: string[], denomination: Denomination = "usd"): DailySeries {
  const candles = new Map<string, Candle>();
  for (const c of rawCandles(...files)) {
    const day = dayOfUnix(c.timestamp);
    candles.set(day, { day, close: c.close, volumeUsd: c.volumeUsd });
  }
  return {
    mint,
    denomination,
    candles,
    origin: "onchain/ohlcv/day",
    endpoint: `onchain/networks/solana/tokens/${mint}/ohlcv/day`,
    coingeckoCoinId: null,
  };
}

export function solSeries(entries: readonly (readonly [string, number])[]): DailySeries {
  return makeSeries(WSOL_MINT, entries.map(([d, p]) => [d, p, null] as const), "usd", "coins/market_chart/range");
}

export function unix(iso: string): number {
  return Date.parse(iso) / 1000;
}
