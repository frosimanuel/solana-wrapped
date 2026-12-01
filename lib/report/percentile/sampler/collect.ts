import type { CgSampleApi, PoolMix, PoolSource } from "./types";

/** Programs and relayers that show up as `tx_from_address` but are not wallets. Static, short on purpose. */
export const EXCLUDED_ADDRESSES: ReadonlySet<string> = new Set([
  "11111111111111111111111111111111",
  "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA",
  "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb",
]);

export interface CollectOptions {
  readonly mix: PoolMix;
  readonly pagesPerPool: number;
  readonly targetCandidates: number;
  readonly seedCallCap: number;
}

export interface CollectResult {
  readonly candidates: readonly string[];
  readonly pools: readonly { readonly address: string; readonly source: PoolSource; readonly pagesFetched: number }[];
  readonly seedCalls: number;
  readonly seedRows: number;
}

interface PoolState {
  readonly address: string;
  readonly source: PoolSource;
  pagesFetched: number;
  cursor: string | null;
  done: boolean;
}

const SOURCES: readonly PoolSource[] = ["top", "mid", "trending", "new"];

/** Listing page and slice per source: top = ranks 1-10, mid = ranks 51-60 (page 3, second half), trending, new. */
function listingFor(source: PoolSource): { page: number; offset: number } {
  if (source === "mid") return { page: 3, offset: 10 };
  return { page: 1, offset: 0 };
}

/** Seeds addresses from pool trades, deduped globally (exact case), stopping at the target or the seed-call cap. */
export async function collectCandidates(api: CgSampleApi, options: CollectOptions): Promise<CollectResult> {
  let seedCalls = 0;
  let seedRows = 0;
  const pools: PoolState[] = [];

  for (const source of SOURCES) {
    const want = options.mix[source];
    if (want <= 0) continue;
    if (seedCalls >= options.seedCallCap) break;
    const { page, offset } = listingFor(source);
    const listing = await api.listPools(source === "mid" ? "top" : source, page);
    seedCalls += 1;
    for (const address of listing.slice(offset, offset + want)) {
      pools.push({ address, source, pagesFetched: 0, cursor: null, done: false });
    }
  }

  const seen = new Set<string>();
  const candidates: string[] = [];
  const reachedTarget = (): boolean => candidates.length >= options.targetCandidates;

  for (let pageNo = 0; pageNo < options.pagesPerPool && !reachedTarget(); pageNo += 1) {
    for (const pool of pools) {
      if (reachedTarget() || seedCalls >= options.seedCallCap) break;
      if (pool.done) continue;
      const page = await api.poolTradeAddresses(pool.address, pool.cursor);
      seedCalls += 1;
      pool.pagesFetched += 1;
      pool.cursor = page.nextCursor;
      pool.done = page.nextCursor === null;
      seedRows += page.addresses.length;
      for (const address of page.addresses) {
        if (EXCLUDED_ADDRESSES.has(address) || seen.has(address)) continue;
        seen.add(address);
        candidates.push(address);
        if (reachedTarget()) break;
      }
    }
    if (seedCalls >= options.seedCallCap) break;
  }

  return {
    candidates,
    pools: pools.map((p) => ({ address: p.address, source: p.source, pagesFetched: p.pagesFetched })),
    seedCalls,
    seedRows,
  };
}
