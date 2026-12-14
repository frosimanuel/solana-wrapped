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
    // A click during the reveal must not follow the fallback href to the first wallet; the pending push opens the pick.
    if (picked !== null) return;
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
    timer.current = window.setTimeout(() => router.push(href), SURPRISE_REVEAL_MS);
  }

  const tag = picked === null ? "Surprise me" : (picked.title ?? "Picked");
  // The idle line must stay on one line in a 375px half-width cell (shorter than "You vs a friend"), or the 2x2 block
  // grows a row and the landing scrolls at 375x667 and 1280x800.
  const sub = picked === null ? `${pool.length} real wallets` : (picked.line ?? shortenAddress(picked.address));

  return (
    <Link
      href={`/w/${(picked ?? first).address}`}
      onClick={onClick}
      data-slot="demo-surprise"
      data-picked={picked?.address}
      className="type-footer flex min-h-11 w-full flex-col justify-between border-2 border-primary bg-primary px-3 py-1.5 text-primary-foreground hover:underline hover:underline-offset-4"
    >
      <span className="type-tag">{tag}</span>
      <span aria-live="polite">{sub}</span>
    </Link>
  );
}
