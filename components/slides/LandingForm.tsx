"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useState, useTransition } from "react";
import { DemoChips } from "@/components/landing/DemoChips";
import type { DemoPick } from "@/components/landing/demo-wallets";
import { Button } from "@/components/ui/button";
import { Input, InputLabel, InputMessage } from "@/components/ui/input";
import { ConnectButton } from "@/components/wallet/ConnectButton";
import { routeForAddress } from "@/components/wallet/address-display";
import { describeAddressError, parseWalletAddress } from "@/lib/solana/address";
import { describeMovedName, lookupName } from "@/lib/solana/sns-lookup";
import { looksLikeSnsName } from "@/lib/solana/sns-name";

/** Where a first-time reader gets an address and what one looks like. Same room the error line takes. */
const ADDRESS_HINT = "Copy your public address from Phantom, Solflare or any wallet app: 32–44 letters and numbers.";
const OPENING = "Opening your report…";

/** A typed `.sol` that answered as its `.sns` twin: said once, opened on the next press. */
interface MovedName {
  readonly typed: string;
  readonly address: string;
  readonly message: string;
}

function hintText(input: { readonly isOpening: boolean; readonly resolving: string | null; readonly moved: MovedName | null }): string {
  if (input.isOpening) return OPENING;
  if (input.resolving !== null) return `Looking up ${input.resolving}…`;
  if (input.moved !== null) return input.moved.message;
  return ADDRESS_HINT;
}

export function LandingForm({
  demoPool,
}: {
  /** The served demo pool (server side, `servedDemoPool`): "Surprise me" and the featured chips. */
  readonly demoPool: readonly DemoPick[];
}): React.JSX.Element {
  const router = useRouter();
  const inputId = useId();
  const errorId = useId();
  const hintId = useId();
  const [value, setValue] = useState("");
  const [isOpening, startOpening] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [resolving, setResolving] = useState<string | null>(null);
  const [moved, setMoved] = useState<MovedName | null>(null);

  // "Try another wallet" at the end of the deck links to /?focus=address: land with the field ready to paste into.
  // Read from the location so the page stays static (useSearchParams would need a Suspense boundary). No address is
  // ever put in the URL.
  useEffect(() => {
    const wantsFocus = new URLSearchParams(window.location.search).get("focus") === "address";
    if (wantsFocus) document.getElementById(inputId)?.focus();
  }, [inputId]);

  function open(address: string): void {
    const route = routeForAddress(address);
    if (route === null) return;
    setError(null);
    startOpening(() => router.push(route));
  }

  // A name (toly.sns, or a legacy toly.sol) is looked up on the server, then opens like a pasted address.
  async function openName(): Promise<void> {
    const typed = value.trim().toLowerCase();
    const isConfirmingMove = moved !== null && moved.typed === typed;
    if (isConfirmingMove) {
      open(moved.address);
      return;
    }
    setError(null);
    setMoved(null);
    setResolving(typed);
    const result = await lookupName(typed);
    setResolving(null);
    if (result.kind === "problem") {
      setError(result.message);
      return;
    }
    if (result.moved) {
      setMoved({ typed, address: result.address, message: describeMovedName(result) });
      return;
    }
    open(result.address);
  }

  function onSubmit(event: React.FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    if (resolving !== null) return;
    if (looksLikeSnsName(value)) {
      void openName();
      return;
    }
    const parsed = parseWalletAddress(value);
    if (!parsed.ok) {
      setError(describeAddressError(parsed.reason));
      return;
    }
    open(parsed.address);
  }

  const hasError = error !== null;
  const hint = hintText({ isOpening, resolving, moved });
  const isBusy = isOpening || resolving !== null;
  return (
    <div data-slot="landing-form-stack" className="flex w-full flex-col gap-3">
      <form onSubmit={onSubmit} noValidate className="flex w-full flex-col gap-2">
        <InputLabel htmlFor={inputId}>Solana wallet</InputLabel>
        <div>
          <div data-slot="address-entry" data-pending={isBusy} className="relative">
            <Input
              id={inputId}
              value={value}
              onChange={(event) => {
                setValue(event.target.value);
                setMoved(null);
              }}
              placeholder="Paste any address or name.sns"
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              aria-invalid={hasError}
              aria-describedby={hasError ? errorId : hintId}
            />
          </div>
          {/* Room for a two-line message is held from the first frame, so an error moves nothing below it. The space is
              never blank: a reader new to crypto asks where the address comes from and what it looks like, and that hint
              takes the same room an error would (UIUX-04). */}
          <div data-slot="input-message-space" className="min-h-[calc(0.5rem+2lh)] text-meta">
            {hasError ? (
              <InputMessage id={errorId} role="alert">
                {error}
              </InputMessage>
            ) : (
              <InputMessage id={hintId}>{hint}</InputMessage>
            )}
            <span role="status" className="sr-only">{isBusy ? hint : ""}</span>
          </div>
        </div>
        {/* The connect control sits in the submit row so it stays above the fold at 375x667. Its buttons are type="button". */}
        <div data-slot="landing-actions" className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <Button type="submit">Show my year</Button>
          <ConnectButton />
        </div>
      </form>
      <DemoChips pool={demoPool} />
    </div>
  );
}
