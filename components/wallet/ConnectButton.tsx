"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSyncExternalStore } from "react";
import { phantomBrowseUrl, solflareBrowseUrl } from "@/lib/solana/wallet/deeplinks";
import { routeForAddress, shortenAddress } from "./address-display";
import { useWallet } from "./WalletProvider";
import type { WalletOption } from "./WalletProvider";

const WORD =
  "min-h-11 inline-flex items-center underline underline-offset-4 text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";

type ViewProps = {
  readonly wallets: readonly WalletOption[];
  readonly address: string | null;
  readonly error?: string | null;
  readonly testNetworkOnly?: boolean;
  /** On a phone with no injected wallet the page offers the in-app browser links. */
  readonly isMobile?: boolean;
  readonly pageUrl?: string | null;
  readonly onConnect: (walletName: string) => void;
  readonly onDisconnect: () => void;
};

export function ConnectButtonView({
  wallets,
  address,
  error = null,
  testNetworkOnly = false,
  isMobile = false,
  pageUrl = null,
  onConnect,
  onDisconnect,
}: ViewProps): React.JSX.Element {
  if (address !== null) {
    const route = routeForAddress(address);
    return (
      <div className="flex w-full flex-col gap-1 text-meta text-ink-2">
        <p className="flex flex-wrap items-center gap-x-3">
          <span>
            Connected: <span className="font-mono text-text">{shortenAddress(address)}</span>
          </span>
          {route !== null ? (
            <Link href={route} className={WORD}>
              View your report
            </Link>
          ) : null}
          <button type="button" className={WORD} onClick={onDisconnect}>
            Disconnect
          </button>
        </p>
        {testNetworkOnly ? <p>Your year in review reads mainnet only. This wallet is on a test network.</p> : null}
      </div>
    );
  }

  if (wallets.length === 0) {
    if (isMobile && pageUrl !== null) {
      const origin = new URL(pageUrl).origin;
      return (
        <p className="w-full text-meta text-ink-2">
          No wallet in this browser. Paste an address above, or open this page in{" "}
          <a href={phantomBrowseUrl(pageUrl, origin)} className="text-text underline underline-offset-4">
            Phantom
          </a>{" "}
          or{" "}
          <a href={solflareBrowseUrl(pageUrl, origin)} className="text-text underline underline-offset-4">
            Solflare
          </a>
          .
        </p>
      );
    }
    return (
      // A quiet second action beside "Show my year": one primary button on the landing, the wallet route one tap away.
      <div data-slot="wallet-status" className="inline-flex flex-col text-meta text-ink-2">
        <a href="https://phantom.app" target="_blank" rel="noreferrer" data-slot="connect-wallet" className={WORD}>
          Connect wallet
        </a>
        <span className="-mt-2">Works with Phantom</span>
      </div>
    );
  }

  return (
    <div className="flex w-full flex-col gap-1 text-meta text-ink-2">
      <p>or connect a wallet</p>
      <div className="flex flex-wrap gap-x-4">
        {wallets.map((wallet) => (
          <button key={wallet.name} type="button" className={WORD} onClick={() => onConnect(wallet.name)}>
            {wallet.name}
          </button>
        ))}
      </div>
      {error !== null ? (
        <p role="alert" className="text-meta">
          {error}
        </p>
      ) : null}
    </div>
  );
}

const MOBILE_UA = /Android|iPhone|iPad|iPod/i;

function subscribeNever(): () => void {
  return () => undefined;
}
function readPageUrl(): string | null {
  return window.location.href;
}
function readNoPageUrl(): string | null {
  return null;
}
function readIsMobile(): boolean {
  return MOBILE_UA.test(window.navigator.userAgent);
}
function readNotMobile(): boolean {
  return false;
}

export function ConnectButton(): React.JSX.Element {
  const router = useRouter();
  const { wallets, address, testNetworkOnly, error, connect, disconnect } = useWallet();
  // useSyncExternalStore keeps server and first client render equal (null) and reads the browser after hydration.
  const pageUrl = useSyncExternalStore(subscribeNever, readPageUrl, readNoPageUrl);
  const isMobile = useSyncExternalStore(subscribeNever, readIsMobile, readNotMobile);

  // Navigate from the click, once per connect, never from an effect: an effect on `address` re-fires when
  // the landing page mounts again after Back and traps the user (ux-flows 1.7). A test-network wallet stays
  // on the page so the notice is visible; the "View your report" link is the way forward.
  async function handleConnect(walletName: string): Promise<void> {
    const account = await connect(walletName);
    if (account === null || account === undefined) return;
    if (account.testNetworkOnly) return;
    const route = routeForAddress(account.address);
    if (route !== null) router.push(route);
  }

  return (
    <ConnectButtonView
      wallets={wallets}
      address={address}
      error={error}
      testNetworkOnly={testNetworkOnly === true}
      isMobile={isMobile}
      pageUrl={pageUrl}
      onConnect={(name) => void handleConnect(name)}
      onDisconnect={() => void disconnect()}
    />
  );
}
