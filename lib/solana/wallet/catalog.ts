import { phantomBrowseUrl, solflareBrowseUrl } from "./deeplinks";

export type CatalogWallet = {
  readonly id: string;
  readonly name: string;
  readonly installUrl: string;
  /** In-app browser deeplink. Only for wallets whose docs publish one (Phantom, Solflare). */
  readonly browseUrl?: (pageUrl: string, refOrigin: string) => string;
};

export const WALLET_CATALOG: readonly CatalogWallet[] = [
  { id: "phantom", name: "Phantom", installUrl: "https://phantom.com", browseUrl: phantomBrowseUrl },
  { id: "solflare", name: "Solflare", installUrl: "https://solflare.com", browseUrl: solflareBrowseUrl },
  { id: "backpack", name: "Backpack", installUrl: "https://backpack.app" },
  { id: "glow", name: "Glow", installUrl: "https://glow.app" },
  { id: "nightly", name: "Nightly", installUrl: "https://nightly.app" },
];

export type DetectedWallet = { readonly name: string; readonly icon: string };

export type WalletPickerOption =
  | { readonly kind: "installed"; readonly name: string; readonly icon: string }
  | { readonly kind: "open-in"; readonly name: string; readonly href: string }
  | { readonly kind: "install"; readonly name: string; readonly href: string };

export type WalletOptionsContext = { readonly isMobile: boolean; readonly pageUrl: string | null };

function sameName(a: string, b: string): boolean {
  return a.trim().toLowerCase() === b.trim().toLowerCase();
}

/** Detected wallets first (registry order), then every catalog wallet that is not detected. */
export function buildWalletOptions(
  detected: readonly DetectedWallet[],
  { isMobile, pageUrl }: WalletOptionsContext,
): readonly WalletPickerOption[] {
  const installed: WalletPickerOption[] = detected.map((wallet) => ({
    kind: "installed",
    name: wallet.name,
    icon: wallet.icon,
  }));
  const missing: WalletPickerOption[] = [];
  for (const entry of WALLET_CATALOG) {
    if (detected.some((wallet) => sameName(wallet.name, entry.name))) continue;
    const canDeeplink = isMobile && pageUrl !== null && entry.browseUrl !== undefined;
    if (canDeeplink) {
      missing.push({ kind: "open-in", name: entry.name, href: entry.browseUrl(pageUrl, new URL(pageUrl).origin) });
    } else {
      missing.push({ kind: "install", name: entry.name, href: entry.installUrl });
    }
  }
  return [...installed, ...missing];
}
