"use client";

import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input, InputLabel, InputMessage } from "@/components/ui/input";
import { shortAddress } from "@/lib/slides/view-model";
import { describeAddressError, parseWalletAddress } from "@/lib/solana/address";
import { lookupName, type NameLookup } from "@/lib/solana/sns-lookup";
import { looksLikeSnsName } from "@/lib/solana/sns-name";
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

/** What one field holds once read: a wallet, a legacy `.sol` name now filled in as its wallet, or a problem to show. */
export type FieldOutcome =
  | { readonly kind: "address"; readonly address: string }
  | { readonly kind: "moved"; readonly address: string; readonly note: string }
  | { readonly kind: "problem"; readonly message: string };

/** A pasted address, read on the spot (no lookup). */
export function addressOutcome(raw: string): FieldOutcome {
  const parsed = parseWalletAddress(raw);
  if (!parsed.ok) return { kind: "problem", message: describeAddressError(parsed.reason) };
  return { kind: "address", address: parsed.address };
}

/**
 * A field read the way the landing reads it (PR #30's resolver, `/api/sns/resolve`): `name.sns` opens its wallet; a
 * legacy `.sol` is looked up as its `.sns` twin, so the field is filled with that wallet and a second press confirms it.
 */
export async function resolveField(
  raw: string,
  lookup: (input: string) => Promise<NameLookup> = lookupName,
): Promise<FieldOutcome> {
  if (!looksLikeSnsName(raw)) return addressOutcome(raw);
  const found = await lookup(raw.trim().toLowerCase());
  if (found.kind === "problem") return { kind: "problem", message: found.message };
  if (!found.moved) return { kind: "address", address: found.address };
  const note = `SNS moved .sol names to .sns in 2026. ${found.name} is ${shortAddress(found.address)}. Press Start the duel again to use it.`;
  return { kind: "moved", address: found.address, note };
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
  const [note, setNote] = useState<string | null>(null);
  const [resolving, setResolving] = useState(false);

  function finish(oa: FieldOutcome, ob: FieldOutcome): void {
    if (oa.kind === "problem") {
      setError(`Your wallet: ${oa.message}`);
      return;
    }
    if (ob.kind === "problem") {
      setError(`Opponent: ${ob.message}`);
      return;
    }
    const isMoved = oa.kind === "moved" || ob.kind === "moved";
    if (isMoved) {
      if (oa.kind === "moved") setA(oa.address);
      if (ob.kind === "moved") setB(ob.address);
      setNote([oa, ob].flatMap((o) => (o.kind === "moved" ? [o.note] : [])).join(" "));
      return;
    }
    if (oa.address === ob.address) {
      setError("That is the same wallet twice. Pick another opponent.");
      return;
    }
    router.push(versusPath(oa.address, ob.address));
  }

  async function startNamed(rawA: string, rawB: string): Promise<void> {
    setResolving(true);
    const [oa, ob] = await Promise.all([resolveField(rawA), resolveField(rawB)]);
    setResolving(false);
    finish(oa, ob);
  }

  /** Addresses start at once; a field holding a name is looked up first. */
  function start(rawA: string, rawB: string): void {
    if (resolving) return;
    setError(null);
    setNote(null);
    const hasName = looksLikeSnsName(rawA) || looksLikeSnsName(rawB);
    if (hasName) {
      void startNamed(rawA, rawB);
      return;
    }
    finish(addressOutcome(rawA), addressOutcome(rawB));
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
      setNote(null);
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
      <Input id={idA} value={a} onChange={(e) => {
          setA(e.target.value);
          setNote(null);
        }} placeholder="Paste an address or name.sns" {...fieldProps} />
      <InputLabel htmlFor={idB}>Opponent</InputLabel>
      <Input id={idB} value={b} onChange={(e) => {
          setB(e.target.value);
          setNote(null);
        }} placeholder="A friend's wallet" {...fieldProps} />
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
        {note !== null && !hasError ? (
          <p data-slot="versus-name-note" role="status" className="text-text-2">
            {note}
          </p>
        ) : null}
      </div>
      <Button type="submit" disabled={resolving}>
        {resolving ? "Looking up the name…" : "Start the duel"}
      </Button>
    </form>
  );
}
