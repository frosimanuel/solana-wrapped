// The one event model (spec 2.1). Two layers:
// 1. Normalized wallet events (Stage 2 output): amounts as raw integer strings, provider-independent.
// 2. PnL events (Pn*): numeric legs the pricing engine reads. `toPnlEvents` in lib/report/stages maps 1 to 2.
// Normalized wallet events (Stage 2 output). Provider-independent: nothing here names a Helius field.
// Amounts are carried as raw integer strings plus a decimal string so no float ever touches a balance.

export const SOL_MINT = "So11111111111111111111111111111111111111112";
export const SOL_DECIMALS = 9;
export const LAMPORTS_PER_SOL = BigInt(1000000000);

/**
 * SOL moves smaller than this are dropped as dust or rent. The largest rent deposit seen in the probe
 * was 2,179,320 lamports (a Token-2022 account); 2,500,000 leaves headroom for extension accounts.
 * Third-party dust receipts seen in the probe (1 lamport, 890,880 lamports) are all below it.
 */
export const RENT_SIZED_SOL_FLOOR_LAMPORTS = BigInt(2500000);

export interface AssetAmount {
  readonly mint: string;
  /** Integer base units, as a decimal string (bigint-safe). */
  readonly raw: string;
  readonly decimals: number;
  /** Human decimal string with trailing zeros removed, for example "18.677665365". */
  readonly amount: string;
}

/**
 * How the amounts relate to the Parsed Events summary:
 * - `summary`: the summary names this wallet as the actor.
 * - `delta`: the summary names another actor than the wallet whose balance moved; deltas were used.
 * - `none`: no summary was available (not parsed, or parser returned null).
 */
export type Attribution = "summary" | "delta" | "none";

interface EventBase {
  readonly signature: string;
  /** Unix seconds. */
  readonly blockTime: number;
  readonly slot: number;
  readonly failed: boolean;
  /** Network fee in lamports, only when this wallet paid it (else 0). Separate from every amount. */
  readonly feeLamports: number;
  readonly source: "helius";
}

export interface SwapEvent extends EventBase {
  readonly kind: "swap";
  /** What the wallet gave (Parsed Events calls it input). Null only on a failed swap. */
  readonly tokenIn: AssetAmount | null;
  /** What the wallet received. Null only on a failed swap. */
  readonly tokenOut: AssetAmount | null;
  readonly protocol: string | null;
  /** Number of inner hops reported by Parsed Events (0 for a direct swap or when unparsed). */
  readonly hops: number;
  /**
   * Route started and ended in the same asset (arbitrage loop). Then tokenIn and tokenOut are both that
   * asset and carry the NET result: the losing side has amount "0".
   */
  readonly circular: boolean;
  readonly attribution: Attribution;
}

export interface TransferInEvent extends EventBase {
  readonly kind: "transfer_in";
  readonly asset: AssetAmount;
}

export interface TransferOutEvent extends EventBase {
  readonly kind: "transfer_out";
  readonly asset: AssetAmount;
}

export interface AirdropEvent extends EventBase {
  readonly kind: "airdrop";
  readonly asset: AssetAmount;
  /** Always true: an airdrop is inferred, not reported by any provider. */
  readonly heuristic: true;
}

export interface OtherEvent extends EventBase {
  readonly kind: "other";
  readonly reason: string;
}

export type WalletEvent = SwapEvent | TransferInEvent | TransferOutEvent | AirdropEvent | OtherEvent;

export interface DroppedCounts {
  /** Transactions whose only effect on the wallet was SOL below the rent-sized floor. */
  readonly dust: number;
  /** Transactions that did not change this wallet's balances at all and it did not pay the fee. */
  readonly untouched: number;
}

export interface NormalizeResult {
  readonly events: readonly WalletEvent[];
  readonly dropped: DroppedCounts;
  /** Successful transactions the wallet signed or paid for that invoked Jupiter Perpetuals (not positions). */
  readonly perpsTxCount: number;
}

export function formatUnits(raw: bigint, decimals: number): string {
  const negative = raw < BigInt(0);
  const digits = (negative ? -raw : raw).toString().padStart(decimals + 1, "0");
  const whole = digits.slice(0, digits.length - decimals);
  const fraction = digits.slice(digits.length - decimals).replace(/0+$/, "");
  const sign = negative ? "-" : "";
  return fraction === "" ? `${sign}${whole}` : `${sign}${whole}.${fraction}`;
}

export function makeAsset(mint: string, raw: bigint, decimals: number): AssetAmount {
  return { mint, raw: raw.toString(), decimals, amount: formatUnits(raw, decimals) };
}

// ---- PnL layer (consumed by lib/report/pricing) ----

export type Mint = string;

export interface Leg {
  readonly mint: Mint;
  /** Decimal-adjusted, > 0. */
  readonly amount: number;
  readonly decimals: number;
}

interface PnlEventBase {
  readonly signature: string;
  /** Unix seconds. */
  readonly blockTime: number;
  readonly feeLamports: number;
  /** Which provider produced the event (spec 2.1). Optional so hand-built test events stay valid. */
  readonly source?: "helius" | "coingecko-trades";
}

export interface PnlSwapEvent extends PnlEventBase {
  readonly kind: "swap";
  /** What the wallet received. */
  readonly legIn: Leg;
  /** What the wallet paid. */
  readonly legOut: Leg;
  /** Optional per-row SOL/USD (cross-check mode). When set it replaces the daily close for this swap only. */
  readonly solUsdOverride?: number;
}

export interface PnlTransferInEvent extends PnlEventBase {
  readonly kind: "transfer_in";
  readonly leg: Leg;
  readonly isAirdrop: boolean;
}

export interface PnlTransferOutEvent extends PnlEventBase {
  readonly kind: "transfer_out";
  readonly leg: Leg;
}

export type PnlEvent = PnlSwapEvent | PnlTransferInEvent | PnlTransferOutEvent;
