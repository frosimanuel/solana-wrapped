import { SAMPLE_CALL_CAP } from "../constants";
import { dedupeRows, type WalletTradeRow } from "../rows";
import type { CgSampleApi, SampleWindow, WalletTradesPage } from "./types";

export interface WalletFetchResult {
  readonly rows: readonly WalletTradeRow[];
  /** Includes the probe call that produced `firstPage`. Never exceeds the cap. */
  readonly callsUsed: number;
  readonly truncated: boolean;
}

/**
 * Spec 4.3 fetch order, at most `cap` calls per wallet:
 * 1. call 1 is W1 page 1 (the bot probe, passed in as `firstPage`, never re-fetched);
 * 2. calls 2-12 are page 1 of W2..W12, newest to oldest;
 * 3. the rest follow `next_cursor`, one page per turn, round-robin over windows that still have one, oldest first;
 * 4. a window with an unconsumed cursor at the cap sets `truncated`.
 */
export async function fetchWalletRows(
  api: CgSampleApi,
  wallet: string,
  windows: readonly SampleWindow[],
  firstPage: WalletTradesPage,
  cap: number = SAMPLE_CALL_CAP,
): Promise<WalletFetchResult> {
  const rows: WalletTradeRow[] = [...firstPage.rows];
  const cursors = new Map<number, string | null>();
  cursors.set(windows[0]!.index, firstPage.nextCursor);
  let used = 1;

  for (const win of windows.slice(1)) {
    if (used >= cap) break;
    const page = await api.walletTrades(wallet, win.from, win.to, null);
    used += 1;
    rows.push(...page.rows);
    cursors.set(win.index, page.nextCursor);
  }

  const oldestFirst = windows.slice().reverse();
  let progressed = true;
  while (used < cap && progressed) {
    progressed = false;
    for (const win of oldestFirst) {
      if (used >= cap) break;
      const cursor = cursors.get(win.index) ?? null;
      if (cursor === null) continue;
      const page = await api.walletTrades(wallet, win.from, win.to, cursor);
      used += 1;
      progressed = true;
      rows.push(...page.rows);
      cursors.set(win.index, page.nextCursor);
    }
  }

  const truncated = [...cursors.values()].some((c) => c !== null);
  return { rows: dedupeRows(rows), callsUsed: used, truncated };
}
