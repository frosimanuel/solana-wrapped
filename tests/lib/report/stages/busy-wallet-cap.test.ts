import { describe, expect, it } from "vitest";
import { createMemoryCache } from "@/lib/cache/memory";
import type { FullPage, FullRequest, HeliusFullTransaction, ParseResult } from "@/lib/clients/helius";
import {
  HISTORY_TX_CAP,
  LABEL_CONCURRENCY,
  LABEL_FLUSH_ENTRIES,
  MAX_HISTORY_TX_CAP,
  advanceMonth,
  createMemoryBlobStore,
  monthBuckets,
  readHistoryTxCap,
  type AdvanceMonthResult,
  type FetchClient,
  type MonthCursor,
} from "@/lib/report/stages/helius-fetch";

// D-091: the raised cap is read from BUSY_WALLET_TX_CAP and clamped; Parsed Events batches go LABEL_CONCURRENCY at a
// time and give exactly the labels and calls the one-at-a-time order gave.

const WALLET = "Hq48KhQV8qCL8YFHBL2eqgKTH1WvLXJCMpDJaTtfcR3e";
const JAN = Date.UTC(2026, 0, 1) / 1000;
const NOW = Date.UTC(2026, 2, 1) * 1000;
const JANUARY = monthBuckets(JAN, Date.UTC(2026, 1, 1) / 1000 - 1)[0] as ReturnType<typeof monthBuckets>[number];

function signedTx(i: number): HeliusFullTransaction {
  return {
    slot: i,
    blockTime: JAN + i,
    transaction: { signatures: [`sig-${String(i).padStart(6, "0")}`], message: { accountKeys: [{ pubkey: WALLET, signer: true }] } },
    meta: { err: null, fee: 5000, preBalances: [1], postBalances: [1] },
  } as unknown as HeliusFullTransaction;
}

interface Fake {
  readonly client: FetchClient;
  readonly batches: string[][];
  inFlight: number;
  maxInFlight: number;
  failOnBatch: number | null;
}

function fakeClient(all: readonly HeliusFullTransaction[]): Fake {
  const fake: Fake = { client: undefined as unknown as FetchClient, batches: [], inFlight: 0, maxInFlight: 0, failOnBatch: null };
  const client: FetchClient = {
    async getTransactionsForAddress(request: FullRequest): Promise<FullPage> {
      const offset = request.paginationToken === undefined ? 0 : Number(request.paginationToken);
      const data = all.slice(offset, offset + request.limit);
      return { data, paginationToken: String(offset + data.length), credits: 10, malformed: 0 };
    },
    async parseTransactions(signatures: readonly string[]): Promise<ParseResult> {
      const index = fake.batches.length;
      fake.batches.push([...signatures]);
      fake.inFlight += 1;
      fake.maxInFlight = Math.max(fake.maxInFlight, fake.inFlight);
      // Later batches answer first, so a result that relied on arrival order would come out shuffled.
      await new Promise((resolve) => setTimeout(resolve, 5 - (index % 3)));
      fake.inFlight -= 1;
      if (fake.failOnBatch === index) throw new Error("parser down");
      return { entries: signatures.map((signature) => ({ signature, protocol: "jupiter" })), calls: 1, credits: null };
    },
  };
  return Object.assign(fake, { client });
}

interface MonthRun {
  readonly result: Extract<AdvanceMonthResult, { done: true }>;
  readonly fake: Fake;
  readonly steps: number;
}

/** Runs one month to the end, yielding every `yieldEvery` paid calls (never, when 0). */
async function runMonth(count: number, options: { labelConcurrency?: number; yieldEvery?: number; failOnBatch?: number } = {}): Promise<MonthRun> {
  const txs = Array.from({ length: count }, (_, i) => signedTx(i));
  const fake = fakeClient(txs);
  fake.failOnBatch = options.failOnBatch ?? null;
  const blobs = createMemoryBlobStore();
  const cache = createMemoryCache({ now: () => NOW });
  let cursor: MonthCursor | null = null;
  for (let steps = 1; steps < 500; steps += 1) {
    let units = 0;
    const yieldEvery = options.yieldEvery ?? 0;
    const step: AdvanceMonthResult = await advanceMonth({
      client: fake.client,
      cache,
      blobs,
      address: WALLET,
      bucket: JANUARY,
      remaining: 100_000,
      now: () => NOW,
      cursor,
      shouldYield: () => yieldEvery > 0 && units >= yieldEvery,
      onUnit: () => {
        units += 1;
      },
      ...(options.labelConcurrency === undefined ? {} : { labelConcurrency: options.labelConcurrency }),
    });
    if (step.done) return { result: step, fake, steps };
    cursor = step.cursor;
  }
  throw new Error("month never finished");
}

