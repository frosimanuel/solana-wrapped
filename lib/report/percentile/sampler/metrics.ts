import { GRAVEYARD_TOKEN_CAP, DEATH_VOLUME_USD } from "../../graveyard/constants";
import { deathDate } from "../../graveyard/death";
import { deadTokenPercent } from "../../graveyard/rank";
import type { TokenStatusKind } from "../../graveyard/types";
import { coingeckoTotals } from "../../totals/totals";
import { NON_TOKEN_MINTS } from "../constants";
import type { WalletTradeRow } from "../rows";
import type { CgSampleApi } from "./types";

export interface WalletMetrics {
  readonly trades: number;
  readonly distinctTokens: number;
  readonly volumeUsd: number;
}

/** Same CoinGecko trade view as the user side (D-010): one trade per tx_hash, volume = max over its rows. */
export function walletMetrics(rows: readonly WalletTradeRow[]): WalletMetrics {
  const t = coingeckoTotals(rows);
  return { trades: t.tradesCount, distinctTokens: t.distinctTokens, volumeUsd: t.volumeUsd };
}

/** USD traded per non-base mint: for each tx_hash the max row value, credited to every token mint on that hash. */
export function topTokensByUsd(rows: readonly WalletTradeRow[], cap: number = GRAVEYARD_TOKEN_CAP): readonly string[] {
  const perHash = new Map<string, { usd: number; mints: Set<string> }>();
  for (const r of rows) {
    const entry = perHash.get(r.txHash) ?? { usd: 0, mints: new Set<string>() };
    if (Number.isFinite(r.volumeUsd) && r.volumeUsd > entry.usd) entry.usd = r.volumeUsd;
    for (const mint of [r.fromToken, r.toToken]) {
      if (!NON_TOKEN_MINTS.has(mint)) entry.mints.add(mint);
    }
    perHash.set(r.txHash, entry);
  }
  const perMint = new Map<string, number>();
  for (const e of perHash.values()) {
    for (const mint of e.mints) perMint.set(mint, (perMint.get(mint) ?? 0) + e.usd);
  }
  return [...perMint.entries()]
    .sort((a, b) => (b[1] !== a[1] ? b[1] - a[1] : a[0] < b[0] ? -1 : 1))
    .slice(0, cap)
    .map(([mint]) => mint);
}

export class TokenKindCache {
  private readonly kinds = new Map<string, TokenStatusKind>();
  private calls = 0;
  private capHit = false;

  constructor(
    private readonly api: CgSampleApi,
    private readonly asOf: Date,
    private readonly callCap: number,
  ) {}

  get tokenCalls(): number {
    return this.calls;
  }
  get exceeded(): boolean {
    return this.capHit;
  }

  /** One ohlcv page per mint, shared across wallets. Returns null once the token-call cap is hit. */
  async kindOf(mint: string): Promise<TokenStatusKind | null> {
    const known = this.kinds.get(mint);
    if (known !== undefined) return known;
    if (this.calls >= this.callCap) {
      this.capHit = true;
      return null;
    }
    this.calls += 1;
    const candles = await this.api.tokenOhlcvDay(mint);
    const result = deathDate(candles, { thresholdUsd: DEATH_VOLUME_USD, asOf: this.asOf });
    // Zombie and alive are both "not dead" here; kind mapping matches the user side (spec 4.1, D-010).
    this.kinds.set(mint, result.kind);
    return result.kind;
  }
}

/** Dead-token percent over the wallet's top 25 tokens by USD, or null when nothing could be judged. */
export async function walletDeadTokenPct(rows: readonly WalletTradeRow[], cache: TokenKindCache): Promise<number | null> {
  const kinds: TokenStatusKind[] = [];
  for (const mint of topTokensByUsd(rows)) {
    const kind = await cache.kindOf(mint);
    if (kind === null) return null;
    kinds.push(kind);
  }
  return deadTokenPercent(kinds)?.percent ?? null;
}
