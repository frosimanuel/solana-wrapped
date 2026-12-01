import { z } from "zod";

/** One CoinGecko wallet-trade row (one pool hop). Multi-hop swaps arrive as several rows sharing `txHash`. */
export interface WalletTradeRow {
  readonly id: string;
  readonly txHash: string;
  /** Unix seconds. */
  readonly timestamp: number;
  readonly kind: string;
  readonly fromToken: string;
  readonly toToken: string;
  readonly volumeUsd: number;
}

const rowSchema = z.object({
  id: z.string(),
  attributes: z.object({
    tx_hash: z.string(),
    block_timestamp: z.string(),
    kind: z.string(),
    from_token_address: z.string(),
    to_token_address: z.string(),
    volume_in_usd: z.string(),
  }),
});

const pageSchema = z.object({ data: z.array(rowSchema) });

/** Parse the raw `onchain/networks/solana/wallets/{w}/trades` body (or `{ data: [...] }`) into flat rows. */
export function parseWalletTradeRows(json: unknown): readonly WalletTradeRow[] {
  const page = pageSchema.parse(json);
  return page.data.map((r) => ({
    id: r.id,
    txHash: r.attributes.tx_hash,
    timestamp: Math.floor(Date.parse(r.attributes.block_timestamp) / 1000),
    kind: r.attributes.kind,
    fromToken: r.attributes.from_token_address,
    toToken: r.attributes.to_token_address,
    volumeUsd: Number(r.attributes.volume_in_usd),
  }));
}

/** Rows deduped by `id` (window edges and cursor pages can repeat a row). First occurrence wins. */
export function dedupeRows(rows: readonly WalletTradeRow[]): readonly WalletTradeRow[] {
  const seen = new Set<string>();
  const out: WalletTradeRow[] = [];
  for (const r of rows) {
    if (seen.has(r.id)) continue;
    seen.add(r.id);
    out.push(r);
  }
  return out;
}
