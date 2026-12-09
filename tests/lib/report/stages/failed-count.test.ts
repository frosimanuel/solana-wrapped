import { describe, expect, it } from "vitest";
import { priceAndMeasure } from "@/lib/report/pricing";
import type { WalletEvent } from "@/lib/report/stages/events";
import { summarize } from "@/lib/report/stages/summarize";

// R4b: the receipt's "Failed" disagreed with the chain. The copy defines it as failed transactions that still cost the
// wallet a network fee; a failed swap someone else sent (and paid for) that only listed the wallet is not one of them.
function failedSwap(sig: string, feeLamports: number): WalletEvent {
  return {
    kind: "swap",
    signature: sig,
    blockTime: 1767700000,
    slot: 1,
    failed: true,
    feeLamports,
    source: "helius",
    tokenIn: null,
    tokenOut: null,
    protocol: "jupiter",
    hops: 0,
    circular: false,
    attribution: "none",
  } as WalletEvent;
}

function failedOther(sig: string, feeLamports: number): WalletEvent {
  return { kind: "other", reason: "failed_transaction", signature: sig, blockTime: 1767700100, slot: 2, failed: true, feeLamports, source: "helius" } as WalletEvent;
}

describe("the Failed count", () => {
  it("counts only failed transactions the wallet paid a fee for", () => {
    const events = [failedSwap("paid", 5000), failedSwap("someone-else", 0), failedOther("paid-other", 5000)];
    const p = priceAndMeasure([], { sol: null, series: new Map(), currentPrices: new Map() }, new Date("2026-12-01T00:00:00Z"));
    const s = summarize({ events, ledger: p.ledger, counterfactuals: p.counterfactuals, sol: null, series: new Map(), graveyard: [], asOf: p.asOf });
    expect(s.fees.failedCount).toBe(2);
  });
});
