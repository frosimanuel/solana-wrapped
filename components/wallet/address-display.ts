import { parseWalletAddress } from "@/lib/solana/address";

export function shortenAddress(address: string): string {
  return `${address.slice(0, 4)}...${address.slice(-4)}`;
}

export function routeForAddress(address: string): string | null {
  const parsed = parseWalletAddress(address);
  if (!parsed.ok) return null;
  return `/w/${parsed.address}`;
}
