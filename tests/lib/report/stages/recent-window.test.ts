import { describe, expect, it } from "vitest";
import { createMemoryCache } from "@/lib/cache/memory";
import type { FetchImpl } from "@/lib/clients/fetch-with-budget";
import { createHeliusClient } from "@/lib/clients/helius";
import { createDiagnostics } from "@/lib/report/diagnostics";
import { HISTORY_FROM_SECONDS, HISTORY_TX_CAP } from "@/lib/report/stages/helius-fetch";
import { createStages, defaultStageDeps, type FetchState } from "@/lib/report/stages/pipeline";
import type { StageContext } from "@/lib/report/types";

// The judge's busy wallet: more than 5,000 transactions this year. The fetch stage used to keep the oldest 5,000 and stop
// in early spring ("January 1 to March 16"); it now keeps the newest 5,000, so the window ends at the newest signature.

const WALLET = "Hq48KhQV8qCL8YFHBL2eqgKTH1WvLXJCMpDJaTtfcR3e";
const NOW = Date.UTC(2026, 3, 10, 12); // 2026-04-10: months 2026-01..2026-04

function utc(month: number, day: number): number {
  return Date.UTC(2026, month - 1, day) / 1000;
}

/** `count` transactions spread one minute apart from `start`. */
function spread(start: number, count: number): number[] {
  return Array.from({ length: count }, (_, i) => start + i * 60);
}

// 2,000 in January, 1,500 in February, 1,000 in March, 503 in April: 5,003, three over the cap.
const BLOCK_TIMES = [...spread(utc(1, 2), 2000), ...spread(utc(2, 2), 1500), ...spread(utc(3, 2), 1000), ...spread(utc(4, 2), 503)];
const NEWEST = BLOCK_TIMES[BLOCK_TIMES.length - 1] as number;

function signatureOf(blockTime: number): string {
  return `sig-${blockTime}`;
}

function rawTx(blockTime: number): Record<string, unknown> {
  return {
    slot: blockTime,
    blockTime,
    transaction: { signatures: [signatureOf(blockTime)], message: { accountKeys: [WALLET] } },
    meta: { err: null, fee: 5000, preBalances: [1], postBalances: [1] },
  };
}

function json(body: unknown): Response {
  return new Response(JSON.stringify(body), { status: 200, headers: { "content-type": "application/json" } });
}

interface Fake {
  readonly impl: FetchImpl;
  readonly calls: { readonly sortOrder: string; readonly gte: number }[];
}

/** Serves getTransactionsForAddress like Helius: blockTime filters, sort order, an offset pagination token. */
function fakeHelius(): Fake {
  const calls: { sortOrder: string; gte: number }[] = [];
  const impl: FetchImpl = async (input, init) => {
    if (String(input).includes("parsed-events")) return json([]);
    const body = JSON.parse(String(init?.body ?? "null")) as { params?: unknown[] };
    const config = (body.params?.[1] ?? {}) as {
      limit: number;
      sortOrder: "asc" | "desc";
      paginationToken?: string;
      filters?: { blockTime?: { gte?: number; lte?: number } };
    };
    const gte = config.filters?.blockTime?.gte ?? 0;
    const lte = config.filters?.blockTime?.lte ?? Number.MAX_SAFE_INTEGER;
    calls.push({ sortOrder: config.sortOrder, gte });
    const inRange = BLOCK_TIMES.filter((t) => t >= gte && t <= lte).sort((a, b) => (config.sortOrder === "desc" ? b - a : a - b));
    const offset = config.paginationToken === undefined ? 0 : Number(config.paginationToken);
    const page = inRange.slice(offset, offset + config.limit);
    return json({ jsonrpc: "2.0", id: "1", result: { data: page.map(rawTx), paginationToken: String(offset + page.length) } });
  };
  return { impl, calls };
}

