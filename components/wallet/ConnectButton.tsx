"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { routeForAddress, shortenAddress } from "./address-display";
import { useWallet } from "./WalletProvider";
import type { WalletOption } from "./WalletProvider";

type ViewProps = {
  readonly wallets: readonly WalletOption[];
  readonly address: string | null;
  readonly error?: string | null;
  readonly onConnect: (walletName: string) => void;
  readonly onDisconnect: () => void;
};

export function ConnectButtonView({ wallets, address, error = null, onConnect, onDisconnect }: ViewProps): React.JSX.Element {
  const isConnected = address !== null;
  const hasWallets = wallets.length > 0;

  if (isConnected) {
    return (
      <div className="flex w-full items-center justify-between gap-3">
        <span className="font-mono text-sm">{shortenAddress(address)}</span>
        <Button type="button" variant="outline" onClick={onDisconnect}>
          Disconnect
        </Button>
      </div>
    );
  }

  if (!hasWallets) {
    return (
      <div className="flex w-full flex-col items-center gap-1 text-sm text-muted-foreground">
        <span>No wallet found</span>
        <a href="https://phantom.app" target="_blank" rel="noreferrer" className="underline">
          Get Phantom
        </a>
      </div>
    );
  }

  return (
    <div className="flex w-full flex-col gap-2">
      <p className="text-center text-sm text-muted-foreground">or connect a wallet</p>
      {wallets.map((wallet) => (
        <Button key={wallet.name} type="button" variant="outline" size="lg" onClick={() => onConnect(wallet.name)}>
          {wallet.name}
        </Button>
      ))}
      {error !== null ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function ConnectButton(): React.JSX.Element {
  const router = useRouter();
  const { wallets, address, error, connect, disconnect } = useWallet();

  useEffect(() => {
    if (address === null) return;
    const route = routeForAddress(address);
    if (route !== null) router.push(route);
  }, [address, router]);

  return (
    <ConnectButtonView
      wallets={wallets}
      address={address}
      error={error}
      onConnect={(name) => void connect(name)}
      onDisconnect={() => void disconnect()}
    />
  );
}
