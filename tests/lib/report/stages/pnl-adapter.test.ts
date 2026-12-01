import { describe, expect, it } from "vitest";
import * as events from "@/lib/events/types";
import * as stageEvents from "@/lib/report/stages/events";
import { toPnlEvents } from "@/lib/report/stages/pnl-adapter";
import { makeAsset, SOL_MINT, type WalletEvent } from "@/lib/events/types";

const base = { blockTime: 1_700_000_000, slot: 5, failed: false, feeLamports: 5000, source: "helius" as const };
const MINT = "MintAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA";

describe("event model re-exports", () => {
  it("stages/events re-exports the same runtime values as lib/events/types", () => {
    expect(stageEvents.SOL_MINT).toBe(events.SOL_MINT);
    expect(stageEvents.makeAsset).toBe(events.makeAsset);
    expect(stageEvents.formatUnits).toBe(events.formatUnits);
    expect(stageEvents.RENT_SIZED_SOL_FLOOR_LAMPORTS).toBe(events.RENT_SIZED_SOL_FLOOR_LAMPORTS);
  });
});

describe("toPnlEvents", () => {
  const buy: WalletEvent = {
    ...base,
    signature: "buy",
    kind: "swap",
    tokenIn: makeAsset(SOL_MINT, BigInt(2_000_000_000), 9),
    tokenOut: makeAsset(MINT, BigInt(5_000_000), 6),
    protocol: "pump_fun",
    hops: 0,
    circular: false,
    attribution: "summary",
  };

  it("maps a swap: legIn is what was received, legOut what was paid", () => {
    const [e] = toPnlEvents([buy]);
    expect(e).toMatchObject({
      kind: "swap",
      signature: "buy",
      source: "helius",
      legIn: { mint: MINT, amount: 5, decimals: 6 },
      legOut: { mint: SOL_MINT, amount: 2, decimals: 9 },
    });
  });

  it("maps transfer_in, airdrop (isAirdrop true) and transfer_out", () => {
    const asset = makeAsset(MINT, BigInt(1_000_000), 6);
    const out = toPnlEvents([
      { ...base, signature: "a", kind: "transfer_in", asset },
      { ...base, signature: "b", kind: "airdrop", asset, heuristic: true },
      { ...base, signature: "c", kind: "transfer_out", asset },
    ]);
    expect(out.map((e) => e.kind)).toEqual(["transfer_in", "transfer_in", "transfer_out"]);
    expect(out[0]).toMatchObject({ isAirdrop: false });
    expect(out[1]).toMatchObject({ isAirdrop: true });
  });

  it("skips failed, circular, other and zero-amount events", () => {
    const out = toPnlEvents([
      { ...buy, signature: "failed", failed: true },
      { ...buy, signature: "circ", circular: true },
      { ...base, signature: "o", kind: "other", reason: "removed_by_other" },
      { ...buy, signature: "nullside", tokenOut: null },
      { ...base, signature: "zero", kind: "transfer_in", asset: makeAsset(MINT, BigInt(0), 6) },
    ]);
    expect(out).toEqual([]);
  });
});