/** The first state of a job started before newest-first reading: no `keep`, no `windowStart`. */
const LEGACY_START: FetchState = {
  from: HISTORY_FROM_SECONDS,
  to: Math.floor(NOW / 1000),
  monthIndex: 0,
  kept: 0,
  truncated: false,
  windowEnd: Math.floor(NOW / 1000),
  lastBlockTime: null,
  months: [],
  monthsFromCache: 0,
  monthsFetched: 0,
  parsedEventsCalls: 0,
  unlabeledMonths: 0,
  malformed: 0,
  droppedDust: 0,
  droppedUntouched: 0,
  perpsTxCount: 0,
  complete: false,
  cursor: null,
};

/** Runs the fetch stage step by step (a zero step budget: one paid call per step) until it reports complete. */
async function runFetch(fake: Fake, start?: FetchState): Promise<{ readonly state: FetchState; readonly steps: number }> {
  const helius = (): ReturnType<typeof createHeliusClient> =>
    createHeliusClient({ env: { HELIUS_API_KEY: "test-key" }, fetchImpl: fake.impl, sleep: async () => {}, requestsPerSecond: 1000, now: () => NOW });
  const stage = createStages({ ...defaultStageDeps, makeHelius: helius, stepBudgetMs: 0 }).find((s) => s.name === "fetch-events");
  if (stage === undefined) throw new Error("no fetch-events stage");
  const cache = createMemoryCache({ now: () => NOW });
  let outputs: Record<string, Readonly<Record<string, unknown>>> = start === undefined ? {} : { "fetch-events": start as unknown as Record<string, unknown> };
  for (let steps = 1; steps <= 200; steps += 1) {
    const ctx: StageContext = { jobId: "job-recent", address: WALLET, outputs, cache, env: {}, diagnostics: createDiagnostics(), now: () => NOW };
    const out = await stage.run(ctx);
    if (out.data === undefined) throw new Error("fetch stage returned no state");
    outputs = { "fetch-events": out.data };
    if (!out.repeat) return { state: out.data as unknown as FetchState, steps };
  }
  throw new Error("fetch stage never completed");
}

describe("fetch stage on a wallet over the 5,000-transaction cap", () => {
  it("keeps the newest 5,000: the window ends at the newest signature and starts where they reach back to", async () => {
    const fake = fakeHelius();
    const { state, steps } = await runFetch(fake);
    expect(steps).toBeGreaterThan(1); // resumed across steps, cursor and all
    expect(state.keep).toBe("recent");
    expect(state.truncated).toBe(true);
    expect(state.kept).toBe(HISTORY_TX_CAP);
    // Nothing newer was dropped: the window still ends on the request day, after the newest transaction.
    expect(state.windowEnd).toBe(Math.floor(NOW / 1000));
    expect(state.windowEnd).toBeGreaterThanOrEqual(NEWEST);
    // The 3 oldest January transactions are the ones left out.
    expect(state.windowStart).toBe(BLOCK_TIMES[3]);
    // Months kept in calendar order for the normalize stage.
    expect(state.months).toEqual(["2026-01", "2026-02", "2026-03", "2026-04"]);
    expect(fake.calls.every((c) => c.sortOrder === "desc")).toBe(true);
    // April is read first.
    expect(fake.calls[0]?.gte).toBe(utc(4, 1));
  });

  it("makes no more history calls than the oldest-first reading of the same wallet (7 against 8 here)", async () => {
    const recent = fakeHelius();
    const oldest = fakeHelius();
    await runFetch(recent);
    const old = await runFetch(oldest, LEGACY_START);
    expect(old.state.truncated).toBe(true);
    // The old reading stops in April, 497 transactions short of the newest.
    expect(old.state.windowEnd).toBe(BLOCK_TIMES[4999]);
    expect(oldest.calls.every((c) => c.sortOrder === "asc")).toBe(true);
    // Same request shape, other direction: the count follows how many months and pages the cap spans, nothing new.
    expect(recent.calls).toHaveLength(7);
    expect(oldest.calls).toHaveLength(8);
  });

  it("finishes a job that started before newest-first reading the old way: no `keep` means oldest first", async () => {
    const fake = fakeHelius();
    const { state } = await runFetch(fake, LEGACY_START);
    expect(state.keep).toBeUndefined();
    expect(state.windowEnd).toBe(BLOCK_TIMES[4999]);
    expect(state.months).toEqual(["2026-01", "2026-02", "2026-03", "2026-04"]);
  });
});
