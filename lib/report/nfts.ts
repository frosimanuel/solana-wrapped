import type { AssetsByOwnerPage, HeliusClient, OwnerAsset } from "@/lib/clients/helius";
import type { ReportExtras } from "./extras-schema";

export type NftSummary = NonNullable<ReportExtras["nfts"]>;

/** DAS `interface` values that are an NFT (fungible and unknown interfaces are not counted). */
export const NFT_INTERFACES: readonly string[] = ["V1_NFT", "V2_NFT", "LEGACY_NFT", "ProgrammableNFT", "MplCoreAsset"];

interface CollectionTally {
  readonly id: string;
  name: string;
  count: number;
}

function isCounted(item: OwnerAsset): boolean {
  const isNftInterface = item.interface !== undefined && NFT_INTERFACES.includes(item.interface);
  return isNftInterface && item.burnt !== true;
}

/** One verified collection per item at most: the `collection` grouping entry, unless it is flagged unverified. */
function collectionOf(item: OwnerAsset): { readonly id: string; readonly name: string } | null {
  const entry = (item.grouping ?? []).find((g) => g.group_key === "collection" && g.verified !== false);
  if (entry === undefined) return null;
  return { id: entry.group_value, name: entry.collection_metadata?.name?.trim() ?? "" };
}

/**
 * What the wallet holds now, from one DAS page. Null when the count cannot be trusted: a full page is a floor, and a
 * skipped malformed item means the count is short by an unknown amount.
 */
export function summarizeNfts(page: AssetsByOwnerPage, asOf: string): NftSummary | null {
  if (page.full || page.malformed > 0) return null;
  const counted = page.items.filter(isCounted);
  const compressed = counted.filter((item) => item.compression?.compressed === true).length;
  const tallies = new Map<string, CollectionTally>();
  for (const item of counted) {
    const collection = collectionOf(item);
    if (collection === null) continue;
    const tally = tallies.get(collection.id) ?? { id: collection.id, name: "", count: 0 };
    tally.count += 1;
    if (tally.name === "" && collection.name !== "") tally.name = collection.name;
    tallies.set(collection.id, tally);
  }
  const ranked = [...tallies.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name) || a.id.localeCompare(b.id));
  const biggest = ranked[0];
  const hasTop = biggest !== undefined && biggest.count >= 2 && biggest.name !== "";
  return {
    count: counted.length,
    compressed,
    ...(hasTop ? { topCollection: { id: biggest.id, name: biggest.name, count: biggest.count } } : {}),
    collections: tallies.size,
    largestCollection: biggest?.count ?? 0,
    asOf,
  };
}

/** One DAS read, with the reason when there is no summary: the patch script must tell a failed call from an honest skip. */
export type NftRead =
  | { readonly kind: "summary"; readonly summary: NftSummary }
  | { readonly kind: "untrustworthy"; readonly reason: "page full" | "malformed items" }
  | { readonly kind: "failed"; readonly error: string };

export async function readNfts(client: Pick<HeliusClient, "getAssetsByOwner">, owner: string, now: () => number): Promise<NftRead> {
  let page: AssetsByOwnerPage;
  try {
    page = await client.getAssetsByOwner(owner);
  } catch (err) {
    return { kind: "failed", error: err instanceof Error ? `${err.name}: ${err.message}` : "unknown error" };
  }
  if (page.full) return { kind: "untrustworthy", reason: "page full" };
  if (page.malformed > 0) return { kind: "untrustworthy", reason: "malformed items" };
  const summary = summarizeNfts(page, new Date(now()).toISOString());
  if (summary === null) return { kind: "untrustworthy", reason: "malformed items" };
  return { kind: "summary", summary };
}

/** Best effort: any failure (key, budget, HTTP, shape) is "no NFT screen", never a failed report. */
export async function fetchNftSummary(client: Pick<HeliusClient, "getAssetsByOwner">, owner: string, now: () => number): Promise<NftSummary | null> {
  const read = await readNfts(client, owner, now);
  return read.kind === "summary" ? read.summary : null;
}
