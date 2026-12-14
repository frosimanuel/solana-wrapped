"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import "./card-motion.css";
import { useScreenActive, useSettled } from "@/components/stage/use-settle";
import { BEATS, EASE } from "@/lib/motion/beats";
import { atStyle } from "@/lib/motion/delays";
import { cn } from "@/lib/utils";

export interface EndRowProps {
  readonly onWatchAgain: () => void;
  readonly watchAgainRef?: React.Ref<HTMLButtonElement>;
  /** Opens Method. Optional: the footer band already carries a Method link, so the shell passes it only when it wants a second one here. */
  readonly onMethod?: () => void;
}

const navWord = "type-tag underline underline-offset-4 hover:no-underline disabled:no-underline disabled:opacity-40";
const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--ink)]";

/**
 * The last slide's way forward: Replay, Try another wallet and, when the shell asks, Method (cube's Dec 3 ask: the deck ends with a way to test again). It stages in at 2,200 ms for
 * 200 ms (motion.md section 6, slide 7) and is final when the screen is settled. Both actions stay real buttons and
 * links the whole time, so a keyboard user never waits for the fade.
 */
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

export function EndRow({ onWatchAgain, watchAgainRef, onMethod }: EndRowProps): React.JSX.Element {
  // The server render and the first client render agree on "/vs"; the browser's path is read after hydration.
  const challenge = useSyncExternalStore(subscribeNever, readChallengeHref, readNoChallengeHref);
  const isSettled = useSettled();
  const isActive = useScreenActive();
  return (
    <div
      data-testid="end-actions"
      data-run={isActive ? "true" : "false"}
      data-settled={isSettled ? "true" : "false"}
      className="card-stage flex items-center justify-between gap-6 border-t-2 border-[color:color-mix(in_srgb,var(--ink)_20%,transparent)]"
      style={{ ...atStyle(BEATS.card.endRowStartMs, BEATS.card.endRowFadeMs), "--card-ease": EASE.out } as React.CSSProperties}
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
