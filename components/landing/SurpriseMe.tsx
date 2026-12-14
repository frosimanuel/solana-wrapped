"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { shortenAddress } from "@/components/wallet/address-display";
import type { DemoPick } from "./demo-wallets";
import { SURPRISE_REVEAL_MS, SURPRISE_STORAGE_KEY, pickSurprise } from "./surprise";

function readPrevious(): string | null {
  try {
    return window.sessionStorage.getItem(SURPRISE_STORAGE_KEY);
  } catch {
    return null;
  }
}

function writePrevious(address: string): void {
  try {
    window.sessionStorage.setItem(SURPRISE_STORAGE_KEY, address);
  } catch {
    // A blocked store only means the next pick may repeat this one.
  }
}

function pickTitle(pick: DemoPick): string {
  return pick.title ?? "Picked";
}

function pickLine(pick: DemoPick): string {
  return pick.line ?? shortenAddress(pick.address);
}

/**
 * The landing's primary way in without a wallet (D-085): one random wallet from the served demo pool. Every pool wallet
 * has a baked report, so a pick opens with no provider call. The picked persona and its line show for a beat before the
 * deck opens. Without JavaScript it is a plain link to the first wallet in the pool.
 */
export function SurpriseMe({ pool }: { readonly pool: readonly DemoPick[] }): React.JSX.Element | null {
  const router = useRouter();
  const [picked, setPicked] = useState<DemoPick | null>(null);
  const timer = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
    };
  }, []);

  const first = pool[0];
  if (first === undefined) return null;

  function onClick(event: React.MouseEvent<HTMLAnchorElement>): void {
    const isModified = event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0;
    // A modified click opens the link's own href in a new tab: the first wallet, or the revealed pick once there is one.
    if (isModified) return;
    event.preventDefault();
    // A second activation opens the same wallet now, with only one navigation.
    if (picked !== null) {
      if (timer.current !== null) {
        window.clearTimeout(timer.current);
        timer.current = null;
        router.push(`/w/${picked.address}`);
      }
      return;
    }
    const address = pickSurprise(
      pool.map((p) => p.address),
      readPrevious(),
    );
    const pick = pool.find((p) => p.address === address);
    if (pick === undefined) return;
    writePrevious(pick.address);
    setPicked(pick);
    const href = `/w/${pick.address}`;
    router.prefetch(href);
    timer.current = window.setTimeout(() => {
      timer.current = null;
      router.push(href);
    }, SURPRISE_REVEAL_MS);
  }

  const tag = picked === null ? "Surprise me" : pickTitle(picked);
  const sub = picked === null ? `${pool.length} real wallets` : pickLine(picked);

  return (
    <Link
      href={`/w/${(picked ?? first).address}`}
      onClick={onClick}
      data-slot="demo-surprise"
      data-picked={picked?.address}
      className="type-footer relative grid min-h-11 w-full border-2 border-primary bg-primary px-3 py-1.5 text-primary-foreground hover:underline hover:underline-offset-4"
    >
      {/* The grid is sized by every possible label, so revealing a pick leaves the surrounding links in place. */}
      {pool.map((pick) => (
        <span
          key={pick.address}
          aria-hidden="true"
          className="surprise-size invisible col-start-1 row-start-1 flex flex-col gap-0.5"
        >
          <span className="type-tag" data-title={pickTitle(pick)} />
          <span data-line={pickLine(pick)} />
        </span>
      ))}
      <span aria-live="polite" aria-atomic="true" className="relative z-10 col-start-1 row-start-1 flex flex-col justify-center gap-0.5">
        <span className="type-tag">{tag}</span>
        <span>{sub}</span>
      </span>
    </Link>
  );
}
