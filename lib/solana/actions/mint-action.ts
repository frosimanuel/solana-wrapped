import { isAddress, type Address } from "@solana/kit";
import { ATTRIBUTION_TEXT } from "@/lib/content/attribution";

export const MINT_ACTION_LABEL = "Mint on devnet";

export interface ActionGetResponse {
  readonly type: "action";
  readonly icon: string;
  readonly title: string;
  readonly description: string;
  readonly label: string;
  readonly links: {
    readonly actions: readonly { readonly type: "transaction"; readonly label: string; readonly href: string }[];
  };
}

export interface ActionPostResponse {
  readonly type: "transaction";
  readonly transaction: string;
  readonly message: string;
}

function origin(siteUrl: string): string {
  return new URL(siteUrl).origin;
}

export function mintActionPath(shareId: string): string {
  return `/api/actions/mint/${shareId}`;
}

export function buildMintActionGet(input: {
  readonly shareId: string;
  readonly siteUrl: string;
  readonly headline: string;
  readonly label: string;
}): ActionGetResponse {
  const { shareId, siteUrl, headline, label } = input;
  const base = origin(siteUrl);
  return {
    type: "action",
    icon: `${base}/s/${shareId}/opengraph-image`,
    title: `Solana Wrapped: ${headline}`.slice(0, 120),
    description:
      `${headline} ${label}. Mint this card as a collectible on Solana devnet, the test network. ` +
      `It is free: it uses test SOL with no real money value, and nothing is spent on mainnet. ${ATTRIBUTION_TEXT}.`,
    label: MINT_ACTION_LABEL,
    links: { actions: [{ type: "transaction", label: MINT_ACTION_LABEL, href: `${base}${mintActionPath(shareId)}` }] },
  };
}

/** Reads `{ account }` from an action POST body; null when it is missing or not a Solana address. */
export function parseActionAccount(body: unknown): Address | null {
  if (typeof body !== "object" || body === null) return null;
  const account = (body as { readonly account?: unknown }).account;
  if (typeof account !== "string" || !isAddress(account)) return null;
  return account;
}

export function buildMintActionPost(input: { readonly bytes: Uint8Array }): ActionPostResponse {
  return {
    type: "transaction",
    transaction: Buffer.from(input.bytes).toString("base64"),
    message: "Minting your Solana Wrapped card on devnet (test network, free test SOL).",
  };
}
