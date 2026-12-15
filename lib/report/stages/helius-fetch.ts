import { CacheValueTooLargeError } from "@/lib/cache/errors";
import {
  MAX_TRANSACTIONS_PER_CALL,
  PARSED_EVENTS_BATCH_SIZE,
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

/**
 * Highest cap BUSY_WALLET_TX_CAP may set (D-091). Bound by size: 10,000 transactions in one month normalize to a 3.7 MB
 * events blob (busy-wallet.test.ts), so 15,000 stays under the 8 MB cache request guard with room to spare.
 */
export const MAX_HISTORY_TX_CAP = 15_000;

/** Environment name of the raised cap (D-091). Unset, empty or invalid keeps HISTORY_TX_CAP. */
export const BUSY_WALLET_TX_CAP_ENV = "BUSY_WALLET_TX_CAP";

/** Parsed Events batches in flight at once inside one month (D-091). The Helius limiter still bounds the rate. */
export const LABEL_CONCURRENCY = 3;

/**
 * Most Helius calls fetch-events makes in one step (D-091). The client refuses its 201st call (maxCalls 200), and with
 * Parsed Events batches in flight together a 40 s step at 5 calls a second could reach it, so the step yields well before.
 */
export const MAX_FETCH_CALLS_PER_STEP = 150;

/** Labels held in memory before they go to a blob, so one step's labels never make one oversized cache value. */
export const LABEL_FLUSH_ENTRIES = 1_800;

/**
 * The cap a new report runs with (D-091). Oldest first in every case, so a raised cap only moves the cut later: it never
 * changes how the transactions before the old cut are read. Never below HISTORY_TX_CAP, never above MAX_HISTORY_TX_CAP.
 */
export function readHistoryTxCap(env: Readonly<Record<string, string | undefined>>): number {
  const raw = env[BUSY_WALLET_TX_CAP_ENV];
  if (raw === undefined || raw.trim() === "") return HISTORY_TX_CAP;
  const n = Number(raw);
  if (!Number.isFinite(n)) return HISTORY_TX_CAP;
  return Math.min(MAX_HISTORY_TX_CAP, Math.max(HISTORY_TX_CAP, Math.floor(n)));
}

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

/** A month as cached: slim transactions (slimTransaction) and slim labels (slimParsedEntry), never full ones. */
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

/** v2 holds slim entries (slimTransaction / slimParsedEntry). v1 held full transactions and passed 10 MB on busy months. */
export function monthCacheKey(address: string, bucketKey: string): string {
  return `helius:txs:v2:${address}:${bucketKey}`;
}

function byTime(a: HeliusFullTransaction, b: HeliusFullTransaction): number {
  if (a.blockTime !== b.blockTime) return a.blockTime - b.blockTime;
  return a.slot - b.slot;
}

type AccountKey = HeliusFullTransaction["transaction"]["message"]["accountKeys"][number];
type TokenBalance = NonNullable<HeliusFullTransaction["meta"]["preTokenBalances"]>[number];

function pubkeyOf(key: AccountKey): string {
  return typeof key === "string" ? key : key.pubkey;
}

function slimKey(key: AccountKey): AccountKey {
  if (typeof key === "string") return key;
  return key.signer === undefined ? { pubkey: key.pubkey } : { pubkey: key.pubkey, signer: key.signer };
}

function slimBalances(list: HeliusFullTransaction["meta"]["preTokenBalances"], address: string): TokenBalance[] | null {
  if (list === null || list === undefined) return null;
  return list
    .filter((b) => b.owner === address)
    .map((b) => ({
      accountIndex: b.accountIndex,
      mint: b.mint,
      owner: b.owner,
      ...(b.programId === undefined ? {} : { programId: b.programId }),
      uiTokenAmount: { amount: b.uiTokenAmount.amount, decimals: b.uiTokenAmount.decimals },
    }));
}

/**
 * The part of a full transaction that normalize and the signer test read, for one wallet: the fee payer's and the
 * wallet's account keys with their SOL balances, the wallet's token balances, the set of program ids (outer and inner),
 * the fee, the error, times and version. A jsonParsed transaction is 10 to 45 KB; this is a few hundred bytes. Everything
 * cached or kept between steps is in this form, so a fresh fetch and a cached month normalize identically.
 */
export function slimTransaction(tx: HeliusFullTransaction, address: string): HeliusFullTransaction {
  const keys = tx.transaction.message.accountKeys;
  const walletIndex = keys.findIndex((key) => pubkeyOf(key) === address);
  const indices: number[] = keys.length === 0 ? [] : [0];
  if (walletIndex > 0) indices.push(walletIndex);
  const programs = new Set<string>();
  for (const ix of tx.transaction.message.instructions ?? []) if (ix.programId !== undefined) programs.add(ix.programId);
  for (const inner of tx.meta.innerInstructions ?? []) {
    for (const ix of inner.instructions) if (ix.programId !== undefined) programs.add(ix.programId);
  }
  return {
    slot: tx.slot,
    blockTime: tx.blockTime,
    ...(tx.version === undefined ? {} : { version: tx.version }),
    transaction: {
      signatures: [tx.transaction.signatures[0] as string],
      message: {
        accountKeys: indices.map((i) => slimKey(keys[i] as AccountKey)),
        instructions: [...programs].map((programId) => ({ programId })),
      },
    },
    meta: {
      err: tx.meta.err ?? null,
      fee: tx.meta.fee,
      preBalances: indices.map((i) => tx.meta.preBalances[i] ?? 0),
      postBalances: indices.map((i) => tx.meta.postBalances[i] ?? 0),
      preTokenBalances: slimBalances(tx.meta.preTokenBalances, address),
      postTokenBalances: slimBalances(tx.meta.postTokenBalances, address),
    },
  };
}

type ParsedData = NonNullable<NonNullable<NonNullable<ParsedEventEntry["parsed"]>["summary"]>["parsedData"]>;

function slimParsedData(data: ParsedData): ParsedData {
  return {
    ...(data.protocol === undefined ? {} : { protocol: data.protocol }),
    ...(data.kind === undefined ? {} : { kind: data.kind }),
    ...(data.input_mint === undefined ? {} : { input_mint: data.input_mint }),
    ...(data.output_mint === undefined ? {} : { output_mint: data.output_mint }),
    ...(data.inner_swaps === undefined ? {} : { inner_swaps: data.inner_swaps.map(() => 0) }),
  };
}

/**
 * The labels normalize reads from a Parsed Events entry: summary type, protocol, the description's first word (the
 * actor, for attribution) and the number of inner swaps. An entry is 20 to 65 KB; this is a few hundred bytes.
 */
export function slimParsedEntry(entry: ParsedEventEntry): ParsedEventEntry {
  const parsed = entry.parsed;
  if (parsed === null || parsed === undefined) return { signature: entry.signature, parsed };
  const summary = parsed.summary;
  if (summary === null || summary === undefined) return { signature: entry.signature, parsed: { summary } };
  const data = summary.parsedData;
  const hasData = data !== null && data !== undefined;
  return {
    signature: entry.signature,
    parsed: {
      summary: {
        ...(summary.type === undefined ? {} : { type: summary.type }),
        ...(summary.description === undefined ? {} : { description: summary.description.split(" ")[0] ?? "" }),
        ...(hasData ? { parsedData: slimParsedData(data) } : {}),
        ...(data === null ? { parsedData: null } : {}),
      },
    },
  };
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

/** Where a month in progress keeps its pages and labels between steps. Names are local to one job. */
export interface BlobStore {
  get<T>(name: string): Promise<T | null>;
  set(name: string, value: unknown): Promise<void>;
  delete(name: string): Promise<void>;
}

export function createMemoryBlobStore(): BlobStore {
  const store = new Map<string, unknown>();
  return {
    async get<T>(name: string): Promise<T | null> {
      return store.has(name) ? (store.get(name) as T) : null;
    },
    async set(name: string, value: unknown): Promise<void> {
      store.set(name, value);
    },
    async delete(name: string): Promise<void> {
      store.delete(name);
    },
  };
}

/**
 * Resume point of one month that did not finish inside a step. Pages fetched so far are in `page:{n}` blobs (at most
 * 1,000 slim transactions each), labels in `labels:{n}` blobs. Plain data: it lives in the job state.
 */
export interface MonthCursor {
  readonly bucketKey: string;
  readonly pages: number;
  readonly fetched: number;
  readonly paginationToken: string | null;
  /** True once getTransactionsForAddress returned a short page: the month has no more transactions. */
  readonly exhausted: boolean;
  /** True once paging stopped (exhausted, or one past the room left under the cap). */
  readonly pagingDone: boolean;
  /** Signatures sent to Parsed Events so far, in the order of the signed list. */
  readonly labeledSignatures: number;
  readonly labelChunks: number;
  readonly labelFailed: boolean;
  readonly credits: number;
  readonly malformed: number;
  readonly parsedEventsCalls: number;
}

export interface AdvanceMonthInput {
  readonly client: FetchClient;
  readonly cache: Cache;
  readonly blobs: BlobStore;
  readonly address: string;
  readonly bucket: MonthBucket;
  /** Transactions still allowed under the per-wallet cap. */
  readonly remaining: number;
  readonly now: () => number;
  readonly cursor: MonthCursor | null;
  /** Asked before every paid call; true means stop here and hand back a cursor. */
  readonly shouldYield: () => boolean;
  /** Called after every paid call (a page or a Parsed Events batch). */
  readonly onUnit: () => void;
  /** Parsed Events batches sent at once. Defaults to LABEL_CONCURRENCY; 1 is the old one-at-a-time order. */
  readonly labelConcurrency?: number;
}

export type AdvanceMonthResult =
  | { readonly done: false; readonly cursor: MonthCursor; readonly stepCredits: number }
  | { readonly done: true; readonly result: FetchResult; readonly stepCredits: number };

function pageBlob(bucketKey: string, n: number): string {
  return `fetch:${bucketKey}:page:${n}`;
}

function labelBlob(bucketKey: string, n: number): string {
  return `fetch:${bucketKey}:labels:${n}`;
}

function namesOf(count: number, nameOf: (n: number) => string): string[] {
  return Array.from({ length: count }, (_, n) => nameOf(n));
}

async function readBlobs<T>(blobs: BlobStore, names: readonly string[]): Promise<T[]> {
  const out: T[] = [];
  for (const name of names) {
    const value = await blobs.get<T[]>(name);
    if (value === null) throw new Error("fetch blob missing");
    out.push(...value);
  }
  return out;
}

function initialCursor(bucketKey: string): MonthCursor {
  return {
    bucketKey,
    pages: 0,
    fetched: 0,
    paginationToken: null,
    exhausted: false,
    pagingDone: false,
    labeledSignatures: 0,
    labelChunks: 0,
    labelFailed: false,
    credits: 0,
    malformed: 0,
    parsedEventsCalls: 0,
  };
}

interface MonthCounters {
  readonly fromCache: boolean;
  readonly credits: number;
  readonly parsedEventsCalls: number;
  readonly malformed: number;
}

/** The month as a one-bucket `fetchWalletTransactions` result: the cap cut, the window end and the coverage counters. */
function monthResult(bucket: MonthBucket, entry: MonthEntry, remaining: number, isComplete: boolean, counters: MonthCounters): FetchResult {
  const kept = entry.txs.slice(0, remaining);
  const bySignature = new Map<string, ParsedEventEntry>();
  for (const p of entry.parsed) bySignature.set(p.signature, p);
  const inputs: NormalizeInput[] = kept.map((tx) => ({ tx, parsed: bySignature.get(tx.transaction.signatures[0] as string) ?? null }));
  const truncated = entry.txs.length > remaining || !isComplete;
  const last = kept[kept.length - 1];
  const cutEnd = last === undefined ? bucket.start : last.blockTime;
  return {
    inputs,
    coverage: {
      from: bucket.start,
      to: bucket.end,
      truncated,
      windowEnd: truncated ? cutEnd : bucket.end,
      transactions: inputs.length,
      monthsFromCache: counters.fromCache ? 1 : 0,
      monthsFetched: counters.fromCache ? 0 : 1,
      credits: counters.credits,
      parsedEventsCalls: counters.parsedEventsCalls,
      unlabeledMonths: entry.labeled ? 0 : 1,
      malformed: counters.malformed,
    },
  };
}

/** The month cache is an optimization: a month too big to store is simply not cached, and the report goes on. */
async function cacheMonth(cache: Cache, key: string, entry: MonthEntry, ttl: number | undefined): Promise<void> {
  try {
    await cache.set(key, entry, ttl);
  } catch (err) {
    if (!(err instanceof CacheValueTooLargeError)) throw err;
  }
}

/** Up to `count` consecutive 60-signature batches starting at `from`. */
function nextBatches(signatures: readonly string[], from: number, count: number): readonly (readonly string[])[] {
  const batches: string[][] = [];
  for (let start = from; start < signatures.length && batches.length < count; start += PARSED_EVENTS_BATCH_SIZE) {
    batches.push(signatures.slice(start, start + PARSED_EVENTS_BATCH_SIZE));
  }
  return batches;
}

/**
 * Fetches one month in resumable units: one getTransactionsForAddress page or one Parsed Events batch at a time, asking
 * `shouldYield` before each (Parsed Events batches go LABEL_CONCURRENCY at a time, so the check is per group). On a yield the pages and labels gathered so far go to `blobs` and a cursor comes back; the
 * next call with that cursor continues where this one stopped. The calls made over all resumptions are the same as one
 * uninterrupted pass (same pages, same 60-signature batches), so splitting a month across steps costs nothing extra.
 */
export async function advanceMonth(input: AdvanceMonthInput): Promise<AdvanceMonthResult> {
  const { client, cache, blobs, address, bucket, remaining } = input;
  const key = monthCacheKey(address, bucket.key);
  const isFinalized = bucket.monthEnd < Math.floor(input.now() / 1000);

  if (input.cursor === null && bucket.isFullMonth) {
    const cached = await cache.get<MonthEntry>(key);
    if (cached !== null) {
      const counters: MonthCounters = { fromCache: true, credits: 0, parsedEventsCalls: 0, malformed: 0 };
      return { done: true, result: monthResult(bucket, cached, remaining, true, counters), stepCredits: 0 };
    }
  }

  let cursor = input.cursor ?? initialCursor(bucket.key);
  const creditsAtStart = cursor.credits;
  const pagesAtStart = cursor.pages;
  // Ask for one more than the room left so an exactly-full cap is not reported as truncated.
  const wanted = remaining + 1;
  const newPages: HeliusFullTransaction[][] = [];
  const newLabels: ParsedEventEntry[] = [];

  async function yieldHere(): Promise<AdvanceMonthResult> {
    for (const [i, page] of newPages.entries()) await blobs.set(pageBlob(bucket.key, pagesAtStart + i), page);
    const hasLabels = newLabels.length > 0;
    if (hasLabels) await blobs.set(labelBlob(bucket.key, cursor.labelChunks), newLabels);
    cursor = { ...cursor, labelChunks: cursor.labelChunks + (hasLabels ? 1 : 0) };
    return { done: false, cursor, stepCredits: cursor.credits - creditsAtStart };
  }

  while (!cursor.pagingDone) {
    if (input.shouldYield()) return yieldHere();
    const page = await client.getTransactionsForAddress({
      address,
      startTime: bucket.start,
      endTime: bucket.end,
      limit: MAX_TRANSACTIONS_PER_CALL,
      ...(cursor.paginationToken === null ? {} : { paginationToken: cursor.paginationToken }),
      sortOrder: "asc",
      transactionDetails: "full",
      maxSupportedTransactionVersion: 1,
      tokenAccounts: "balanceChanged",
    });
    input.onUnit();
    newPages.push(page.data.map((tx) => slimTransaction(tx, address)));
    const fetched = cursor.fetched + page.data.length;
    // The token is non-null even on a short last page, so the page length is the stop signal.
    const isLastPage = page.data.length < MAX_TRANSACTIONS_PER_CALL || page.paginationToken === null;
    const hasEnough = fetched >= wanted;
    cursor = {
      ...cursor,
      pages: cursor.pages + 1,
      fetched,
      paginationToken: page.paginationToken,
      exhausted: isLastPage,
      pagingDone: isLastPage || hasEnough,
      credits: cursor.credits + page.credits,
      malformed: cursor.malformed + page.malformed,
    };
  }

  const earlierPages = await readBlobs<HeliusFullTransaction>(blobs, namesOf(pagesAtStart, (n) => pageBlob(bucket.key, n)));
  const sorted = [...earlierPages, ...newPages.flat()].sort(byTime);
  const isComplete = cursor.exhausted && sorted.length <= remaining;
  const toLabel = isComplete ? sorted : sorted.slice(0, remaining);
  const signatures = toLabel.filter((tx) => isSignedByWallet(tx, address)).map((tx) => tx.transaction.signatures[0] as string);

  const concurrency = Math.max(1, Math.floor(input.labelConcurrency ?? LABEL_CONCURRENCY));
  while (!cursor.labelFailed && cursor.labeledSignatures < signatures.length) {
    if (input.shouldYield()) return yieldHere();
    // The same 60-signature batches as one at a time, sent `concurrency` at once; entries keep batch order.
    const batches = nextBatches(signatures, cursor.labeledSignatures, concurrency);
    const settled = await Promise.allSettled(batches.map((batch) => client.parseTransactions(batch)));
    for (let i = 0; i < batches.length; i += 1) input.onUnit();
    let calls = 0;
    let sent = 0;
    let failed = false;
    const entries: ParsedEventEntry[] = [];
    for (const [i, outcome] of settled.entries()) {
      if (outcome.status === "rejected") {
        failed = true;
        continue;
      }
      calls += outcome.value.calls;
      sent += (batches[i] as readonly string[]).length;
      entries.push(...outcome.value.entries.map(slimParsedEntry));
    }
    if (failed) {
      // Labels are optional: amounts come from wallet deltas, so a parser outage must not fail the report.
      cursor = { ...cursor, labelFailed: true, parsedEventsCalls: cursor.parsedEventsCalls + calls };
      continue;
    }
    newLabels.push(...entries);
    cursor = { ...cursor, labeledSignatures: cursor.labeledSignatures + sent, parsedEventsCalls: cursor.parsedEventsCalls + calls };
    if (newLabels.length >= LABEL_FLUSH_ENTRIES) {
      await blobs.set(labelBlob(bucket.key, cursor.labelChunks), newLabels.splice(0));
      cursor = { ...cursor, labelChunks: cursor.labelChunks + 1 };
    }
  }

  const labeled = !cursor.labelFailed;
  const labelNames = namesOf(cursor.labelChunks, (n) => labelBlob(bucket.key, n));
  const earlierLabels = labeled ? await readBlobs<ParsedEventEntry>(blobs, labelNames) : [];
  const entry: MonthEntry = { txs: sorted, parsed: labeled ? [...earlierLabels, ...newLabels] : [], labeled };
  if (isComplete && bucket.isFullMonth) {
    const ttl = isFinalized ? undefined : CURRENT_MONTH_TTL_SECONDS;
    const finalTtl = labeled ? ttl : Math.min(ttl ?? UNLABELED_MONTH_TTL_SECONDS, UNLABELED_MONTH_TTL_SECONDS);
    await cacheMonth(cache, key, entry, finalTtl);
  }
  for (const name of [...namesOf(pagesAtStart, (n) => pageBlob(bucket.key, n)), ...labelNames]) await blobs.delete(name);
  const counters: MonthCounters = { fromCache: false, credits: cursor.credits, parsedEventsCalls: cursor.parsedEventsCalls, malformed: cursor.malformed };
  return { done: true, result: monthResult(bucket, entry, remaining, isComplete, counters), stepCredits: cursor.credits - creditsAtStart };
}

/** One uninterrupted pass over the window (scripts and tests). The report pipeline calls `advanceMonth` step by step. */
export async function fetchWalletTransactions(
  address: string,
  deps: FetchDeps,
  options: FetchOptions = {},
): Promise<FetchResult> {
  const now = deps.now ?? Date.now;
  const from = options.from ?? HISTORY_FROM_SECONDS;
  const to = options.to ?? Math.floor(now() / 1000);
  const cap = options.maxTransactions ?? HISTORY_TX_CAP;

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
    const step = await advanceMonth({
      client: deps.client,
      cache: deps.cache,
      blobs: createMemoryBlobStore(),
      address,
      bucket,
      remaining: cap - inputs.length,
      now,
      cursor: null,
      shouldYield: () => false,
      onUnit: () => undefined,
    });
    if (!step.done) throw new Error("advanceMonth yielded without being asked to");
    const month = step.result;
    const previousLast = inputs[inputs.length - 1]?.tx.blockTime;
    inputs.push(...month.inputs);
    monthsFromCache += month.coverage.monthsFromCache;
    monthsFetched += month.coverage.monthsFetched;
    credits += month.coverage.credits;
    parsedEventsCalls += month.coverage.parsedEventsCalls;
    unlabeledMonths += month.coverage.unlabeledMonths;
    malformed += month.coverage.malformed;
    if (month.coverage.truncated) {
      truncated = true;
      // A month cut before its own first transaction ends the window at the last transaction kept before it.
      const hasOwn = month.inputs.length > 0;
      windowEnd = hasOwn ? month.coverage.windowEnd : (previousLast ?? from);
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
