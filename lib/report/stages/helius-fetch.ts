import {
  MAX_TRANSACTIONS_PER_CALL,
  type FullPage,
  type FullRequest,
  type HeliusFullTransaction,
  type ParseResult,
  type ParsedEventEntry,
} from "@/lib/clients/helius";
import type { Cache } from "@/lib/cache/types";
import type { NormalizeInput } from "./normalize";

/**
 * Hard cap on transactions kept per report (D-013). Applied OLDEST first: the wallet is paged ascending from the
 * window start and everything after the cap is dropped, so opening positions and the moving-average cost basis stay
 * correct. A recent slice would misprice every later sell.
 */
export const HISTORY_TX_CAP = 5000;

/** Start of the report window: 2026-01-01T00:00:00Z. */
export const HISTORY_FROM_SECONDS = Date.UTC(2026, 0, 1) / 1000;

/** TTL for the month still in progress. Finalized months never expire. */
export const CURRENT_MONTH_TTL_SECONDS = 60;

/** TTL for a month cached without Parsed Events labels because the parser call failed. */
export const UNLABELED_MONTH_TTL_SECONDS = 60;

export interface FetchClient {
  getTransactionsForAddress(request: FullRequest): Promise<FullPage>;
  parseTransactions(signatures: readonly string[]): Promise<ParseResult>;
}

export interface FetchOptions {
  /** Unix seconds, inclusive. Defaults to HISTORY_FROM_SECONDS. */
  readonly from?: number;
  /** Unix seconds, inclusive. Defaults to now. */
  readonly to?: number;
  /** Defaults to HISTORY_TX_CAP. */
  readonly maxTransactions?: number;
}

export interface FetchDeps {
  readonly client: FetchClient;
  readonly cache: Cache;
  readonly now?: () => number;
}

export interface FetchCoverage {
  readonly from: number;
  readonly to: number;
  /** True when the cap cut the history. The newest transactions are the ones missing. */
  readonly truncated: boolean;
  /**
   * Unix seconds up to which history is complete. Equals `to` when not truncated; otherwise the blockTime of the last
   * kept transaction, so the UI can say "Jan 1 to <date>".
   */
  readonly windowEnd: number;
  readonly transactions: number;
  readonly monthsFromCache: number;
  readonly monthsFetched: number;
  /** getTransactionsForAddress credits spent in this call. Parsed Events cost is not observable. */
  readonly credits: number;
  readonly parsedEventsCalls: number;
  /** Months whose Parsed Events call failed; their swaps carry attribution "none". */
  readonly unlabeledMonths: number;
  /** Items Helius returned that did not match the expected shape. */
  readonly malformed: number;
}

export interface FetchResult {
  readonly inputs: readonly NormalizeInput[];
  readonly coverage: FetchCoverage;
}

interface MonthEntry {
  readonly txs: readonly HeliusFullTransaction[];
  readonly parsed: readonly ParsedEventEntry[];
  readonly labeled: boolean;
}

export interface MonthBucket {
  readonly key: string;
  /** Unix seconds, inclusive. */
  readonly start: number;
  /** Unix seconds, inclusive (last second of the window inside the month). */
  readonly end: number;
  /** Last second of the calendar month, whatever the window clip. */
  readonly monthEnd: number;
  /** True when the window covers the whole calendar month, so the result may be cached under the month key. */
  readonly isFullMonth: boolean;
}

export function monthBuckets(from: number, to: number): readonly MonthBucket[] {
  const buckets: MonthBucket[] = [];
  const first = new Date(from * 1000);
  let year = first.getUTCFullYear();
  let month = first.getUTCMonth();
  for (;;) {
    const monthStart = Date.UTC(year, month, 1) / 1000;
    if (monthStart > to) break;
    const nextStart = Date.UTC(year, month + 1, 1) / 1000;
    const key = `${year}-${String(month + 1).padStart(2, "0")}`;
    const start = Math.max(monthStart, from);
    const end = Math.min(nextStart - 1, to);
    const isFullMonth = start === monthStart && end === nextStart - 1;
    buckets.push({ key, start, end, monthEnd: nextStart - 1, isFullMonth });
    month += 1;
    if (month > 11) {
      month = 0;
      year += 1;
    }
  }
  return buckets;
}

function cacheKey(address: string, bucketKey: string): string {
  return `helius:txs:v1:${address}:${bucketKey}`;
}

function byTime(a: HeliusFullTransaction, b: HeliusFullTransaction): number {
  if (a.blockTime !== b.blockTime) return a.blockTime - b.blockTime;
  return a.slot - b.slot;
}

async function pageMonth(
  client: FetchClient,
  address: string,
  bucket: MonthBucket,
  wanted: number,
): Promise<{ txs: HeliusFullTransaction[]; exhausted: boolean; credits: number; malformed: number }> {
  const txs: HeliusFullTransaction[] = [];
  let token: string | undefined;
  let credits = 0;
  let malformed = 0;
  for (;;) {
    const page = await client.getTransactionsForAddress({
      address,
      startTime: bucket.start,
      endTime: bucket.end,
      limit: MAX_TRANSACTIONS_PER_CALL,
      paginationToken: token,
      sortOrder: "asc",
      transactionDetails: "full",
      maxSupportedTransactionVersion: 1,
      tokenAccounts: "balanceChanged",
    });
    credits += page.credits;
    malformed += page.malformed;
    txs.push(...page.data);
    // The token is non-null even on a short last page, so the page length is the stop signal.
    const isLastPage = page.data.length < MAX_TRANSACTIONS_PER_CALL || page.paginationToken === null;
    if (isLastPage) return { txs, exhausted: true, credits, malformed };
    if (txs.length >= wanted) return { txs, exhausted: false, credits, malformed };
    token = page.paginationToken;
  }
}

