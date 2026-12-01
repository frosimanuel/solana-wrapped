"use client";

import { WalletProvider } from "@/components/wallet/WalletProvider";

export function Providers({ children }: { children: React.ReactNode }): React.JSX.Element {
  return <WalletProvider>{children}</WalletProvider>;
}
