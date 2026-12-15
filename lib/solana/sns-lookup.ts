import { LEGACY_SOL_TLD, parseSnsName } from "./sns-name";

/**
 * The landing's side of a name lookup: asks `/api/sns/resolve` and turns every answer into one outcome with its
 * sentence. No Solana code here (the read runs on the server), so the landing bundle only gains this file.
 */

export const NAME_LOOKUP_TIMEOUT_MS = 6000;

export type NameLookup =
  /** Ready to open. `moved` is a typed `.sol` that answers as its `.sns` twin: the form says so before opening. */
  | { readonly kind: "found"; readonly address: string; readonly name: string; readonly moved: boolean }
  | { readonly kind: "problem"; readonly message: string };

function shortAddress(address: string): string {
  return `${address.slice(0, 4)}…${address.slice(-4)}`;
}

const MOVED_NOTE = "SNS moved .sol names to .sns in 2026.";

/** The line shown before opening a typed `.sol`: what we looked up instead, and whose wallet it is. */
export function describeMovedName(found: { readonly name: string; readonly address: string }): string {
  return `${MOVED_NOTE} ${found.name} is ${shortAddress(found.address)}. Press Show me mine again to open it.`;
}

interface ResolveBody {
  readonly kind?: unknown;
  readonly address?: unknown;
  readonly name?: unknown;
  readonly moved?: unknown;
}

const LOOKUP_FAILED = "Could not look up that name right now. Paste the wallet address instead.";

export async function lookupName(input: string, fetchImpl: typeof fetch = fetch): Promise<NameLookup> {
  const parsed = parseSnsName(input);
  if (!parsed.ok) return { kind: "problem", message: "That name does not look right. Try one like toly.sns." };
  const typed = `${parsed.label}${parsed.typedTld}`;
  const isLegacy = parsed.typedTld === LEGACY_SOL_TLD;
  const snsName = `${parsed.label}.sns`;

  let body: ResolveBody;
  try {
    const response = await fetchImpl(`/api/sns/resolve?name=${encodeURIComponent(typed)}`, {
      signal: AbortSignal.timeout(NAME_LOOKUP_TIMEOUT_MS),
    });
    body = (await response.json()) as ResolveBody;
  } catch {
    return { kind: "problem", message: LOOKUP_FAILED };
  }

  const isFound = body.kind === "found" && typeof body.address === "string";
  if (isFound) return { kind: "found", address: body.address as string, name: snsName, moved: isLegacy };
  if (body.kind === "not-found" && isLegacy) {
    return { kind: "problem", message: `${MOVED_NOTE} No wallet uses ${snsName}, and newer .sol names cannot be read yet.` };
  }
  if (body.kind === "not-found") return { kind: "problem", message: `No wallet uses ${snsName}.` };
  if (body.kind === "not-a-wallet") return { kind: "problem", message: `${snsName} belongs to a program, not a person's wallet.` };
  return { kind: "problem", message: LOOKUP_FAILED };
}
