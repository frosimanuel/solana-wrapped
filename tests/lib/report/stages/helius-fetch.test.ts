import { describe, expect, it } from "vitest";
import { createMemoryCache } from "@/lib/cache/memory";
import type { FullPage, FullRequest, HeliusFullTransaction, ParseResult } from "@/lib/clients/helius";
import {
  CURRENT_MONTH_TTL_SECONDS,
  HISTORY_FROM_SECONDS,
  HISTORY_KEEP,
  HISTORY_TX_CAP,
  fetchWalletTransactions,
  monthBuckets,
  type FetchClient,
} from "@/lib/report/stages/helius-fetch";

const WALLET = "Hq48KhQV8qCL8YFHBL2eqgKTH1WvLXJCMpDJaTtfcR3e";

function utc(month: number, day: number, hour = 0): number {
  return Date.UTC(2026, month - 1, day, hour) / 1000;
}

function makeTx(blockTime: number, index: number): HeliusFullTransaction {
  return {
    slot: blockTime,
    blockTime,
    transaction: { signatures: [`sig-${blockTime}-${index}`], message: { accountKeys: [WALLET] } },
    meta: { err: null, fee: 5000, preBalances: [1], postBalances: [1] },
  } as HeliusFullTransaction;
}

interface Fake {
  readonly client: FetchClient;
  readonly requests: FullRequest[];
  parseCalls: number;
  failParse: boolean;
}

function fakeClient(all: readonly HeliusFullTransaction[]): Fake {
  const requests: FullRequest[] = [];
  const fake: Fake = { client: undefined as unknown as FetchClient, requests, parseCalls: 0, failParse: false };
  const client: FetchClient = {
    async getTransactionsForAddress(request: FullRequest): Promise<FullPage> {
      requests.push(request);
      const inRange = all
        .filter((tx) => tx.blockTime >= (request.startTime ?? 0) && tx.blockTime <= (request.endTime ?? Infinity))
        .sort((a, b) => (request.sortOrder === "desc" ? b.blockTime - a.blockTime : a.blockTime - b.blockTime));
      const offset = request.paginationToken === undefined ? 0 : Number(request.paginationToken);
      const data = inRange.slice(offset, offset + request.limit);
      return { data, paginationToken: String(offset + data.length), credits: 10, malformed: 0 };
    },
    async parseTransactions(signatures: readonly string[]): Promise<ParseResult> {
      fake.parseCalls += 1;
      if (fake.failParse) throw new Error("parser down");
      return { entries: signatures.map((signature) => ({ signature })), calls: 1, credits: null };
    },
  };
  return Object.assign(fake, { client });
}

describe("monthBuckets", () => {
  it("splits the window on UTC month edges", () => {
    const buckets = monthBuckets(HISTORY_FROM_SECONDS, utc(3, 15));
    expect(buckets.map((b) => b.key)).toEqual(["2026-01", "2026-02", "2026-03"]);
    expect(buckets[0]?.start).toBe(utc(1, 1));
    expect(buckets[0]?.end).toBe(utc(2, 1) - 1);
    expect(buckets[2]?.end).toBe(utc(3, 15));
    expect(buckets[2]?.isFullMonth).toBe(false);
    expect(buckets[1]?.isFullMonth).toBe(true);
  });
});

