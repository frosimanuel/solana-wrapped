"use client";

import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input, InputLabel, InputMessage } from "@/components/ui/input";
import { shortAddress } from "@/lib/slides/view-model";
import { describeAddressError, parseWalletAddress } from "@/lib/solana/address";
import { versusPath } from "@/lib/versus/compare";

/** One served baked wallet a judge can pick as an opponent. Plain data from the server (`servedDemoPool`). */
export interface OpponentPick {
  readonly address: string;
  /** The persona title the wallet's baked deck shows, or null when it names none. */
  readonly title: string | null;
}

export interface VersusFormProps {
  /** Prefilled first wallet (from "Try another opponent" or a deck's "Challenge a friend"), if any. */
  readonly initialA?: string;
  /** The served demo pool, in pool order. Only wallets with a committed report, so a chip never starts a paid job. */
  readonly pool?: readonly OpponentPick[];
}

/** The chips to show: every pool wallet except the one already in field A. */
export function opponentChips(pool: readonly OpponentPick[], fieldA: string): readonly OpponentPick[] {
  const a = fieldA.trim();
  return pool.filter((pick) => pick.address !== a);
}

/** A chip's label: the persona title from its baked report, else its short address. Never an invented name. */
export function chipLabel(pick: OpponentPick): string {
  return pick.title ?? shortAddress(pick.address);
}

/** Two address fields, opponent chips and a start button. Nothing is fetched here: the duel page runs both reports. */
export function VersusForm({ initialA = "", pool = [] }: VersusFormProps): React.JSX.Element {
  const router = useRouter();
  const idA = useId();
  const idB = useId();
  const errorId = useId();
  const [a, setA] = useState(initialA);
  const [b, setB] = useState("");
  const [error, setError] = useState<string | null>(null);

  function start(rawA: string, rawB: string): void {
    const pa = parseWalletAddress(rawA);
    const pb = parseWalletAddress(rawB);
    if (!pa.ok) {
      setError(`Your wallet: ${describeAddressError(pa.reason)}`);
      return;
    }
    if (!pb.ok) {
      setError(`Opponent: ${describeAddressError(pb.reason)}`);
      return;
    }
    if (pa.address === pb.address) {
      setError("That is the same wallet twice. Pick another opponent.");
      return;
    }
    setError(null);
    router.push(versusPath(pa.address, pb.address));
  }

  function onSubmit(event: React.FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    start(a, b);
  }

  /** An empty field A takes the chip first; with A filled, the chip becomes the opponent and the duel starts. */
  function onChip(address: string): void {
    if (a.trim() === "") {
      setA(address);
      setError(null);
      return;
    }
    setB(address);
    start(a, address);
  }

  const hasError = error !== null;
  const chips = opponentChips(pool, a);
  const fillsA = a.trim() === "";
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
      <InputLabel htmlFor={idB}>Opponent</InputLabel>
      <Input id={idB} value={b} onChange={(e) => setB(e.target.value)} placeholder="A friend's wallet" {...fieldProps} />
      {chips.length > 0 ? (
        <div data-slot="versus-opponents" className="flex flex-col gap-2 pt-1">
          <p className="text-meta text-text-2">{fillsA ? "Or start from a sample wallet:" : "Or pick an opponent:"}</p>
          <ul className="flex flex-wrap gap-2">
            {chips.map((pick) => (
              <li key={pick.address}>
                <button
                  type="button"
                  data-slot="versus-opponent-chip"
                  data-address={pick.address}
                  onClick={() => onChip(pick.address)}
                  className="type-tag inline-flex min-h-11 items-center border border-line px-3 hover:border-[color:var(--ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--ink)]"
                >
                  {chipLabel(pick)}
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      <div className="min-h-[calc(0.5rem+2lh)] text-meta">
        {hasError ? (
          <InputMessage id={errorId} role="alert">
            {error}
          </InputMessage>
        ) : null}
      </div>
      <Button type="submit">Start the duel</Button>
    </form>
  );
}
