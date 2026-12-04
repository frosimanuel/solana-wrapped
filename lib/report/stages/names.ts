/**
 * D-062: every mint shown on screen carries a real name. The bake names only the mints it looks up on CoinGecko (one call
 * per mint on Analyst, `tokens/multi` is Enterprise-only); every other mint arrives as its own truncated form
 * (`353b…pump`). This module finds those and names them with one Helius DAS `getAssetBatch` call. Native SOL and wSOL map
 * to `SOL` with no call. Pure over plain JSON: the same code names a fresh report and a baked fixture.
 */
import type { AssetName } from "@/lib/clients/helius";
import { sanitizeLabel } from "@/lib/report/sanitize";

export const NATIVE_SOL_MINT = "11111111111111111111111111111111";
export const WSOL_MINT = "So11111111111111111111111111111111111111112";

export function shortMint(mint: string): string {
  return `${mint.slice(0, 4)}…${mint.slice(-4)}`;
}

function isSolMint(mint: string): boolean {
  return mint === NATIVE_SOL_MINT || mint === WSOL_MINT;
}

type Json = Record<string, unknown>;

function isObject(value: unknown): value is Json {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** A token ref: an object carrying a string `mint` and a string `symbol`. */
function isTokenRef(value: unknown): value is Json & { mint: string; symbol: string } {
  return isObject(value) && typeof value.mint === "string" && typeof value.symbol === "string";
}

function isUnnamedRef(ref: { mint: string; symbol: string }): boolean {
  return ref.symbol === shortMint(ref.mint);
}

function visit(value: unknown, onRef: (ref: Json & { mint: string; symbol: string }) => void): void {
  if (Array.isArray(value)) {
    for (const item of value) visit(item, onRef);
    return;
  }
  if (!isObject(value)) return;
  if (isTokenRef(value)) onRef(value);
  for (const child of Object.values(value)) visit(child, onRef);
}

/** Mints that still show their truncated form as a name, once each, in first-seen order. Native SOL and wSOL are not listed. */
export function unnamedMints(report: unknown): string[] {
  const seen = new Set<string>();
  visit(report, (ref) => {
    if (isUnnamedRef(ref) && !isSolMint(ref.mint)) seen.add(ref.mint);
  });
  return [...seen];
}

function patch(value: unknown, names: Readonly<Record<string, string>>): unknown {
  if (Array.isArray(value)) return value.map((item) => patch(item, names));
  if (!isObject(value)) return value;
  const out: Json = {};
  for (const [key, child] of Object.entries(value)) out[key] = patch(child, names);
  if (isTokenRef(value) && isUnnamedRef(value)) {
    if (isSolMint(value.mint)) out.symbol = "SOL";
    else if (names[value.mint] !== undefined) out.symbol = names[value.mint];
  }
  return out;
}

/** A copy of the report with the symbol of every unnamed token ref replaced. Nothing else changes; the input is not touched. */
export function applyNames(report: unknown, names: Readonly<Record<string, string>>): unknown {
  return patch(report, names);
}

export interface NameResult<T> {
  readonly report: T;
  /** Mints that got a name from Helius. */
  readonly named: number;
}

/** One `getAssetBatch` for every unnamed mint. Best effort: a failure keeps the short mint and never throws. */
export async function nameUnnamed<T>(report: T, helius: { getAssetBatch(mints: readonly string[]): Promise<Readonly<Record<string, AssetName>>> }): Promise<NameResult<T>> {
  const mints = unnamedMints(report);
  let found: Readonly<Record<string, AssetName>> = {};
  if (mints.length > 0) {
    try {
      found = await helius.getAssetBatch(mints);
    } catch {
      return { report: applyNames(report, {}) as T, named: 0 };
    }
  }
  const names: Record<string, string> = {};
  for (const [mint, asset] of Object.entries(found)) {
    const label = sanitizeLabel(asset.symbol);
    if (label !== "Unnamed token") names[mint] = label;
  }
  return { report: applyNames(report, names) as T, named: Object.keys(names).length };
}