/**
 * True when the wallet is one of the transaction's signers. An account key without signer info (a bare string) counts
 * as signed, so a missing flag can never cost a label. D-014: only these transactions can be the wallet's own swaps;
 * everything else is a third-party transfer or airdrop that never needs a parser label.
 */
export function isSignedByWallet(tx: HeliusFullTransaction, address: string): boolean {
  for (const key of tx.transaction.message.accountKeys as readonly (string | { readonly pubkey: string; readonly signer?: boolean })[]) {
    if (typeof key === "string") {
      if (key === address) return true;
    } else if (key.pubkey === address) {
      return key.signer === true;
    }
  }
  return false;
}

async function labelMonth(
  client: FetchClient,
  address: string,
  txs: readonly HeliusFullTransaction[],
): Promise<{ parsed: ParsedEventEntry[]; labeled: boolean; calls: number }> {
  const signedTxs = txs.filter((tx) => isSignedByWallet(tx, address));
  if (signedTxs.length === 0) return { parsed: [], labeled: true, calls: 0 };
  const signatures = signedTxs.map((tx) => tx.transaction.signatures[0] as string);
  try {
    const result = await client.parseTransactions(signatures);
    return { parsed: [...result.entries], labeled: true, calls: result.calls };
  } catch {
    // Labels are optional: amounts come from wallet deltas, so a parser outage must not fail the report.
    return { parsed: [], labeled: false, calls: 0 };
  }
}

export async function fetchWalletTransactions(
  address: string,
  deps: FetchDeps,
  options: FetchOptions = {},
): Promise<FetchResult> {
  const now = deps.now ?? Date.now;
  const from = options.from ?? HISTORY_FROM_SECONDS;
  const to = options.to ?? Math.floor(now() / 1000);
  const cap = options.maxTransactions ?? HISTORY_TX_CAP;
  const nowSeconds = Math.floor(now() / 1000);

  const inputs: NormalizeInput[] = [];
  let truncated = false;
  let windowEnd = to;
  let monthsFromCache = 0;
  let monthsFetched = 0;
  let credits = 0;
  let parsedEventsCalls = 0;
  let unlabeledMonths = 0;
  let malformed = 0;

  for (const bucket of monthBuckets(from, to)) {
    const remaining = cap - inputs.length;
    const key = cacheKey(address, bucket.key);
    const isFinalized = bucket.monthEnd < nowSeconds;
    const cached = bucket.isFullMonth ? await deps.cache.get<MonthEntry>(key) : null;
    let entry: MonthEntry;
    let isComplete = true;

    if (cached !== null) {
      monthsFromCache += 1;
      entry = cached;
    } else {
      monthsFetched += 1;
      // Ask for one more than the room left so an exactly-full cap is not reported as truncated.
      const paged = await pageMonth(deps.client, address, bucket, remaining + 1);
      credits += paged.credits;
      malformed += paged.malformed;
      const sorted = paged.txs.slice().sort(byTime);
      isComplete = paged.exhausted && sorted.length <= remaining;
      const labels = await labelMonth(deps.client, address, isComplete ? sorted : sorted.slice(0, remaining));
      parsedEventsCalls += labels.calls;
      entry = { txs: sorted, parsed: labels.parsed, labeled: labels.labeled };
      if (isComplete && bucket.isFullMonth) {
        const ttl = isFinalized ? undefined : CURRENT_MONTH_TTL_SECONDS;
        const finalTtl = labels.labeled ? ttl : Math.min(ttl ?? UNLABELED_MONTH_TTL_SECONDS, UNLABELED_MONTH_TTL_SECONDS);
        await deps.cache.set(key, entry, finalTtl);
      }
    }
    if (!entry.labeled) unlabeledMonths += 1;

    const kept = entry.txs.slice(0, remaining);
    const bySignature = new Map<string, ParsedEventEntry>();
    for (const p of entry.parsed) bySignature.set(p.signature, p);
    for (const tx of kept) {
      inputs.push({ tx, parsed: bySignature.get(tx.transaction.signatures[0] as string) ?? null });
    }
    const cutHere = entry.txs.length > remaining || !isComplete;
    if (cutHere) {
      truncated = true;
      const last = kept[kept.length - 1];
      const lastKept = last === undefined ? inputs[inputs.length - 1]?.tx : last;
      windowEnd = lastKept === undefined ? from : lastKept.blockTime;
      break;
    }
  }

  return {
    inputs,
    coverage: {
      from,
      to,
      truncated,
      windowEnd,
      transactions: inputs.length,
      monthsFromCache,
      monthsFetched,
      credits,
      parsedEventsCalls,
      unlabeledMonths,
      malformed,
    },
  };
}
