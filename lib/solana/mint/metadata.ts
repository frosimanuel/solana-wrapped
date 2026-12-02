import { ATTRIBUTION_TEXT } from "@/lib/content/attribution";
import type { CardModel } from "@/lib/card/model";

/**
 * Pure builders for the optional devnet collectible (D-011/D-012 spike).
 * No Solana dependency: they turn a card model into the asset name and the
 * off-chain JSON that Metaplex Core points at with its `uri` field.
 */

export const ASSET_NAME_MAX_CHARS = 32;
const DESCRIPTION_MAX_CHARS = 280;
const ELLIPSIS = "…";

export interface MintMetadata {
  readonly name: string;
  readonly symbol: string;
  readonly description: string;
  readonly image: string;
  readonly external_url: string;
  readonly attributes: readonly { readonly trait_type: string; readonly value: string }[];
  readonly properties: {
    readonly category: "image";
    readonly files: readonly { readonly uri: string; readonly type: "image/png" }[];
  };
}

export interface MintMetadataInput {
  readonly model: CardModel;
  readonly shareId: string;
  /** Public origin without a trailing slash requirement, e.g. `https://wrapped.example`. */
  readonly siteUrl: string;
}

const SHARE_ID_PATTERN = /^[A-Za-z0-9_-]{6,64}$/;

function clip(text: string, max: number): string {
  const chars = Array.from(text);
  if (chars.length <= max) return text;
  return `${chars.slice(0, max - 1).join("").trimEnd()}${ELLIPSIS}`;
}

function oneLine(text: string): string {
  return text.replace(/[\u0000-\u001f\u007f‪-‮⁦-⁩]/g, " ").replace(/\s+/g, " ").trim();
}

function origin(siteUrl: string): string {
  return new URL(siteUrl).origin;
}

/** `Solana Wrapped 2026 · Top 8%`, clipped to 32 characters. */
export function buildAssetName(model: CardModel): string {
  const headline = oneLine(model.headline);
  const base = `Solana Wrapped ${model.year.replace(" so far", "")}`;
  const full = headline === "" ? base : `${base} · ${headline}`;
  return clip(full, ASSET_NAME_MAX_CHARS);
}

export function buildImageUrl(siteUrl: string, shareId: string): string {
  if (!SHARE_ID_PATTERN.test(shareId)) throw new Error("Invalid share id");
  return `${origin(siteUrl)}/s/${shareId}/opengraph-image`;
}

export function buildMetadataUrl(siteUrl: string, shareId: string): string {
  if (!SHARE_ID_PATTERN.test(shareId)) throw new Error("Invalid share id");
  return `${origin(siteUrl)}/api/mint/${shareId}/metadata`;
}

export function buildMintMetadata(input: MintMetadataInput): MintMetadata {
  const { model, shareId, siteUrl } = input;
  const image = buildImageUrl(siteUrl, shareId);
  const attributes: { trait_type: string; value: string }[] = [
    { trait_type: "Year", value: model.year },
    { trait_type: "Headline", value: oneLine(model.headline) },
    { trait_type: "Context", value: oneLine(model.label) },
  ];
  model.lines.forEach((line, index) => {
    attributes.push({ trait_type: `Stat ${index + 1}`, value: oneLine(line.text) });
  });
  const description = clip(oneLine(`${model.headline} ${model.label}. ${ATTRIBUTION_TEXT}.`), DESCRIPTION_MAX_CHARS);
  return {
    name: buildAssetName(model),
    symbol: "WRAPPED",
    description,
    image,
    external_url: `${origin(siteUrl)}/s/${shareId}`,
    attributes: attributes.filter((a) => a.value !== ""),
    properties: { category: "image", files: [{ uri: image, type: "image/png" }] },
  };
}

export type SolanaCluster = "devnet" | "mainnet-beta";

export function explorerAddressUrl(address: string, cluster: SolanaCluster = "devnet"): string {
  const suffix = cluster === "devnet" ? "?cluster=devnet" : "";
  return `https://explorer.solana.com/address/${address}${suffix}`;
}

export function explorerTxUrl(signature: string, cluster: SolanaCluster = "devnet"): string {
  const suffix = cluster === "devnet" ? "?cluster=devnet" : "";
  return `https://explorer.solana.com/tx/${signature}${suffix}`;
}
