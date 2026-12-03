"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input, InputLabel, InputMessage } from "@/components/ui/input";
import { ConnectButton } from "@/components/wallet/ConnectButton";
import { routeForAddress } from "@/components/wallet/address-display";
import { EXAMPLE_WALLET_HREF } from "@/lib/slides/demo";
import { describeAddressError, parseWalletAddress } from "@/lib/solana/address";

export function LandingForm(): React.JSX.Element {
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
          {hasError ? (
            <InputMessage id={errorId} role="alert">
              {error}
            </InputMessage>
          ) : null}
        </div>
        <Button type="submit" className="mt-2 self-start">
          Show my year
        </Button>
        <Button asChild variant="secondary" className="min-h-11 self-start text-body normal-case">
          <Link href={EXAMPLE_WALLET_HREF}>See an example wallet</Link>
        </Button>
      </form>
      <ConnectButton />
    </div>
  );
}
