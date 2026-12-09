import { YEAR_END_ISO } from "./constants";
import { computeCounterfactuals, type Counterfactuals } from "./counterfactual";
import { computeLedger } from "./ledger";
import type { Ledger, PnlEvent, PricingInputs } from "./types";

export { priceSwap } from "./swap-price";
export { computeLedger } from "./ledger";
export { computeCounterfactuals } from "./counterfactual";
export type { Counterfactuals, SellCounterfactual, BuyCounterfactual } from "./counterfactual";
export type * from "./types";
export type { Provenance } from "./provenance-types";

/** Spec 3.4: asOf = min(requestTime, 2026-12-31T23:59:59Z). */
export function effectiveAsOf(requestTime: Date): Date {
  const yearEnd = new Date(YEAR_END_ISO);
  return requestTime.getTime() > yearEnd.getTime() ? yearEnd : requestTime;
}

export interface PricedAndMeasured {
  readonly asOf: Date;
  readonly ledger: Ledger;
  readonly counterfactuals: Counterfactuals;
}

/**
 * Pure entry point. The caller loads series and current prices through the CoinGecko client.
 * `valueAt` (a report cut at the transaction cap): what the wallet still holds is valued at that day's close, not today's
 * price, because every sale after the cut is unseen. Counterfactuals keep `asOf`: a token's price after a sale is a fact
 * about the market, not about the window read.
 */
export function priceAndMeasure(events: readonly PnlEvent[], inputs: PricingInputs, requestTime: Date, valueAt?: Date): PricedAndMeasured {
  const asOf = effectiveAsOf(requestTime);
  const withRequest: PricingInputs = { ...inputs, requestTime };
  const isValuedEarlier = valueAt !== undefined && valueAt.getTime() < asOf.getTime();
  const ledger = computeLedger(events, withRequest, isValuedEarlier ? valueAt : asOf);
  const counterfactuals = computeCounterfactuals(ledger, withRequest, asOf);
  return { asOf, ledger, counterfactuals };
}
