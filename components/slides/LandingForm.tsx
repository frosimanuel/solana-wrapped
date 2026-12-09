"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useState } from "react";
import { DemoChips } from "@/components/landing/DemoChips";
import { Button } from "@/components/ui/button";
import { Input, InputLabel, InputMessage } from "@/components/ui/input";
import { ConnectButton } from "@/components/wallet/ConnectButton";
import { routeForAddress } from "@/components/wallet/address-display";
import { describeAddressError, parseWalletAddress } from "@/lib/solana/address";

export function LandingForm({
  demoWallets,
  demoLabels,
}: {
  readonly demoWallets: readonly string[];
  /** Persona title per sample address (server side). Optional: no entry, no label. */
  readonly demoLabels?: Readonly<Record<string, string>>;
}): React.JSX.Element {
  const router = useRouter();
  const inputId = useId();
  const errorId = useId();
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);

  // "Try another wallet" at the end of the deck links to /?focus=address: land with the field ready to paste into.
  // Read from the location so the page stays static (useSearchParams would need a Suspense boundary). No address is
  // ever put in the URL.
  useEffect(() => {
    const wantsFocus = new URLSearchParams(window.location.search).get("focus") === "address";
    if (wantsFocus) document.getElementById(inputId)?.focus();
  }, [inputId]);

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
    <div className="flex w-full flex-col gap-4">
      <form onSubmit={onSubmit} noValidate className="flex w-full flex-col gap-2">
        <InputLabel htmlFor={inputId}>Solana wallet</InputLabel>
        <div>
          <Input
            id={inputId}
            value={value}
            onChange={(event) => setValue(event.target.value)}
            placeholder="Paste any address"
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            aria-invalid={hasError}
            aria-describedby={hasError ? errorId : undefined}
          />
          {/* Room for a two-line message is held from the first frame, so an error moves nothing below it. */}
          <div data-slot="input-message-space" className="min-h-[calc(0.5rem+2lh)] text-meta">
            {hasError ? (
              <InputMessage id={errorId} role="alert">
                {error}
              </InputMessage>
            ) : null}
          </div>
        </div>
        {/* The connect control sits in the submit row so it stays above the fold at 375x667. Its buttons are type="button". */}
        <div data-slot="landing-actions" className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <Button type="submit">Show my year</Button>
          <ConnectButton />
        </div>
      </form>
      <DemoChips wallets={demoWallets} labels={demoLabels} />
    </div>
  );
}
