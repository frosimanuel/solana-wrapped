"use client";

import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input, InputLabel, InputMessage } from "@/components/ui/input";
import { describeAddressError, parseWalletAddress } from "@/lib/solana/address";
import { versusPath } from "@/lib/versus/compare";

export interface VersusFormProps {
  /** Prefilled first wallet (from "Rematch someone else" or a deck), if any. */
  readonly initialA?: string;
  /** Two served sample wallets for a one-tap match, if the server has them. */
  readonly samplePair?: readonly [string, string] | null;
}

/** Two address fields and a start button. Nothing is fetched here: the match page runs both reports. */
export function VersusForm({ initialA = "", samplePair = null }: VersusFormProps): React.JSX.Element {
  const router = useRouter();
  const idA = useId();
  const idB = useId();
  const errorId = useId();
  const [a, setA] = useState(initialA);
  const [b, setB] = useState("");
  const [error, setError] = useState<string | null>(null);

  function onSubmit(event: React.FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    const pa = parseWalletAddress(a);
    const pb = parseWalletAddress(b);
    if (!pa.ok) {
      setError(`You: ${describeAddressError(pa.reason)}`);
      return;
    }
    if (!pb.ok) {
      setError(`Your friend: ${describeAddressError(pb.reason)}`);
      return;
    }
    if (pa.address === pb.address) {
      setError("That is the same wallet twice. Paste a friend's address.");
      return;
    }
    setError(null);
    router.push(versusPath(pa.address, pb.address));
  }

  const hasError = error !== null;
  const fieldProps = {
    autoComplete: "off",
    autoCapitalize: "off",
    spellCheck: false,
    "aria-invalid": hasError,
    "aria-describedby": hasError ? errorId : undefined,
  } as const;
  return (
    <form onSubmit={onSubmit} noValidate className="flex w-full max-w-[480px] flex-col gap-3">
      <InputLabel htmlFor={idA}>Your wallet</InputLabel>
      <Input id={idA} value={a} onChange={(e) => setA(e.target.value)} placeholder="Paste your address" {...fieldProps} />
      <InputLabel htmlFor={idB}>Your friend&apos;s wallet</InputLabel>
      <Input id={idB} value={b} onChange={(e) => setB(e.target.value)} placeholder="Paste their address" {...fieldProps} />
      <div className="min-h-[calc(0.5rem+2lh)] text-meta">
        {hasError ? (
          <InputMessage id={errorId} role="alert">
            {error}
          </InputMessage>
        ) : null}
      </div>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <Button type="submit">Start the match</Button>
        {samplePair !== null ? (
          <button
            type="button"
            className="type-tag underline underline-offset-4"
            onClick={() => router.push(versusPath(samplePair[0], samplePair[1]))}
          >
            Watch a sample match
          </button>
        ) : null}
      </div>
    </form>
  );
}
