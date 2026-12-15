"use client";

import { getWallets } from "@wallet-standard/app";
import type { Wallet } from "@wallet-standard/base";
import { StandardConnect, StandardDisconnect, StandardEvents } from "@wallet-standard/features";
import type { StandardConnectFeature, StandardDisconnectFeature } from "@wallet-standard/features";
import { isTestNetworkOnly } from "@/lib/solana/wallet/deeplinks";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, useSyncExternalStore } from "react";

export type WalletOption = { readonly name: string; readonly icon: string };

export type ConnectedAccount = { readonly address: string; readonly testNetworkOnly: boolean };

export type WalletContextValue = {
  readonly wallets: readonly WalletOption[];
  readonly address: string | null;
  /** True when the connected account lists only devnet or testnet chains. The address is still usable. */
  readonly testNetworkOnly: boolean;
  readonly error: string | null;
  /** Resolves with the account on success, null on failure. The caller decides whether to navigate. */
  readonly connect: (walletName: string) => Promise<ConnectedAccount | null>;
  readonly disconnect: () => Promise<void>;
  /**
   * Sign (never send) a wire transaction with the connected account for `chain`, through Wallet Standard's
   * `solana:signTransaction`. Null when no wallet is connected or it cannot sign for that chain. Only the devnet mint uses it.
   */
  readonly signTransaction: ((transaction: Uint8Array, chain: string) => Promise<Uint8Array>) | null;
};

/** Wallet Standard's Solana sign feature name (`@solana/wallet-standard-features`), typed locally to add no dependency. */
export const SOLANA_SIGN_TRANSACTION = "solana:signTransaction";

interface SolanaSignTransactionFeature {
  readonly signTransaction: (
    ...inputs: readonly { readonly account: unknown; readonly transaction: Uint8Array; readonly chain?: string }[]
  ) => Promise<readonly { readonly signedTransaction: Uint8Array }[]>;
}

function signFeatureOf(wallet: Wallet | null, chain: string): SolanaSignTransactionFeature | null {
  if (wallet === null || !wallet.chains.includes(chain as `${string}:${string}`)) return null;
  const feature = (wallet.features as Record<string, unknown>)[SOLANA_SIGN_TRANSACTION] as SolanaSignTransactionFeature | undefined;
  return feature === undefined || typeof feature.signTransaction !== "function" ? null : feature;
}

const WalletContext = createContext<WalletContextValue | null>(null);

function isSolanaWallet(wallet: Wallet): boolean {
  const hasConnect = StandardConnect in wallet.features;
  const hasSolanaChain = wallet.chains.some((chain) => chain.startsWith("solana:"));
  return hasConnect && hasSolanaChain;
}

function listSolanaWallets(): readonly Wallet[] {
  return getWallets().get().filter(isSolanaWallet);
}

// Cached so useSyncExternalStore sees a stable reference between registry events.
let cachedWallets: readonly Wallet[] = [];
const EMPTY_WALLETS: readonly Wallet[] = [];

function subscribeWallets(onChange: () => void): () => void {
  const registry = getWallets();
  const refresh = (): void => {
    cachedWallets = listSolanaWallets();
    onChange();
  };
  cachedWallets = listSolanaWallets();
  const offRegister = registry.on("register", refresh);
  const offUnregister = registry.on("unregister", refresh);
  return () => {
    offRegister();
    offUnregister();
  };
}

function snapshotWallets(): readonly Wallet[] {
  return cachedWallets;
}

function serverWallets(): readonly Wallet[] {
  return EMPTY_WALLETS;
}

export function WalletProvider({ children }: { children: React.ReactNode }): React.JSX.Element {
  const wallets = useSyncExternalStore(subscribeWallets, snapshotWallets, serverWallets);
  const [active, setActive] = useState<Wallet | null>(null);
  const [address, setAddress] = useState<string | null>(null);
  const [testNetworkOnly, setTestNetworkOnly] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Follow account changes the wallet reports (user switches account, locks the wallet).
  useEffect(() => {
    if (active === null) return;
    const events = active.features[StandardEvents] as
      | {
          on: (
            event: "change",
            listener: (p: { accounts?: readonly { address: string; chains?: readonly string[] }[] }) => void,
          ) => () => void;
        }
      | undefined;
    if (events === undefined) return;
    return events.on("change", (props) => {
      if (props.accounts === undefined) return;
      // Account switch or lock: update the state only. Navigation is never triggered from here.
      const next = props.accounts[0];
      setAddress(next?.address ?? null);
      setTestNetworkOnly(isTestNetworkOnly(next?.chains));
    });
  }, [active]);

  const connect = useCallback(
    async (walletName: string): Promise<ConnectedAccount | null> => {
      const wallet = wallets.find((w) => w.name === walletName);
      if (wallet === undefined) return null;
      setError(null);
      try {
        // standard:connect only asks the wallet to share its public address. No signing.
        const feature = wallet.features[StandardConnect] as StandardConnectFeature[typeof StandardConnect];
        const { accounts } = await feature.connect();
        const first = accounts[0];
        if (first === undefined) {
          setError("The wallet did not share an account.");
          return null;
        }
        const testNetwork = isTestNetworkOnly(first.chains);
        setActive(wallet);
        setAddress(first.address);
        setTestNetworkOnly(testNetwork);
        return { address: first.address, testNetworkOnly: testNetwork };
      } catch {
        setError(`${walletName} didn't connect. Nothing was shared. Try again, or paste an address instead.`);
        return null;
      }
    },
    [wallets],
  );

  const disconnect = useCallback(async (): Promise<void> => {
    const wallet = active;
    setActive(null);
    setAddress(null);
    setTestNetworkOnly(false);
    if (wallet === null) return;
    const feature = wallet.features[StandardDisconnect] as
      | StandardDisconnectFeature[typeof StandardDisconnect]
      | undefined;
    try {
      await feature?.disconnect();
    } catch {
      // The local state is already cleared; a wallet that refuses to disconnect is not our problem.
    }
  }, [active]);

  const signTransaction = useMemo<WalletContextValue["signTransaction"]>(() => {
    if (active === null || address === null) return null;
    return async (transaction: Uint8Array, chain: string): Promise<Uint8Array> => {
      const feature = signFeatureOf(active, chain);
      const account = active.accounts.find((a) => a.address === address);
      if (feature === null || account === undefined) throw new Error("This wallet cannot sign for that network.");
      const [result] = await feature.signTransaction({ account, transaction, chain });
      if (result === undefined) throw new Error("The wallet returned no signed transaction.");
      return result.signedTransaction;
    };
  }, [active, address]);

  const value = useMemo<WalletContextValue>(
    () => ({
      wallets: wallets.map((w) => ({ name: w.name, icon: w.icon })),
      address,
      testNetworkOnly,
      error,
      connect,
      disconnect,
      signTransaction,
    }),
    [wallets, address, testNetworkOnly, error, connect, disconnect, signTransaction],
  );

  return <WalletContext.Provider value={value}>{children}</WalletContext.Provider>;
}

export function useWallet(): WalletContextValue {
  const value = useContext(WalletContext);
  if (value === null) throw new Error("useWallet must be used inside <WalletProvider>.");
  return value;
}

/** The wallet context, or null outside a provider: for optional extras (the devnet mint) that render nothing without one. */
export function useOptionalWallet(): WalletContextValue | null {
  return useContext(WalletContext);
}
