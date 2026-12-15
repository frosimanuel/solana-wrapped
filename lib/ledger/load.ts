import "server-only";
import { loadFinishedReport } from "@/lib/versus/load";
import { buildLedger } from "./build";
import { getLedger } from "./store";
import type { Ledger } from "./types";

const SAFE_ADDRESS = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

export interface LoadedBooks {
  readonly ledger: Ledger;
  /** stored: read from wallet:<address>:ledger. built: made just now from the finished report, nothing written. */
  readonly origin: "stored" | "built";
}

/**
 * The ledger for the books page and its export: the stored one, else one built on the fly from the finished report
 * (committed demo report or cached report). Reads only: never writes the cache, never calls a provider.
 */
export async function loadBooks(address: string, env: Readonly<Record<string, string | undefined>> = process.env): Promise<LoadedBooks | null> {
  if (!SAFE_ADDRESS.test(address)) return null;
  const stored = await getLedger(address);
  if (stored !== null) return { ledger: stored, origin: "stored" };
  const report = await loadFinishedReport(address, env);
  if (report === null) return null;
  return { ledger: buildLedger(report), origin: "built" };
}
