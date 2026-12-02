import { describe, expect, it } from "vitest";
import {
  cgWindows,
  compareCoverage,
  dedupeCgRows,
  parseCgPage,
  splitHeliusEvents,
  type CgTradeRow,
  type HeliusSwapRecord,
} from "../../scripts/compare-coverage";
import { SOL_MINT, type WalletEvent } from "../../lib/events/types";

const TOKEN = "TokenMint1111111111111111111111111111111111";
const OTHER = "OtherMint1111111111111111111111111111111111";

function cg(over: Partial<CgTradeRow> & { id: string; txHash: string }): CgTradeRow {
  return {
    timestamp: 1_790_000_000,
    kind: "buy",
    poolDex: "pump-fun",
    fromToken: SOL_MINT,
    toToken: TOKEN,
    fromAmount: 1,
    toAmount: 1000,
    ...over,
  };
}

function buy(signature: string, sol: number, over: Partial<HeliusSwapRecord> = {}): HeliusSwapRecord {
  return {
    signature,
    protocol: "pump_fun",
    version: "0",
    failed: false,
    hops: 0,
    tokenIn: { mint: SOL_MINT, amount: sol },
    tokenOut: { mint: TOKEN, amount: 1000 },
    ...over,
  };
}

describe("compareCoverage", () => {
  it("joins on tx hash and splits both / only Helius / only CoinGecko", () => {
    const report = compareCoverage({
      heliusSwaps: [buy("a", 1), buy("b", 2, { version: "1" }), buy("c", 3)],
      heliusOther: { z: "transfer_in" },
      cgRows: [cg({ id: "1", txHash: "a" }), cg({ id: "2", txHash: "c", fromAmount: 3 }), cg({ id: "3", txHash: "x" }), cg({ id: "4", txHash: "z" })],
    });
    expect(report.counts.both).toBe(2);
    expect(report.counts.onlyHelius).toBe(1);
    expect(report.onlyHelius[0]).toEqual({ signature: "b", protocol: "pump_fun", version: "1" });
    expect(report.counts.onlyCg).toBe(2);
    expect(report.onlyCgByReason).toEqual({ absent_from_helius_swap_list: 1, "helius_non_swap:transfer_in": 1 });
    expect(report.byVersion["1"]).toEqual({ heliusSwaps: 1, inBoth: 0 });
    expect(report.byVersion["0"]).toEqual({ heliusSwaps: 2, inBoth: 2 });
  });

  it("counts failed Helius swaps apart and explains them when CoinGecko has the hash", () => {
    const report = compareCoverage({
      heliusSwaps: [buy("f", 1, { failed: true, tokenIn: null, tokenOut: null })],
      heliusOther: {},
      cgRows: [cg({ id: "1", txHash: "f" })],
    });
    expect(report.counts.heliusSwaps).toBe(0);
    expect(report.counts.heliusFailedSwaps).toBe(1);
    expect(report.onlyCgByReason).toEqual({ helius_failed_swap: 1 });
  });

  it("detects multi-hop swaps split into several rows and nets the SOL over hops", () => {
    const report = compareCoverage({
      heliusSwaps: [buy("m", 1)],
      heliusOther: {},
      cgRows: [
        cg({ id: "1", txHash: "m", fromToken: SOL_MINT, toToken: OTHER, fromAmount: 1, toAmount: 5 }),
        cg({ id: "2", txHash: "m", fromToken: OTHER, toToken: TOKEN, fromAmount: 5, toAmount: 1000 }),
      ],
    });
    expect(report.counts.cgMultiRowTransactions).toBe(1);
    expect(report.counts.cgMultiRowInBoth).toBe(1);
    expect(report.counts.cgRowsInMultiRowTransactions).toBe(2);
    expect(report.counts.amountDiffering).toBe(0);
  });

  it("counts SOL legs shown as wSOL by row and by transaction", () => {
    const report = compareCoverage({
      heliusSwaps: [],
      heliusOther: {},
      cgRows: [cg({ id: "1", txHash: "a" }), cg({ id: "2", txHash: "a", fromToken: OTHER, toToken: TOKEN }), cg({ id: "3", txHash: "b", fromToken: OTHER, toToken: TOKEN })],
    });
    expect(report.counts.cgRowsWithSolLeg).toBe(1);
    expect(report.counts.cgTransactionsWithSolLeg).toBe(1);
  });

  it("flags a buy where CoinGecko reports less SOL than the wallet paid (pool side, no fees)", () => {
    const report = compareCoverage({
      heliusSwaps: [buy("p", 80.7), buy("q", 1)],
      heliusOther: {},
      cgRows: [cg({ id: "1", txHash: "p", fromAmount: 79.939 }), cg({ id: "2", txHash: "q", fromAmount: 1.0005 })],
    });
    expect(report.counts.amountCompared).toBe(2);
    expect(report.counts.amountDiffering).toBe(1);
    expect(report.counts.cgLowerThanHelius).toBe(1);
    expect(report.amountDiffs[0]?.diffSol).toBeCloseTo(-0.761, 3);
    expect(report.counts.maxAbsDiffSol).toBeCloseTo(0.761, 3);
  });

  it("compares a sell on the received SOL", () => {
    const sell: HeliusSwapRecord = { ...buy("s", 0), tokenIn: { mint: TOKEN, amount: 1000 }, tokenOut: { mint: SOL_MINT, amount: 2 } };
    const report = compareCoverage({
      heliusSwaps: [sell],
      heliusOther: {},
      cgRows: [cg({ id: "1", txHash: "s", kind: "sell", fromToken: TOKEN, toToken: SOL_MINT, fromAmount: 1000, toAmount: 2.1 })],
    });
    expect(report.amountDiffs[0]).toMatchObject({ side: "sell", heliusSol: 2, cgSol: 2.1 });
    expect(report.counts.cgHigherThanHelius).toBe(1);
  });

  it("breaks coverage down by protocol label", () => {
    const report = compareCoverage({
      heliusSwaps: [buy("a", 1), buy("b", 1, { protocol: null })],
      heliusOther: {},
      cgRows: [cg({ id: "1", txHash: "a" })],
    });
    expect(report.byProtocol.pump_fun).toEqual({ heliusSwaps: 1, inBoth: 1 });
    expect(report.byProtocol.unlabeled).toEqual({ heliusSwaps: 1, inBoth: 0 });
  });
});

