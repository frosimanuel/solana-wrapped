import {
  ACTIVE_MIN_TRADES,
  BOT_DUST_AVG_TRADE_USD,
  BOT_PAGE_ROWS,
  BOT_ROUNDTRIP_MIN_BUYS,
  BOT_ROUNDTRIP_SECONDS,
  BOT_ROUNDTRIP_SHARE,
  BOT_ROWS_WINDOW_HOURS,
  BOT_UNIQUE_TOKENS_PER_DAY,
  NON_TOKEN_MINTS,
} from "./constants";
import { coingeckoTotals } from "../totals/totals";
import type { WalletTradeRow } from "./rows";

export type BotRule = "B1" | "B2" | "B3" | "B4";
export type DropReason = BotRule | "inactive";

export interface WalletVerdict {
  readonly kept: boolean;
  readonly droppedBy: DropReason | null;
}

/** B1: a full page (300 rows) spanning under 24 hours. Pass the newest page of the latest window. */
export function isBotB1(pageRows: readonly WalletTradeRow[]): boolean {
  if (pageRows.length < BOT_PAGE_ROWS) return false;
  const times = pageRows.map((r) => r.timestamp);
  const spanSeconds = Math.max(...times) - Math.min(...times);
  return spanSeconds < BOT_ROWS_WINDOW_HOURS * 3600;
}

/** B2: any UTC day with at least 40 distinct non-base mints (either leg). */
export function isBotB2(rows: readonly WalletTradeRow[]): boolean {
  const perDay = new Map<number, Set<string>>();
  for (const r of rows) {
    const day = Math.floor(r.timestamp / 86400);
    const mints = perDay.get(day) ?? new Set<string>();
    for (const mint of [r.fromToken, r.toToken]) {
      if (!NON_TOKEN_MINTS.has(mint)) mints.add(mint);
    }
    perDay.set(day, mints);
  }
  for (const mints of perDay.values()) {
    if (mints.size >= BOT_UNIQUE_TOKENS_PER_DAY) return true;
  }
  return false;
}

/** B3: at least 30% of buys (min 10 buys) are followed by a sell of the same mint within 60 seconds. */
export function isBotB3(rows: readonly WalletTradeRow[]): boolean {
  const sorted = rows.slice().sort((a, b) => a.timestamp - b.timestamp);
  const buys: { mint: string; at: number; key: string }[] = [];
  const sellsByMint = new Map<string, number[]>();
  const seenBuys = new Set<string>();

  for (const r of sorted) {
    const isBuy = !NON_TOKEN_MINTS.has(r.toToken);
    if (isBuy) {
      const key = `${r.txHash}:${r.toToken}`;
      if (!seenBuys.has(key)) {
        seenBuys.add(key);
        buys.push({ mint: r.toToken, at: r.timestamp, key });
      }
    }
    const isSell = !NON_TOKEN_MINTS.has(r.fromToken);
    if (isSell) {
      const list = sellsByMint.get(r.fromToken) ?? [];
      list.push(r.timestamp);
      sellsByMint.set(r.fromToken, list);
    }
  }

  const hasEnoughBuys = buys.length >= BOT_ROUNDTRIP_MIN_BUYS;
  if (!hasEnoughBuys) return false;
  let roundTrips = 0;
  for (const buy of buys) {
    const sells = sellsByMint.get(buy.mint) ?? [];
    const quickSell = sells.some((t) => t > buy.at && t - buy.at <= BOT_ROUNDTRIP_SECONDS);
    if (quickSell) roundTrips += 1;
  }
  return roundTrips / buys.length >= BOT_ROUNDTRIP_SHARE;
}

/**
 * B4 (D-036): average trade under $1 (volume USD over trades, the same CoinGecko trade view as the sample metrics).
 * Needs the fully fetched rows: the probe page is only the newest 30 days and could drop a wallet the full year keeps.
 */
export function isBotB4(rows: readonly WalletTradeRow[]): boolean {
  const { tradesCount, volumeUsd } = coingeckoTotals(rows);
  if (tradesCount === 0) return false;
  return volumeUsd / tradesCount < BOT_DUST_AVG_TRADE_USD;
}

/** Active: at least 10 distinct tx hashes in the window. */
export function isActive(rows: readonly WalletTradeRow[]): boolean {
  return new Set(rows.map((r) => r.txHash)).size >= ACTIVE_MIN_TRADES;
}

export interface ClassifyOptions {
  /** False on the probe page (activity and B4 are judged after all pages are fetched). */
  readonly requireActive: boolean;
}

/**
 * First rule that fires wins (B1, B2, B3, then inactive, then B4). Each drop is counted under its own rule by the caller.
 * `requireActive: true` means the fully fetched rows: only then are the inactive check and B4 applied.
 */
export function classifyWallet(rows: readonly WalletTradeRow[], options: ClassifyOptions): WalletVerdict {
  if (isBotB1(rows)) return { kept: false, droppedBy: "B1" };
  if (isBotB2(rows)) return { kept: false, droppedBy: "B2" };
  if (isBotB3(rows)) return { kept: false, droppedBy: "B3" };
  if (options.requireActive && !isActive(rows)) return { kept: false, droppedBy: "inactive" };
  if (options.requireActive && isBotB4(rows)) return { kept: false, droppedBy: "B4" };
  return { kept: true, droppedBy: null };
}
