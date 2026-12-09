import type { HeliusFullTransaction, ParsedEventEntry } from "@/lib/clients/helius";
import {
  RENT_SIZED_SOL_FLOOR_LAMPORTS,
  SOL_DECIMALS,
  SOL_MINT,
  makeAsset,
  type Attribution,
  type AssetAmount,
  type NormalizeResult,
  type WalletEvent,
} from "./events";

const TOKEN_2022_PROGRAM = "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb";

/** Jupiter Perpetuals. Its transactions are counted apart; they are not swaps and never free tokens. */
export const JUPITER_PERPS_PROGRAM = "PERPHjGBqRHArX4DySjwM6UJHiR3sWAatqfdBS2qQJu";

/** Program id to protocol label, in priority order (an aggregator route wins over the venues inside it). */
const SWAP_PROGRAMS: readonly (readonly [string, string])[] = [
  ["JUP6LkbZbjS1jKKwapdHNy74zcZ3tLUZoi5QNyVTaV4", "jupiter"],
  ["pAMMBay6oceH9fJKBRHGP5D4bD4sWpmSwMn52FMfXEA", "pump_fun_amm"],
  ["6EF8rrecthR5Dkzon8Nwu78hRvfCKubJ14M5uBEwF6P", "pump_fun"],
  ["CAMMCzo5YL8w4VFF8KVHrK22GGUsp5VTaW7grrKgrWqK", "raydium_clmm"],
  ["whirLbMiicVdio4qvUfM5KAg6Ct8VwpYzGff3uctyCc", "orca_whirlpool"],
  ["675kPX9MHTjS2zt1qfr1NYHuzeLXfQM9H24wFSUt1Mp8", "raydium_amm"],
  ["LBUZKhRxPF3XUpBCjp4YzTKgLccjZhTSDM9YuVaPwxo", "meteora_dlmm"],
  ["CPMMoo8L3F4NbTegBCKVNunggL7H1ZpdTHKxQB5qKP1C", "raydium_cp"],
  ["cpamdpZCGKUy5JxQXB4dcpGPiikHawvSWAd6mEn1sGG", "meteora_damm_v2"],
  // Liquid staking (R4b): SOL to mSOL, JitoSOL and other LSTs and back is a priced token exchange, not native staking.
  ["MarBmsSgKXdrN1egZf5sqe1TMai9K1rChYNDJgjq7aD", "marinade"],
  ["SPoo1Ku8WFXoNDMHPsrGSTSG1Y47rzgn41SLUNakuHy", "spl_stake_pool"],
];

export interface NormalizeInput {
  readonly tx: HeliusFullTransaction;
  /** Parsed Events entry for the same signature, when one was fetched. Labels only, never amounts. */
  readonly parsed: ParsedEventEntry | null;
}

interface Delta {
  readonly mint: string;
  readonly raw: bigint;
  readonly decimals: number;
  readonly programId: string | undefined;
}

interface Analysis {
  readonly input: NormalizeInput;
  readonly signature: string;
  readonly isFeePayer: boolean;
  readonly isSigner: boolean;
  readonly failed: boolean;
  readonly sol: bigint;
  readonly tokens: readonly Delta[];
  readonly programs: readonly string[];
  readonly isSwapLike: boolean;
  readonly invokesPerps: boolean;
}

function pubkeyOf(key: string | { readonly pubkey: string }): string {
  return typeof key === "string" ? key : key.pubkey;
}

function signerOf(key: string | { readonly signer?: boolean | undefined }): boolean {
  return typeof key === "string" ? false : key.signer === true;
}

function collectPrograms(tx: HeliusFullTransaction): readonly string[] {
  const seen = new Set<string>();
  for (const ix of tx.transaction.message.instructions ?? []) {
    if (ix.programId !== undefined) seen.add(ix.programId);
  }
  for (const inner of tx.meta.innerInstructions ?? []) {
    for (const ix of inner.instructions) {
      if (ix.programId !== undefined) seen.add(ix.programId);
    }
  }
  return [...seen];
}

function tokenDeltas(tx: HeliusFullTransaction, wallet: string): readonly Delta[] {
  const byMint = new Map<string, { raw: bigint; decimals: number; programId: string | undefined }>();
  function add(list: HeliusFullTransaction["meta"]["preTokenBalances"], sign: 1 | -1): void {
    for (const balance of list ?? []) {
      if (balance.owner !== wallet) continue;
      const entry = byMint.get(balance.mint) ?? { raw: BigInt(0), decimals: balance.uiTokenAmount.decimals, programId: balance.programId };
      entry.raw += BigInt(sign) * BigInt(balance.uiTokenAmount.amount);
      byMint.set(balance.mint, entry);
    }
  }
  add(tx.meta.preTokenBalances, -1);
  add(tx.meta.postTokenBalances, 1);
  return [...byMint.entries()].map(([mint, e]) => ({ mint, raw: e.raw, decimals: e.decimals, programId: e.programId }));
}