describe("helpers", () => {
  it("dedupes CoinGecko rows by id", () => {
    expect(dedupeCgRows([cg({ id: "1", txHash: "a" }), cg({ id: "1", txHash: "a" })])).toHaveLength(1);
  });

  it("builds 29-day windows that tile the range without overlap", () => {
    const windows = cgWindows(0, 70 * 86_400);
    expect(windows[0]).toEqual({ from: 0, to: 29 * 86_400 - 1 });
    expect(windows[1]?.from).toBe(29 * 86_400);
    expect(windows.at(-1)?.to).toBe(70 * 86_400);
  });

  it("parses a CoinGecko page with a cursor", () => {
    const page = parseCgPage({
      data: [
        {
          id: "r1",
          attributes: {
            tx_hash: "h",
            block_timestamp: "2026-01-29T23:58:38Z",
            kind: "sell",
            pool_dex: "pumpswap",
            from_token_address: TOKEN,
            to_token_address: SOL_MINT,
            from_token_amount: "10.5",
            to_token_amount: "0.25",
          },
        },
      ],
      meta: { next_cursor: "abc" },
    });
    expect(page.nextCursor).toBe("abc");
    expect(page.rows[0]).toMatchObject({ txHash: "h", poolDex: "pumpswap", fromAmount: 10.5, toAmount: 0.25 });
  });

  it("splits Helius events into swaps (with version) and other kinds", () => {
    const events = [
      { signature: "a", blockTime: 1, slot: 1, failed: false, feeLamports: 0, source: "helius", kind: "swap", tokenIn: null, tokenOut: null, protocol: "jupiter", hops: 2, circular: false, attribution: "summary" },
      { signature: "b", blockTime: 1, slot: 1, failed: false, feeLamports: 0, source: "helius", kind: "other", reason: "x" },
    ] as unknown as readonly WalletEvent[];
    const split = splitHeliusEvents(events, new Map([["a", "1"]]));
    expect(split.swaps[0]).toMatchObject({ signature: "a", version: "1", protocol: "jupiter", hops: 2 });
    expect(split.other).toEqual({ b: "other" });
  });
});
