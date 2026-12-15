"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { buildWalletOptions } from "@/lib/solana/wallet/catalog";
import type { WalletPickerOption } from "@/lib/solana/wallet/catalog";
import { routeForAddress, shortenAddress } from "./address-display";
import { useWallet } from "./WalletProvider";
import type { WalletOption } from "./WalletProvider";

const WORD =
  "min-h-11 inline-flex items-center underline underline-offset-4 text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";

const ROW =
  "flex min-h-14 w-full items-center gap-3 border-b border-rule py-2 text-left text-body text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:opacity-60";

type ViewProps = {
  readonly wallets: readonly WalletOption[];
  readonly address: string | null;
  readonly error?: string | null;
  readonly testNetworkOnly?: boolean;
  /** On a phone the not-installed Phantom and Solflare rows open the page in their in-app browser. */
  readonly isMobile?: boolean;
  readonly pageUrl?: string | null;
  /** Name of the wallet whose connection is pending, or null. */
  readonly connecting?: string | null;
  /** Controlled dialog state. Left out, the view keeps its own (tests, stories). */
  readonly open?: boolean;
  readonly onOpenChange?: (open: boolean) => void;
  readonly onConnect: (walletName: string) => void;
  readonly onDisconnect: () => void;
};

function Monogram({ name }: { readonly name: string }): React.JSX.Element {
  return (
    <span
      aria-hidden="true"
      className="inline-flex size-7 shrink-0 items-center justify-center border border-rule text-meta text-ink-2"
    >
      {name.slice(0, 1).toUpperCase()}
    </span>
  );
}

function WalletMark({ name, icon }: { readonly name: string; readonly icon: string }): React.JSX.Element {
  if (!icon) return <Monogram name={name} />;
  // Wallet Standard icons are data: URIs the wallet supplies; next/image has nothing to optimise here.
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={icon} alt="" width={28} height={28} className="size-7 shrink-0" />;
}

function statusLabel(option: WalletPickerOption, connecting: string | null): string {
  if (option.kind === "installed") return connecting === option.name ? "Connecting…" : "Detected";
  return option.kind === "open-in" ? "Open in app" : "Install";
}

export function ConnectButtonView({
  wallets,
  address,
  error = null,
  testNetworkOnly = false,
  isMobile = false,
  pageUrl = null,
  connecting = null,
  open: openProp,
  onOpenChange,
  onConnect,
  onDisconnect,
}: ViewProps): React.JSX.Element {
  const [internalOpen, setInternalOpen] = useState(false);
  const open = openProp ?? internalOpen;
  function setOpen(next: boolean): void {
    setInternalOpen(next);
    onOpenChange?.(next);
  }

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

  const options = buildWalletOptions(wallets, { isMobile, pageUrl });
  const hasDetected = wallets.length > 0;
  const isConnecting = connecting !== null;

  return (
    // A quiet second action beside "Show my year": one primary button on the landing, the wallet picker one tap away.
    <div data-slot="wallet-status" className="inline-flex flex-col text-meta text-ink-2">
      <button type="button" data-slot="connect-wallet" className={WORD} onClick={() => setOpen(true)}>
        Connect wallet
      </button>
      <span className="-mt-2">Phantom, Solflare, Backpack and more</span>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Connect a wallet</DialogTitle>
            <DialogDescription>
              Connecting only shares your public address. Nothing is signed and nothing moves.
            </DialogDescription>
          </DialogHeader>
          {hasDetected ? null : (
            <p className="text-body text-foreground">
              No wallet found in this browser. You can still paste any address.
            </p>
          )}
          {error !== null ? (
            <p role="alert" className="text-meta">
              {error}
            </p>
          ) : null}
          <ul className="flex flex-col border-t border-rule">
            {options.map((option) => {
              const label = statusLabel(option, connecting);
              if (option.kind === "installed") {
                const isThis = connecting === option.name;
                return (
                  <li key={`installed-${option.name}`}>
                    <button
                      type="button"
                      className={ROW}
                      disabled={isConnecting}
                      aria-busy={isThis ? true : undefined}
                      onClick={() => onConnect(option.name)}
                    >
                      <WalletMark name={option.name} icon={option.icon} />
                      <span className="flex-1">{option.name}</span>
                      <span className="text-meta text-ink-2">{label}</span>
                    </button>
                  </li>
                );
              }
              return (
                <li key={`${option.kind}-${option.name}`}>
                  <a href={option.href} target="_blank" rel="noopener noreferrer" className={ROW}>
                    <Monogram name={option.name} />
                    <span className="flex-1">{option.name}</span>
                    <span className="text-meta text-ink-2">{label}</span>
                  </a>
                </li>
              );
            })}
          </ul>
        </DialogContent>
      </Dialog>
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
  const [open, setOpen] = useState(false);
  const [connecting, setConnecting] = useState<string | null>(null);
  // useSyncExternalStore keeps server and first client render equal (null) and reads the browser after hydration.
  const pageUrl = useSyncExternalStore(subscribeNever, readPageUrl, readNoPageUrl);
  const isMobile = useSyncExternalStore(subscribeNever, readIsMobile, readNotMobile);

  // Navigate from the click, once per connect, never from an effect: an effect on `address` re-fires when
  // the landing page mounts again after Back and traps the user (ux-flows 1.7). A test-network wallet stays
  // on the page so the notice is visible; the "View your report" link is the way forward.
  async function handleConnect(walletName: string): Promise<void> {
    setConnecting(walletName);
    const account = await connect(walletName).finally(() => setConnecting(null));
    if (account === null || account === undefined) return;
    setOpen(false);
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
      connecting={connecting}
      open={open}
      onOpenChange={setOpen}
      onConnect={(name) => void handleConnect(name)}
      onDisconnect={() => void disconnect()}
    />
  );
}