function analyze(input: NormalizeInput, wallet: string): Analysis {
  const { tx } = input;
  const keys = tx.transaction.message.accountKeys;
  const index = keys.findIndex((key) => pubkeyOf(key) === wallet);
  const isFeePayer = keys.length > 0 && pubkeyOf(keys[0] as string | { pubkey: string }) === wallet;
  const isSigner = index >= 0 && signerOf(keys[index] as string | { signer?: boolean });
  const feeBack = isFeePayer ? BigInt(tx.meta.fee) : BigInt(0);
  const nativeDelta = index >= 0 ? BigInt(tx.meta.postBalances[index] ?? 0) - BigInt(tx.meta.preBalances[index] ?? 0) : BigInt(0);
  const all = tokenDeltas(tx, wallet);
  const wsol = all.find((d) => d.mint === SOL_MINT);
  const programs = collectPrograms(tx);
  const summaryType = input.parsed?.parsed?.summary?.type;
  const hasKnownProgram = SWAP_PROGRAMS.some(([id]) => programs.includes(id));
  return {
    input,
    signature: tx.transaction.signatures[0] as string,
    isFeePayer,
    isSigner,
    failed: tx.meta.err !== null && tx.meta.err !== undefined,
    // wSOL and native SOL are one asset; the fee is added back so amounts exclude it.
    sol: nativeDelta + feeBack + (wsol?.raw ?? BigInt(0)),
    tokens: all.filter((d) => d.mint !== SOL_MINT && d.raw !== BigInt(0)),
    programs,
    isSwapLike: summaryType === "swap" || hasKnownProgram,
    invokesPerps: programs.includes(JUPITER_PERPS_PROGRAM),
  };
}

function protocolLabel(a: Analysis): string | null {
  const fromSummary = a.input.parsed?.parsed?.summary?.parsedData?.protocol;
  if (fromSummary !== undefined) return fromSummary;
  const match = SWAP_PROGRAMS.find(([id]) => a.programs.includes(id));
  return match === undefined ? null : match[1];
}

function attributionOf(a: Analysis, wallet: string): Attribution {
  const description = a.input.parsed?.parsed?.summary?.description;
  if (description === undefined) return "none";
  const actor = description.split(" ")[0] ?? "";
  const looksLikeAddress = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(actor);
  if (looksLikeAddress && actor !== wallet) return "delta";
  return "summary";
}

function base(a: Analysis, wallet: string): {
  signature: string;
  blockTime: number;
  slot: number;
  failed: boolean;
  feeLamports: number;
  source: "helius";
} {
  void wallet;
  return {
    signature: a.signature,
    blockTime: a.input.tx.blockTime,
    slot: a.input.tx.slot,
    failed: a.failed,
    feeLamports: a.isFeePayer ? a.input.tx.meta.fee : 0,
    source: "helius",
  };
}

function absBig(value: bigint): bigint {
  return value < BigInt(0) ? -value : value;
}

function solDelta(a: Analysis): Delta {
  return { mint: SOL_MINT, raw: a.sol, decimals: SOL_DECIMALS, programId: undefined };
}

function asset(d: Delta, raw: bigint): AssetAmount {
  return makeAsset(d.mint, raw, d.decimals);
}

function swapFromDeltas(a: Analysis, wallet: string): WalletEvent | null {
  const nonSol = a.tokens;
  const solPart = a.sol === BigInt(0) ? [] : [solDelta(a)];
  const hasBothSignsInTokens = nonSol.some((d) => d.raw < BigInt(0)) && nonSol.some((d) => d.raw > BigInt(0));
  // Token-for-token: a leftover SOL delta is a tip or rent, not a leg.
  const assets = hasBothSignsInTokens ? nonSol : [...nonSol, ...solPart];
  const spent = assets.filter((d) => d.raw < BigInt(0));
  const received = assets.filter((d) => d.raw > BigInt(0));
  const common = {
    ...base(a, wallet),
    kind: "swap" as const,
    protocol: protocolLabel(a),
    hops: a.input.parsed?.parsed?.summary?.parsedData?.inner_swaps?.length ?? 0,
    attribution: attributionOf(a, wallet),
  };

  if (assets.length === 1) {
    const only = assets[0] as Delta;
    const gain = only.raw > BigInt(0);
    return {
      ...common,
      circular: true,
      tokenIn: asset(only, gain ? BigInt(0) : absBig(only.raw)),
      tokenOut: asset(only, gain ? only.raw : BigInt(0)),
    };
  }
  if (spent.length === 1 && received.length === 1) {
    const out = spent[0] as Delta;
    const inn = received[0] as Delta;
    return { ...common, circular: false, tokenIn: asset(out, absBig(out.raw)), tokenOut: asset(inn, inn.raw) };
  }
  return null;
}

