// D-030 (1): chooseMints ranks by traded USD (cash leg of each swap), then event count, then mint string.
import { describe, expect, it } from "vitest";
import { chooseMints } from "@/lib/report/stages/pipeline";
import type { SwapEvent } from "@/lib/events/types";

const WSOL = "So11111111111111111111111111111111111111112";
const USDC = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";
const T0 = 1_760_000_000;
const SOL_POINTS = [{ timestampMs: T0 * 1000, priceUsd: 100 }];

function swap(sig: string, cashMint: string, cashAmount: string, mint: string, side: "buy" | "sell"): SwapEvent {
  const cash = { mint: cashMint, raw: "0", decimals: 6, amount: cashAmount };
  const token = { mint, raw: "1", decimals: 6, amount: "1" };
  return {
    kind: "swap",
    signature: sig,
    blockTime: T0,
    slot: 1,
    failed: false,
    feeLamports: 0,
    source: "helius",
    tokenIn: side === "buy" ? cash : token,
    tokenOut: side === "buy" ? token : cash,
    protocol: "jupiter",
    hops: 0,
    circular: false,
    attribution: "summary",
  };
}

describe("chooseMints", () => {
  it("a high-value, low-count mint beats a low-value, high-count mint at the cap boundary", () => {
    const events = [
      swap("a1", WSOL, "0.01", "MintCheap", "buy"),
      swap("a2", WSOL, "0.01", "MintCheap", "buy"),
      swap("a3", WSOL, "0.01", "MintCheap", "buy"),
      swap("b1", USDC, "800", "MintBig", "sell"),
    ];
    expect(chooseMints(events, 1, SOL_POINTS).mints).toEqual(["MintBig"]);
    expect(chooseMints(events, 2, SOL_POINTS)).toEqual({ mints: ["MintBig", "MintCheap"], requested: 2 });
  });

  it("converts SOL with the nearest SOL/USD point and stables at 1", () => {
    const events = [swap("s1", WSOL, "5", "MintSol", "buy"), swap("u1", USDC, "400", "MintUsdc", "buy")];
    // 5 SOL x 100 = 500 USD beats 400 USDC.
    expect(chooseMints(events, 2, SOL_POINTS).mints).toEqual(["MintSol", "MintUsdc"]);
  });

  it("ties on value fall back to event count, then to the mint string", () => {
    const events = [
      swap("c1", USDC, "10", "MintB", "buy"),
      swap("c2", USDC, "10", "MintA", "buy"),
      swap("c3", USDC, "10", "MintC", "buy"),
      swap("c4", USDC, "0", "MintC", "buy"),
    ];
    expect(chooseMints(events, 3, SOL_POINTS).mints).toEqual(["MintC", "MintA", "MintB"]);
  });

  it("ignores failed events and keeps requested at the full token count", () => {
    const failed: SwapEvent = { ...swap("f1", USDC, "9999", "MintFailed", "buy"), failed: true };
    const out = chooseMints([failed, swap("k1", USDC, "1", "MintKept", "buy")], 1, SOL_POINTS);
    expect(out).toEqual({ mints: ["MintKept"], requested: 1 });
  });
});