function labelsOf(run: MonthRun): readonly (string | null)[] {
  return run.result.result.inputs.map((input) => (input.parsed === null ? null : input.parsed.signature));
}

describe("readHistoryTxCap", () => {
  it("keeps the D-013 cap when the flag is unset, empty or not a number", () => {
    expect(readHistoryTxCap({})).toBe(HISTORY_TX_CAP);
    expect(readHistoryTxCap({ BUSY_WALLET_TX_CAP: "" })).toBe(HISTORY_TX_CAP);
    expect(readHistoryTxCap({ BUSY_WALLET_TX_CAP: "  " })).toBe(HISTORY_TX_CAP);
    expect(readHistoryTxCap({ BUSY_WALLET_TX_CAP: "lots" })).toBe(HISTORY_TX_CAP);
  });

  it("reads a raised cap and clamps it between 5,000 and 15,000", () => {
    expect(readHistoryTxCap({ BUSY_WALLET_TX_CAP: "10000" })).toBe(10_000);
    expect(readHistoryTxCap({ BUSY_WALLET_TX_CAP: "12345.9" })).toBe(12_345);
    expect(readHistoryTxCap({ BUSY_WALLET_TX_CAP: "100" })).toBe(HISTORY_TX_CAP);
    expect(readHistoryTxCap({ BUSY_WALLET_TX_CAP: "-1" })).toBe(HISTORY_TX_CAP);
    expect(readHistoryTxCap({ BUSY_WALLET_TX_CAP: "1000000" })).toBe(MAX_HISTORY_TX_CAP);
    expect(MAX_HISTORY_TX_CAP).toBe(15_000);
  });
});

describe("advanceMonth: concurrent Parsed Events batches", () => {
  it("sends up to LABEL_CONCURRENCY batches at once and labels exactly what one at a time labels", async () => {
    const concurrent = await runMonth(700);
    const serial = await runMonth(700, { labelConcurrency: 1 });
    expect(LABEL_CONCURRENCY).toBe(3);
    expect(concurrent.fake.maxInFlight).toBe(LABEL_CONCURRENCY);
    expect(serial.fake.maxInFlight).toBe(1);
    // Same 60-signature batches, same calls, same labels on the same transactions.
    expect(concurrent.fake.batches).toEqual(serial.fake.batches);
    expect(concurrent.fake.batches).toHaveLength(12);
    expect(concurrent.result.result.coverage.parsedEventsCalls).toBe(12);
    expect(labelsOf(concurrent)).toEqual(labelsOf(serial));
    expect(labelsOf(concurrent).every((label) => label !== null)).toBe(true);
  });

  it("gives the same labels when the month is split across many steps", async () => {
    const split = await runMonth(700, { yieldEvery: 2 });
    const whole = await runMonth(700);
    expect(split.steps).toBeGreaterThan(3);
    expect(split.fake.batches).toEqual(whole.fake.batches);
    expect(labelsOf(split)).toEqual(labelsOf(whole));
  });

  it("flushes labels to blobs past LABEL_FLUSH_ENTRIES and still returns every label in order", async () => {
    const count = LABEL_FLUSH_ENTRIES * 2 + 500;
    const run = await runMonth(count);
    const labels = labelsOf(run);
    expect(labels).toHaveLength(count);
    expect(labels).toEqual(run.result.result.inputs.map((input) => input.tx.transaction.signatures[0]));
  });

  it("drops the month's labels when one batch of a concurrent group fails, and keeps the transactions", async () => {
    const run = await runMonth(700, { failOnBatch: 4 });
    expect(run.result.result.inputs).toHaveLength(700);
    expect(run.result.result.coverage.unlabeledMonths).toBe(1);
    expect(labelsOf(run).every((label) => label === null)).toBe(true);
    // The group with the failure is the last one sent: no batch goes out after it.
    expect(run.fake.batches).toHaveLength(6);
  });
});