function nonSwap(a: Analysis, wallet: string, knownMints: ReadonlySet<string>, counts: { dust: number; untouched: number }): WalletEvent | null {
  const common = base(a, wallet);
  const solMoved = absBig(a.sol) >= RENT_SIZED_SOL_FLOOR_LAMPORTS;
  const solLeft = a.sol <= -RENT_SIZED_SOL_FLOOR_LAMPORTS;

  if (a.tokens.length === 0) {
    if (solMoved) {
      const sol = solDelta(a);
      if (a.sol > BigInt(0)) return { ...common, kind: "transfer_in", asset: asset(sol, a.sol) };
      return { ...common, kind: "transfer_out", asset: asset(sol, absBig(a.sol)) };
    }
    if (a.isFeePayer) return { ...common, kind: "other", reason: "fee_only" };
    if (a.sol === BigInt(0)) counts.untouched += 1;
    else counts.dust += 1;
    return null;
  }

  if (a.tokens.length > 1) return { ...common, kind: "other", reason: "multi_asset_without_swap" };

  const token = a.tokens[0] as Delta;
  if (solMoved && (a.sol > BigInt(0)) !== (token.raw > BigInt(0))) {
    return { ...common, kind: "other", reason: "unrecognized_exchange" };
  }
  if (token.raw < BigInt(0)) {
    if (!a.isSigner) return { ...common, kind: "other", reason: "removed_by_other" };
    return { ...common, kind: "transfer_out", asset: asset(token, absBig(token.raw)) };
  }
  const isToken2022 = token.programId === TOKEN_2022_PROGRAM;
  const isUnknownMint = !knownMints.has(token.mint);
  // A Perps payout (the keeper closes the wallet's position and pays it) is the wallet's own money coming back.
  const looksUnsolicited = !a.isSigner && !solLeft && !a.invokesPerps && (isToken2022 || isUnknownMint);
  if (looksUnsolicited) return { ...common, kind: "airdrop", asset: asset(token, token.raw), heuristic: true };
  return { ...common, kind: "transfer_in", asset: asset(token, token.raw) };
}

export function normalizeTransactions(inputs: readonly NormalizeInput[], wallet: string): NormalizeResult {
  const analyses = inputs.map((input) => analyze(input, wallet));
  const knownMints = new Set<string>();
  for (const a of analyses) {
    if (!a.isSwapLike || a.failed) continue;
    for (const d of a.tokens) knownMints.add(d.mint);
  }
  const counts = { dust: 0, untouched: 0 };
  const events: WalletEvent[] = [];
  // The wallet's own requests only: a keeper's execution of them is not signed by the wallet and would double count.
  const perpsTxCount = analyses.filter((a) => a.invokesPerps && !a.failed && (a.isSigner || a.isFeePayer)).length;

  for (const a of analyses) {
    const common = base(a, wallet);
    if (a.failed) {
      if (a.isSwapLike) {
        events.push({
          ...common,
          kind: "swap",
          tokenIn: null,
          tokenOut: null,
          protocol: protocolLabel(a),
          hops: 0,
          circular: false,
          attribution: attributionOf(a, wallet),
        });
      } else if (a.isFeePayer) {
        events.push({ ...common, kind: "other", reason: "failed_transaction" });
      } else {
        counts.untouched += 1;
      }
      continue;
    }
    if (a.isSwapLike) {
      const swap = swapFromDeltas(a, wallet);
      if (swap !== null) {
        events.push(swap);
        continue;
      }
      // A swap program ran but the wallet's deltas do not describe one swap: never drop silently.
      const anyChange = a.sol !== BigInt(0) || a.tokens.length > 0 || a.isFeePayer;
      if (anyChange) events.push({ ...common, kind: "other", reason: "ambiguous_swap" });
      else counts.untouched += 1;
      continue;
    }
    const event = nonSwap(a, wallet, knownMints, counts);
    if (event !== null) events.push(event);
  }
  return { events, dropped: counts, perpsTxCount };
}

export function normalizeEvents(inputs: readonly NormalizeInput[], wallet: string): readonly WalletEvent[] {
  return normalizeTransactions(inputs, wallet).events;
}
