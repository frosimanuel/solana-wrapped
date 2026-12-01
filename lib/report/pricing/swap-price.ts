import { STABLE_MINTS, WSOL_MINT } from "./constants";
import { dayOfUnix } from "./dates";
import { closeUsd, solUsd } from "./lookup";
import type { Leg, PricingInputs, SwapEvent, SwapPrice } from "./types";

const DISAGREEMENT_TOLERANCE = 0.25;

export function isStable(mint: string): boolean {
  return STABLE_MINTS.has(mint);
}

/** SOL and USDC/USDT are cash legs: unit of account, no PnL line (R4, R5). */
export function isCashMint(mint: string): boolean {
  return mint === WSOL_MINT || isStable(mint);
}

function unpriced(detail: string): SwapPrice {
  return { valueUsd: null, source: "unpriced", priceDisagreement: false, detail };
}

function legValue(leg: Leg, swap: SwapEvent, inputs: PricingInputs, day: string): number | null {
  const lookup = closeUsd(inputs.series.get(leg.mint), day, inputs.sol);
  if (lookup.kind === "unpriced") return null;
  return lookup.usd * leg.amount;
}

/**
 * Spec 2.2: USD value of a swap. Priority stable > sol > token-token; never defaults to 0.
 * `valueUsd` is the value of the whole trade (both legs are the same trade).
 */
export function priceSwap(swap: SwapEvent, inputs: PricingInputs): SwapPrice {
  const day = dayOfUnix(swap.blockTime);
  const stableLeg = [swap.legOut, swap.legIn].find((leg) => isStable(leg.mint));
  if (stableLeg !== undefined) {
    return { valueUsd: stableLeg.amount * 1, source: "stable", priceDisagreement: false, detail: "stablecoin pinned at 1.00 USD" };
  }

  const solLeg = [swap.legOut, swap.legIn].find((leg) => leg.mint === WSOL_MINT);
  if (solLeg !== undefined) {
    if (swap.solUsdOverride !== undefined && swap.solUsdOverride > 0) {
      return {
        valueUsd: solLeg.amount * swap.solUsdOverride,
        source: "sol",
        priceDisagreement: false,
        detail: "SOL at the per-row USD price",
      };
    }
    const sol = solUsd(inputs.sol, day);
    if (sol.kind !== "unpriced") {
      return { valueUsd: solLeg.amount * sol.usd, source: "sol", priceDisagreement: false, detail: `SOL daily close ${sol.day}` };
    }
    // SOL unpriced: fall through to the other leg's own candle.
  }

  const outValue = isCashMint(swap.legOut.mint) ? null : legValue(swap.legOut, swap, inputs, day);
  const inValue = isCashMint(swap.legIn.mint) ? null : legValue(swap.legIn, swap, inputs, day);
  if (outValue === null && inValue === null) return unpriced("no leg could be priced");
  if (outValue !== null && inValue !== null) {
    const ratio = outValue / inValue;
    const disagrees = Math.abs(ratio - 1) > DISAGREEMENT_TOLERANCE;
    // Both sides are tracked tokens; the side being sold decides, as the spec prefers for sells.
    return { valueUsd: outValue, source: "token-token", priceDisagreement: disagrees, detail: "daily close of both tokens" };
  }
  const only = outValue ?? inValue;
  return { valueUsd: only, source: "token-token", priceDisagreement: false, detail: "daily close of one token" };
}
