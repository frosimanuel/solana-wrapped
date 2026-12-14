"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef } from "react";
import { Button } from "@/components/ui/button";
import { routeForAddress, shortenAddress } from "@/components/wallet/address-display";
import { canSurprise, chipsFor, pickPoolWallet } from "@/lib/demo/pool";

/**
 * The landing's demo entry: one tap on "Surprise me" for a random wallet from the pool, plus two named chips.
 *
 * Every pool wallet has a committed report, so a pick paints at once and spends nothing; the pool is the list the server
 * actually serves (the baked default, or `DEMO_WALLETS` when set), so a draw can never reach a paid live job (D-014,
 * D-035). The chips are labelled with each wallet's own archetype from its baked report, so the row reads as two
 * stories rather than two addresses; an unlabelled wallet shows its short address alone.
 */
export function DemoPool({
  pool,
  labels = {},
  random = Math.random,
}: {
  /** The served demo addresses, from the server, in pool order. */
  readonly pool: readonly string[];
  /** Persona title per served address (server side). No entry, no label. */
  readonly labels?: Readonly<Record<string, string>>;
  /** Injected for tests; the draw is otherwise uniform. */
  readonly random?: () => number;
}): React.JSX.Element | null {
  const router = useRouter();
  const lastPick = useRef<string | null>(null);
  if (pool.length === 0) return null;
  const chips = chipsFor(pool);

  function onSurprise(): void {
    const pick = pickPoolWallet(pool, random);
    if (pick === null) return;
    // A second tap on the same story would read as a broken button: draw again once when the pool has room.
    let chosen = pick;
    if (pool.length > 1 && chosen === lastPick.current) {
      chosen = pickPoolWallet(pool, random) ?? chosen;
    }
    lastPick.current = chosen;
    const route = routeForAddress(chosen);
    if (route !== null) router.push(route);
  }

  return (
    <div data-slot="demo-pool" className="flex w-full flex-col gap-2">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        {canSurprise(pool) ? (
          <Button type="button" variant="outline" onClick={onSurprise} data-slot="surprise">
            Surprise me
          </Button>
        ) : null}
        <p className="type-footer">
          One of {pool.length} real wallets, baked, so it opens at once.
        </p>
      </div>
      <p className="type-tag">Or open one of these</p>
      <ul className="grid grid-cols-2 gap-2">
        {chips.map((address) => {
          const label = labels[address];
          const ariaLabel =
            label === undefined ? `Example wallet ${shortenAddress(address)}` : `Example wallet ${shortenAddress(address)}, ${label}`;
          return (
            <li key={address} className="list-none">
              <Link
                href={`/w/${address}`}
                aria-label={ariaLabel}
                data-slot="demo-chip"
                className="type-footer flex min-h-11 w-full flex-col justify-between border-2 border-ink px-3 py-1.5 hover:underline hover:underline-offset-4"
              >
                {label === undefined ? null : (
                  <span data-slot="demo-chip-persona" className="type-tag">
                    {label}
                  </span>
                )}
                <span>{shortenAddress(address)}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
