"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { displayablePrimaryName } from "@/lib/solana/sns-name";

/**
 * The wallet's primary SNS name (toly.sns), display only. Asked for once when the report page mounts, in parallel with
 * the report, with a 1.5 s budget: a slow or failed answer just means no name. It never blocks the deck, never changes a
 * number, and shows nothing when the wallet has no primary name. The read itself runs on the server (/api/sns/primary).
 */

export const PRIMARY_NAME_TIMEOUT_MS = 1500;

const PrimaryNameContext = createContext<string | null>(null);

export { displayablePrimaryName };

export async function fetchPrimaryName(address: string, fetchImpl: typeof fetch = fetch): Promise<string | null> {
  try {
    const response = await fetchImpl(`/api/sns/primary/${encodeURIComponent(address)}`, {
      signal: AbortSignal.timeout(PRIMARY_NAME_TIMEOUT_MS),
    });
    if (!response.ok) return null;
    const body = (await response.json()) as { readonly name?: unknown };
    return displayablePrimaryName(body.name);
  } catch {
    return null;
  }
}

export function usePrimaryNameFetch(address: string | null): string | null {
  const [name, setName] = useState<string | null>(null);
  useEffect(() => {
    if (address === null) return;
    let isCurrent = true;
    void fetchPrimaryName(address).then((found) => {
      if (isCurrent) setName(found);
    });
    return () => {
      isCurrent = false;
    };
  }, [address]);
  return name;
}

export function PrimaryNameProvider({ name, children }: { readonly name: string | null; readonly children: React.ReactNode }): React.JSX.Element {
  return <PrimaryNameContext.Provider value={name}>{children}</PrimaryNameContext.Provider>;
}

/** The name for the slide being shown, or null (no provider, no name, or not back in time). */
export function usePrimaryName(): string | null {
  return useContext(PrimaryNameContext);
}
