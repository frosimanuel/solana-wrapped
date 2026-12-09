import { GRAVEYARD_TOKEN_CAP } from "./constants";
import type { DeadTokenPercent, RankableToken, TokenStatusKind } from "./types";

export interface RankedCandidates<T extends RankableToken> {
  readonly inCap: readonly T[];
  readonly overCap: readonly T[];
}

/** Rank by traded USD (spec 1.1), ties by mint ascending; the first `cap` get a status, the rest are unpriced. */
export function rankCandidates<T extends RankableToken>(
  tokens: readonly T[],
  cap: number = GRAVEYARD_TOKEN_CAP,
): RankedCandidates<T> {
  const sorted = tokens.slice().sort((a, b) => {
    if (b.usdTraded !== a.usdTraded) return b.usdTraded - a.usdTraded;
    if (a.mint < b.mint) return -1;
    if (a.mint > b.mint) return 1;
    return 0;
  });
  return { inCap: sorted.slice(0, cap), overCap: sorted.slice(cap) };
}

/**
 * The graveyard judges only tokens the wallet swapped (review 5: a Kamino lender's 10 airdropped look-alikes read
 * "10 of 2 stopped trading" against its 2 traded tokens, and "the day you first traded it" for tokens it never traded).
 */
export function onlySwapped<T extends { readonly mint: string }>(tokens: readonly T[], swapped: ReadonlySet<string>): T[] {
  return tokens.filter((t) => swapped.has(t.mint));
}

/** judged = alive, dead, zombie, dust. unknown and unpriced are excluded; zombies are not dead. null when judged is 0. */
export function deadTokenPercent(statuses: readonly TokenStatusKind[]): DeadTokenPercent | null {
  const judgedKinds: readonly TokenStatusKind[] = ["alive", "dead", "zombie", "dust"];
  const judged = statuses.filter((s) => judgedKinds.includes(s)).length;
  if (judged === 0) return null;
  const count = statuses.filter((s) => s === "dead").length;
  return { count, judged, percent: Math.round((100 * count) / judged) };
}
