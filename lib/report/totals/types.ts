export type ActivityKind = "swap" | "airdrop" | "transfer" | "failed";

/** Minimal event the wiring lane maps Helius events onto. One event per transaction. */
export interface ActivityEvent {
  readonly id: string;
  /** Unix seconds. */
  readonly timestamp: number;
  readonly kind: ActivityKind;
  /** Mint the wallet gave (swap) or null. */
  readonly tokenIn: string | null;
  /** Mint the wallet received (swap, airdrop) or null. */
  readonly tokenOut: string | null;
  /** One USD value for the whole swap (never both legs); null when unpriceable. */
  readonly usdValue: number | null;
  /** Network plus priority fee in SOL, for every transaction the wallet paid fees on, failed included. */
  readonly feeSol: number;
  /** Jito tips in SOL, kept apart from fees. */
  readonly tipSol: number;
}

export interface DayRun {
  readonly days: number;
  readonly from: string | null;
  readonly to: string | null;
}

export interface Streaks {
  readonly longestStreak: DayRun;
  readonly longestBreak: DayRun;
  /** Share of swaps inside NIGHT_WINDOW_UTC, 0..1. */
  readonly nightShare: number;
  readonly nightWindow: { readonly startHour: number; readonly endHour: number };
}

export interface Totals {
  readonly tradesCount: number | null;
  readonly distinctTokens: number | null;
  readonly volume: { readonly usd: number; readonly notCounted: number } | null;
  readonly busiestDay: { readonly date: string; readonly count: number } | null;
  readonly busiestHour: { readonly hour: number; readonly count: number } | null;
  readonly activeDays: number | null;
  readonly streaks: Streaks | null;
  readonly firstTrade: ActivityEvent | null;
  readonly lastTrade: ActivityEvent | null;
  readonly feesSol: number;
  readonly tipsSol: number;
  readonly airdropsCount: number;
  readonly provenance: Readonly<Record<string, string>>;
}

export interface CoingeckoTotals {
  readonly tradesCount: number;
  readonly distinctTokens: number;
  readonly volumeUsd: number;
}
