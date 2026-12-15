/**
 * The HTML id of one amount row on the receipt page, from its field path: `extras.counterfactuals[41].missedUsd` becomes
 * `f-extras-counterfactuals-41-missedUsd`. Ids stay plain so a link fragment needs no escaping.
 */
export function amountAnchorId(path: string): string {
  return `f-${path.replace(/[^A-Za-z0-9]+/g, "-").replace(/-+$/, "")}`;
}

/** The section of the receipt page that lists its limits (components/receipt/CoverageBlock.tsx). */
export const LIMITS_ANCHOR_ID = "receipt-limits";
