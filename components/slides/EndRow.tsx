"use client";

import Link from "next/link";
import { useEffect, useSyncExternalStore } from "react";
import { cn } from "@/lib/utils";

export interface EndRowProps {
  readonly onWatchAgain: () => void;
  readonly watchAgainRef?: React.Ref<HTMLButtonElement>;
  /** Opens Method. Optional: the footer band already carries a Method link, so the shell passes it only when it wants a second one here. */
  readonly onMethod?: () => void;
}

const navWord = "type-tag underline underline-offset-4 hover:no-underline disabled:no-underline disabled:opacity-40";
const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--ink)]";

/** The head-to-head start page, with this deck's wallet already in the first field when the URL names one. */
export function challengeHref(pathname: string | null): string {
  const match = /^\/w\/([1-9A-HJ-NP-Za-km-z]{32,44})$/.exec(pathname ?? "");
  return match?.[1] === undefined ? "/vs" : `/vs?a=${match[1]}`;
}

function subscribeNever(): () => void {
  return () => undefined;
}
function readChallengeHref(): string {
  return challengeHref(window.location.pathname);
}
function readNoChallengeHref(): string {
  return "/vs";
}

/**
 * Wave 2 share-loop: the card screen's "More" hosts the end row (Replay, Try another wallet), so the three share actions
 * and the card fit one phone screen. The shell still renders <EndRow> in its footer (its contract is untouched): the row
 * publishes its Replay here, and steps aside while a card hosts it. With no card host (any other last slide, the shell's
 * own tests) the row renders as before.
 */
export interface EndHandoff {
  readonly onWatchAgain: () => void;
  readonly watchAgainRef?: React.Ref<HTMLButtonElement>;
}

let handoff: EndHandoff | null = null;
let hosts = 0;
const listeners = new Set<() => void>();

function emit(): void {
  for (const listener of listeners) listener();
}
function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
function readHandoff(): EndHandoff | null {
  return handoff;
}
function readNoHandoff(): EndHandoff | null {
  return null;
}
function readIsHosted(): boolean {
  return hosts > 0;
}
function readNotHosted(): boolean {
  return false;
}

/** The end row's Replay as the shell gave it, or null when no end row is on screen. */
export function useEndHandoff(): EndHandoff | null {
  return useSyncExternalStore(subscribe, readHandoff, readNoHandoff);
}

/** A card screen that shows Replay and Try another wallet itself calls this while mounted; the footer row then steps aside. */
export function useHostEndRow(): void {
  useEffect(() => {
    hosts += 1;
    emit();
    return () => {
      hosts -= 1;
      emit();
    };
  }, []);
}

export function EndRow({ onWatchAgain, watchAgainRef, onMethod }: EndRowProps): React.JSX.Element | null {
  // The server render and the first client render agree on "/vs"; the browser's path is read after hydration.
  const challenge = useSyncExternalStore(subscribeNever, readChallengeHref, readNoChallengeHref);
  const isHosted = useSyncExternalStore(subscribe, readIsHosted, readNotHosted);
  useEffect(() => {
    handoff = { onWatchAgain, watchAgainRef };
    emit();
    return () => {
      handoff = null;
      emit();
    };
  }, [onWatchAgain, watchAgainRef]);
  if (isHosted) return null;
  return (
    <div
      data-testid="end-actions"
      className="flex items-center justify-between gap-6 border-t-2 border-[color:color-mix(in_srgb,var(--ink)_20%,transparent)]"
    >
      <button
        ref={watchAgainRef}
        type="button"
        onClick={onWatchAgain}
        className={cn(navWord, "inline-flex h-11 items-center", focusRing)}
      >
        Replay
      </button>
      <Link href="/?focus=address" className={cn(navWord, "inline-flex h-11 items-center", focusRing)}>
        Try another wallet
      </Link>
      <Link href={challenge} className={cn(navWord, "inline-flex h-11 items-center", focusRing)}>
        Challenge a friend
      </Link>
      {onMethod === undefined ? null : (
        <button type="button" onClick={onMethod} className={cn(navWord, "inline-flex h-11 items-center", focusRing)}>
          Method
        </button>
      )}
    </div>
  );
}