describe("fetchWalletTransactions", () => {
  it("pages ascending across two pages in one month and stops on the short page", async () => {
    const txs = Array.from({ length: 1001 }, (_, i) => makeTx(utc(1, 2) + i, i));
    const fake = fakeClient(txs);
    const now = utc(1, 20) * 1000;
    const result = await fetchWalletTransactions(WALLET, { client: fake.client, cache: createMemoryCache(), now: () => now }, { keep: "oldest" });
    expect(fake.requests).toHaveLength(2);
    expect(fake.requests[0]?.sortOrder).toBe("asc");
    expect(fake.requests[0]?.paginationToken).toBeUndefined();
    expect(fake.requests[1]?.paginationToken).toBe("1000");
    expect(fake.requests[0]?.transactionDetails).toBe("full");
    expect(result.inputs).toHaveLength(1001);
    expect(result.coverage.credits).toBe(20);
    expect(result.coverage.truncated).toBe(false);
    expect(result.coverage.windowEnd).toBe(Math.floor(now / 1000));
    expect(result.inputs[0]?.parsed?.signature).toBe(result.inputs[0]?.tx.transaction.signatures[0]);
  });

  it("serves finalized months from cache with zero fetches", async () => {
    const txs = [makeTx(utc(1, 5), 0), makeTx(utc(2, 5), 0), makeTx(utc(3, 5), 0)];
    const fake = fakeClient(txs);
    let now = utc(3, 15) * 1000;
    const cache = createMemoryCache({ now: () => now });
    const deps = { client: fake.client, cache, now: () => now };
    await fetchWalletTransactions(WALLET, deps);
    const firstRun = fake.requests.length;
    expect(firstRun).toBe(3);
    now += (CURRENT_MONTH_TTL_SECONDS + 1) * 1000;
    const second = await fetchWalletTransactions(WALLET, deps);
    const months = fake.requests.slice(firstRun).map((r) => new Date((r.startTime ?? 0) * 1000).getUTCMonth() + 1);
    // January and February are finalized and cached; only March (current month, TTL expired) refetches.
    expect(months).toEqual([3]);
    expect(second.coverage.monthsFromCache).toBe(2);
    expect(second.coverage.monthsFetched).toBe(1);
    expect(second.inputs).toHaveLength(3);
  });

  it("does not cache a window clipped inside the month", async () => {
    const fake = fakeClient([makeTx(utc(3, 5), 0)]);
    let now = utc(3, 15) * 1000;
    const cache = createMemoryCache({ now: () => now });
    const deps = { client: fake.client, cache, now: () => now };
    await fetchWalletTransactions(WALLET, deps, { from: utc(3, 1) });
    now += (CURRENT_MONTH_TTL_SECONDS - 1) * 1000;
    await fetchWalletTransactions(WALLET, deps, { from: utc(3, 1) });
    // from is the first of the month and to is "now", so the window is clipped: no cache entry is written at all.
    expect(fake.requests).toHaveLength(2);
  });

  it("caches a full current month for 60 seconds only", async () => {
    const fake = fakeClient([makeTx(utc(3, 5), 0)]);
    let now = utc(3, 31, 23) * 1000;
    const cache = createMemoryCache({ now: () => now });
    const deps = { client: fake.client, cache, now: () => now };
    const options = { from: utc(3, 1), to: utc(4, 1) - 1 };
    await fetchWalletTransactions(WALLET, deps, options);
    now += (CURRENT_MONTH_TTL_SECONDS - 1) * 1000;
    await fetchWalletTransactions(WALLET, deps, options);
    expect(fake.requests).toHaveLength(1);
    now += 2 * 1000;
    await fetchWalletTransactions(WALLET, deps, options);
    expect(fake.requests).toHaveLength(2);
  });

  it("caps oldest first and labels the cut mid-month", async () => {
    const jan = [makeTx(utc(1, 3), 0), makeTx(utc(1, 9), 0), makeTx(utc(1, 20), 0)];
    const feb = [makeTx(utc(2, 2), 0), makeTx(utc(2, 7), 0), makeTx(utc(2, 12), 0), makeTx(utc(2, 25), 0)];
    const fake = fakeClient([...jan, ...feb]);
    const deps = { client: fake.client, cache: createMemoryCache(), now: () => utc(2, 28) * 1000 };
    const result = await fetchWalletTransactions(WALLET, deps, { maxTransactions: 5, keep: "oldest" });
    expect(result.inputs.map((i) => i.tx.blockTime)).toEqual([utc(1, 3), utc(1, 9), utc(1, 20), utc(2, 2), utc(2, 7)]);
    expect(result.coverage.truncated).toBe(true);
    expect(result.coverage.windowEnd).toBe(utc(2, 7));
    expect(result.coverage.transactions).toBe(5);
  });

  it("is not truncated when the history exactly fills the cap", async () => {
    const txs = [makeTx(utc(1, 3), 0), makeTx(utc(1, 9), 0), makeTx(utc(2, 2), 0)];
    const fake = fakeClient(txs);
    const now = utc(2, 28) * 1000;
    const result = await fetchWalletTransactions(WALLET, { client: fake.client, cache: createMemoryCache(), now: () => now }, { maxTransactions: 3 });
    expect(result.coverage.truncated).toBe(false);
    expect(result.coverage.windowEnd).toBe(Math.floor(now / 1000));
    expect(result.inputs).toHaveLength(3);
  });

  it("stops after a month boundary cut without fetching later months", async () => {
    const txs = [makeTx(utc(1, 3), 0), makeTx(utc(1, 9), 0), makeTx(utc(2, 2), 0), makeTx(utc(3, 2), 0)];
    const fake = fakeClient(txs);
    const deps = { client: fake.client, cache: createMemoryCache(), now: () => utc(3, 28) * 1000 };
    const result = await fetchWalletTransactions(WALLET, deps, { maxTransactions: 2, keep: "oldest" });
    expect(result.coverage.truncated).toBe(true);
    expect(result.coverage.windowEnd).toBe(utc(1, 9));
    // January fills the cap, February is probed for one more transaction, March is never requested.
    expect(fake.requests).toHaveLength(2);
  });

  it("does not cache a month that the cap cut", async () => {
    const txs = [makeTx(utc(1, 3), 0), makeTx(utc(1, 9), 0), makeTx(utc(1, 20), 0)];
    const fake = fakeClient(txs);
    const deps = { client: fake.client, cache: createMemoryCache(), now: () => utc(3, 1) * 1000 };
    await fetchWalletTransactions(WALLET, deps, { maxTransactions: 2 });
    const full = await fetchWalletTransactions(WALLET, deps, { maxTransactions: 10, to: utc(2, 1) - 1 });
    expect(full.inputs).toHaveLength(3);
    expect(full.coverage.monthsFromCache).toBe(0);
  });

  it("survives a Parsed Events outage and reports the month as unlabeled", async () => {
    const fake = fakeClient([makeTx(utc(1, 3), 0)]);
    fake.failParse = true;
    const deps = { client: fake.client, cache: createMemoryCache(), now: () => utc(1, 20) * 1000 };
    const result = await fetchWalletTransactions(WALLET, deps);
    expect(result.inputs).toHaveLength(1);
    expect(result.inputs[0]?.parsed).toBeNull();
    expect(result.coverage.unlabeledMonths).toBe(1);
  });

  it("exports the cap constant per D-013", () => {
    expect(HISTORY_TX_CAP).toBe(5000);
  });
});

