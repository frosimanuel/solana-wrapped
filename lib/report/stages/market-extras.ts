import { CapReachedError } from "@/lib/clients/errors";
import type { CoinGeckoClient, TokenInfo } from "@/lib/clients/coingecko";

// Wave C extra CoinGecko beats (docs/plans/wave-c.md 3.3, docs/research/cost-model.md section 6).
// C1 top traders and C2 balances are earned, not default: a plain wallet costs 0 extra calls.
// Thresholds repeat lib/slides/deck-shape.ts (THIN_MAX_TRADES, HOLDER_MIN_UNREALIZED_SHARE) on purpose:
// this server stage must not import slide code. A test of the deck lanes keeps them in step.

export const THIN_MAX_TRADES = 10;
export const HOLDER_MIN_UNREALIZED_SHARE = 0.5;
export const TOP_TRADERS_LIMIT = 50;
export const MAX_TOKEN_FACTS = 12;
const MAX_HOLDINGS_KEPT = 10;

export interface MarketExtrasFacts {
  readonly address: string;
  readonly tradeCount: number;
  /** pnl.unrealizedUsd / pnl.totalUsd, null when the total is zero. */
  readonly unrealizedShare: number | null;
  /** The realized win (summary.win): its token and realized USD. */
  readonly win: { readonly mint: string; readonly usd: number } | null;
}

export interface MarketExtrasPlan {
  readonly topTraders: boolean;
  readonly balances: boolean;
}

export interface MarketExtras {
  readonly peerBest?: { readonly mint: string; readonly bestPeerPnlUsd: number; readonly yourPnlUsd: number };
  readonly holdings?: {
    readonly totalValueUsd: number;
    readonly count: number;
    readonly top: readonly { readonly mint: string; readonly valueUsd: number }[];
    readonly truncated: boolean;
  };
}

export interface TokenInfoFact {
  readonly mint: string;
  readonly categories: readonly string[];
  readonly holders: number | undefined;
  readonly graduatedAt: string | undefined;
}

export function planMarketExtras(facts: MarketExtrasFacts): MarketExtrasPlan {
  const hasWin = facts.win !== null && facts.win.usd > 0;
  const isThin = facts.tradeCount < THIN_MAX_TRADES;
  const isMostlyUnrealized = facts.unrealizedShare !== null && facts.unrealizedShare >= HOLDER_MIN_UNREALIZED_SHARE;
  const isHolderCandidate = isMostlyUnrealized && !hasWin;
  return { topTraders: hasWin, balances: isThin || isHolderCandidate };
}

async function peerBestFor(cg: CoinGeckoClient, facts: MarketExtrasFacts): Promise<MarketExtras["peerBest"]> {
  const win = facts.win;
  if (win === null) return undefined;
  const result = await cg.getTopTraders(win.mint, { limit: TOP_TRADERS_LIMIT });
  let best: number | null = null;
  for (const t of result.traders) {
    const isSelf = t.address === facts.address;
    if (isSelf || t.realizedPnlUsd === null) continue;
    if (best === null || t.realizedPnlUsd > best) best = t.realizedPnlUsd;
  }
  if (best === null) return undefined;
  return { mint: win.mint, bestPeerPnlUsd: best, yourPnlUsd: win.usd };
}

async function holdingsFor(cg: CoinGeckoClient, facts: MarketExtrasFacts): Promise<MarketExtras["holdings"]> {
  const snapshot = await cg.getWalletBalances(facts.address);
  if (snapshot === null || snapshot.count <= 0 || snapshot.holdings.length === 0) return undefined;
  const top = [...snapshot.holdings].sort((a, b) => b.valueUsd - a.valueUsd).slice(0, MAX_HOLDINGS_KEPT);
  return { totalValueUsd: snapshot.totalValueUsd, count: snapshot.count, top, truncated: snapshot.truncated };
}

/** Runs the calls the plan earns. A failed call leaves its field absent: an extra never fails a report. */
export async function fetchMarketExtras(cg: CoinGeckoClient, facts: MarketExtrasFacts): Promise<MarketExtras> {
  const plan = planMarketExtras(facts);
  let peerBest: MarketExtras["peerBest"];
  let holdings: MarketExtras["holdings"];
  if (plan.topTraders) {
    try {
      peerBest = await peerBestFor(cg, facts);
    } catch (error) {
      if (error instanceof CapReachedError) throw error;
      peerBest = undefined;
    }
  }
  if (plan.balances) {
    try {
      holdings = await holdingsFor(cg, facts);
    } catch (error) {
      if (error instanceof CapReachedError) throw error;
      holdings = undefined;
    }
  }
  const out: { peerBest?: MarketExtras["peerBest"]; holdings?: MarketExtras["holdings"] } = {};
  if (peerBest !== undefined) out.peerBest = peerBest;
  if (holdings !== undefined) out.holdings = holdings;
  return out;
}

/** `info` facts from lookups already paid for (the symbol lookups): categories are today's labels. */
export function tokenInfoFacts(infos: readonly TokenInfo[]): readonly TokenInfoFact[] {
  const facts: TokenInfoFact[] = [];
  for (const info of infos) {
    if (facts.length >= MAX_TOKEN_FACTS) break;
    const graduatedAt = info.launchpad?.completedAt ?? undefined;
    const holders = info.holders ?? undefined;
    const hasFact = info.categories.length > 0 || holders !== undefined || graduatedAt !== undefined;
    if (!hasFact) continue;
    facts.push({ mint: info.mint, categories: info.categories, holders, graduatedAt });
  }
  return facts;
}
