// Spec section 10. `attribution` is added at render time from ATTRIBUTION (constants.ts).
export interface Provenance {
  readonly source: "coingecko" | "coingecko+helius" | "helius";
  readonly endpoint: string;
  readonly method: string;
  readonly window: string;
  readonly notes?: readonly string[];
}
