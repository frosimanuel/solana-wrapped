import "server-only";
import { getCache } from "@/lib/cache";
import type { Cache } from "@/lib/cache/types";
import { ledgerSchema, type Ledger } from "./types";

/** The ledger outlives the 7-day report: it is the record the wallet comes back to. */
export const LEDGER_TTL_SECONDS = 60 * 60 * 24 * 90;

export function ledgerKey(address: string): string {
  return `wallet:${address}:ledger`;
}

export async function writeLedger(ledger: Ledger, cache: Cache = getCache()): Promise<void> {
  await cache.set(ledgerKey(ledger.address), ledger, LEDGER_TTL_SECONDS);
}

/** The stored ledger, or null when absent or not a valid v1 ledger. Never throws for a missing or stale value. */
export async function readLedger(address: string, cache: Cache = getCache()): Promise<Ledger | null> {
  const stored: unknown = await cache.get(ledgerKey(address));
  if (stored === null) return null;
  const parsed = ledgerSchema.safeParse(stored);
  return parsed.success ? parsed.data : null;
}

/** readLedger with a cache outage treated as absent: callers fall back to building from the report. */
export async function getLedger(address: string, cache?: Cache): Promise<Ledger | null> {
  try {
    return await readLedger(address, cache ?? getCache());
  } catch {
    return null;
  }
}
