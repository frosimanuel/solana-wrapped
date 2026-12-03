"use client";

import Link from "next/link";
import { cn } from "@/lib/utils";

export interface EndRowProps {
  readonly onWatchAgain: () => void;
  readonly watchAgainRef?: React.Ref<HTMLButtonElement>;
}

const navWord =
  "text-label font-semibold tracking-[0.08em] uppercase underline-offset-4 hover:underline disabled:text-text-2 disabled:no-underline disabled:opacity-40";
const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";

/** The last slide's way forward: Watch again, Try another wallet (lane 30, lane 31). Moved out of StoryShell unchanged. */
export function EndRow({ onWatchAgain, watchAgainRef }: EndRowProps): React.JSX.Element {
  return (
    <div data-testid="end-actions" className="flex items-center justify-between gap-6 border-t border-line">
      <button
        ref={watchAgainRef}
        type="button"
        onClick={onWatchAgain}
        className={cn(navWord, "inline-flex h-11 items-center", focusRing)}
      >
        Watch again
      </button>
      <Link href="/?focus=address" className={cn(navWord, "inline-flex h-11 items-center", focusRing)}>
        Try another wallet
      </Link>
    </div>
  );
}
