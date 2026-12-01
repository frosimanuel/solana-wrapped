"use client";

import Link from "next/link";
import { routeForAddress, shortenAddress } from "./address-display";
import { useWallet } from "./WalletProvider";

const CHIP_CLASS =
  "inline-flex min-h-8 items-center rounded-chip border border-line bg-surface px-3 text-xs text-text-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";

/**
 * Read-only chip for the report page. Shows "your wallet" when the connected address is the one being viewed,
 * and a link to the connected wallet's own report otherwise. It never asks for a signature.
 */
export function ConnectChip({ reportAddress }: { readonly reportAddress: string }): React.JSX.Element | null {
  const { address } = useWallet();
  if (address === null) return null;
  const route = routeForAddress(address);
  if (route === null) return null;
  if (address === reportAddress) return <span className={CHIP_CLASS}>your wallet</span>;
  return (
    <Link href={route} className={`${CHIP_CLASS} underline-offset-4 hover:underline`}>
      View your wallet&apos;s report ({shortenAddress(address)})
    </Link>
  );
}
