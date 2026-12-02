"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { ConnectButton } from "@/components/wallet/ConnectButton";
import { routeForAddress } from "@/components/wallet/address-display";
import { EXAMPLE_WALLET_HREF } from "@/lib/slides/demo";
import { describeAddressError, parseWalletAddress } from "@/lib/solana/address";

const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";

export function LandingForm(): React.JSX.Element {
  const router = useRouter();
  const inputId = useId();
  const errorId = useId();
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);

  function onSubmit(event: React.FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    const parsed = parseWalletAddress(value);
    if (!parsed.ok) {
      setError(describeAddressError(parsed.reason));
      return;
    }
    const route = routeForAddress(parsed.address);
    if (route === null) return;
    setError(null);
    router.push(route);
  }

  const hasError = error !== null;
  return (
    <div className="flex w-full flex-col gap-6">
      <form onSubmit={onSubmit} noValidate className="flex w-full flex-col gap-3">
        <label htmlFor={inputId} className="text-sm font-semibold">
          Solana wallet
        </label>
        <input
          id={inputId}
          value={value}
          onChange={(event) => setValue(event.target.value)}
          placeholder="Paste a wallet address"
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          aria-invalid={hasError}
          aria-describedby={hasError ? errorId : undefined}
          className={`min-h-12 w-full rounded-tile border border-line bg-surface px-3 font-mono text-sm text-text placeholder:text-text-muted ${FOCUS}`}
        />
        {hasError ? (
          <p id={errorId} role="alert" className="text-sm text-loss">
            {error}
          </p>
        ) : null}
        <button type="submit" className={`min-h-12 rounded-button bg-text px-5 font-semibold text-bg ${FOCUS}`}>
          Show my year
        </button>
      </form>
      <ConnectButton />
      <p className="text-sm text-text-2">
        No wallet at hand?{" "}
        <Link href={EXAMPLE_WALLET_HREF} className={`text-text underline underline-offset-4 ${FOCUS}`}>
          See an example wallet
        </Link>
      </p>
    </div>
  );
}
