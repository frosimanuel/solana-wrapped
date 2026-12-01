import type { AssetAmount, PnlEvent, WalletEvent } from "@/lib/events/types";

function toLeg(asset: AssetAmount): { mint: string; amount: number; decimals: number } {
  return { mint: asset.mint, amount: Number(asset.amount), decimals: asset.decimals };
}

function isPositive(asset: AssetAmount | null): asset is AssetAmount {
  return asset !== null && Number(asset.amount) > 0;
}

/**
 * Normalized wallet events to the numeric events the pricing engine reads.
 * Differences between the two models: swap sides are renamed (tokenOut received = legIn, tokenIn paid = legOut),
 * amounts go from decimal strings to numbers, airdrop folds into transfer_in with isAirdrop true.
 * Dropped: failed transactions (fees are summed separately), circular routes, `other`, zero or missing sides.
 */
export function toPnlEvents(events: readonly WalletEvent[]): PnlEvent[] {
  const out: PnlEvent[] = [];
  for (const e of events) {
    if (e.failed) continue;
    const common = { signature: e.signature, blockTime: e.blockTime, feeLamports: e.feeLamports, source: e.source };
    if (e.kind === "swap") {
      if (e.circular) continue;
      if (!isPositive(e.tokenIn) || !isPositive(e.tokenOut)) continue;
      out.push({ ...common, kind: "swap", legIn: toLeg(e.tokenOut), legOut: toLeg(e.tokenIn) });
    } else if (e.kind === "transfer_in" || e.kind === "airdrop") {
      if (!isPositive(e.asset)) continue;
      out.push({ ...common, kind: "transfer_in", leg: toLeg(e.asset), isAirdrop: e.kind === "airdrop" });
    } else if (e.kind === "transfer_out") {
      if (!isPositive(e.asset)) continue;
      out.push({ ...common, kind: "transfer_out", leg: toLeg(e.asset) });
    }
  }
  return out;
}