describe("fetchWalletTransactions, newest first (the default)", () => {
  // A busy wallet: 7 transactions from January to March, cap 5. Oldest first kept Jan 3 to Feb 7 and stopped there.
  const jan = [makeTx(utc(1, 3), 0), makeTx(utc(1, 9), 0), makeTx(utc(1, 20), 0)];
  const feb = [makeTx(utc(2, 2), 0), makeTx(utc(2, 7), 0), makeTx(utc(2, 12), 0)];
  const mar = [makeTx(utc(3, 4), 0)];
  const now = utc(3, 10) * 1000;

  it("defaults to keeping the newest transactions", () => {
    expect(HISTORY_KEEP).toBe("recent");
  });

  it("keeps the newest transactions when the cap cuts, and the window ends at the newest signature", async () => {
    const fake = fakeClient([...jan, ...feb, ...mar]);
    const result = await fetchWalletTransactions(WALLET, { client: fake.client, cache: createMemoryCache(), now: () => now }, { maxTransactions: 5 });
    expect(result.inputs.map((i) => i.tx.blockTime)).toEqual([utc(1, 20), utc(2, 2), utc(2, 7), utc(2, 12), utc(3, 4)]);
    const newest = result.inputs.at(-1)?.tx.transaction.signatures[0];
    expect(newest).toBe(`sig-${utc(3, 4)}-0`);
    expect(result.coverage.truncated).toBe(true);
    expect(result.coverage.windowStart).toBe(utc(1, 20));
    expect(result.coverage.windowEnd).toBe(Math.floor(now / 1000));
    expect(result.coverage.to).toBe(Math.floor(now / 1000));
    expect(result.coverage.transactions).toBe(5);
    expect(fake.requests.every((r) => r.sortOrder === "desc")).toBe(true);
  });

  it("costs the same history calls as oldest first on a mirrored wallet: the walk changes direction, not size", async () => {
    // Newest first on 1 / 3 / 3 transactions (Jan / Feb / Mar) against oldest first on 3 / 3 / 1: same cap, same months.
    const recent = fakeClient([makeTx(utc(1, 3), 0), ...feb, makeTx(utc(3, 2), 0), makeTx(utc(3, 4), 0), makeTx(utc(3, 6), 0)]);
    const oldest = fakeClient([...jan, ...feb, ...mar]);
    await fetchWalletTransactions(WALLET, { client: recent.client, cache: createMemoryCache(), now: () => now }, { maxTransactions: 5 });
    await fetchWalletTransactions(WALLET, { client: oldest.client, cache: createMemoryCache(), now: () => now }, { maxTransactions: 5, keep: "oldest" });
    expect(recent.requests).toHaveLength(oldest.requests.length);
    // March, then February: the month the cap lands in is the last one requested, January is never asked for.
    expect(recent.requests.map((r) => new Date((r.startTime ?? 0) * 1000).getUTCMonth() + 1)).toEqual([3, 2]);
  });

  it("stops at a month boundary cut without fetching older months", async () => {
    const fake = fakeClient([...jan, ...feb, ...mar]);
    const result = await fetchWalletTransactions(WALLET, { client: fake.client, cache: createMemoryCache(), now: () => now }, { maxTransactions: 4 });
    expect(result.inputs.map((i) => i.tx.blockTime)).toEqual([utc(2, 2), utc(2, 7), utc(2, 12), utc(3, 4)]);
    expect(result.coverage.truncated).toBe(true);
    expect(result.coverage.windowStart).toBe(utc(2, 2));
    // March and February fill the cap; January is probed for one more transaction, nothing older is requested.
    expect(fake.requests).toHaveLength(3);
  });

  it("is not truncated, and starts January 1, when the history fits the cap", async () => {
    const fake = fakeClient([...jan, ...feb, ...mar]);
    const result = await fetchWalletTransactions(WALLET, { client: fake.client, cache: createMemoryCache(), now: () => now }, { maxTransactions: 7 });
    expect(result.coverage.truncated).toBe(false);
    expect(result.coverage.windowStart).toBe(HISTORY_FROM_SECONDS);
    expect(result.coverage.windowEnd).toBe(Math.floor(now / 1000));
    expect(result.inputs.map((i) => i.tx.blockTime)).toEqual([...jan, ...feb, ...mar].map((tx) => tx.blockTime));
  });

  it("returns the same transactions as oldest first for a wallet under the cap", async () => {
    const recent = fakeClient([...jan, ...feb, ...mar]);
    const oldest = fakeClient([...jan, ...feb, ...mar]);
    const a = await fetchWalletTransactions(WALLET, { client: recent.client, cache: createMemoryCache(), now: () => now });
    const b = await fetchWalletTransactions(WALLET, { client: oldest.client, cache: createMemoryCache(), now: () => now }, { keep: "oldest" });
    expect(a.inputs.map((i) => i.tx.transaction.signatures[0])).toEqual(b.inputs.map((i) => i.tx.transaction.signatures[0]));
    expect(a.coverage).toEqual(b.coverage);
    expect(recent.requests).toHaveLength(oldest.requests.length);
  });
});
