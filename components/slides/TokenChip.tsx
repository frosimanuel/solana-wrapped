"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

/** Hue 0 to 359 from a hash of the mint. Kept as the stable seed for a token; the palette has no hues, so nothing paints it. */
export function fallbackHue(mint: string): number {
  let h = 2166136261;
  for (let i = 0; i < mint.length; i += 1) {
    h ^= mint.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h % 360;
}

export function fallbackLetters(symbol: string): string {
  const trimmed = symbol.trim();
  if (trimmed === "") return "?";
  return trimmed.slice(0, 2).toUpperCase();
}

export interface TokenChipProps {
  readonly symbol: string;
  readonly mint?: string;
  readonly logoUrl?: string | null;
  readonly dead?: boolean;
  readonly className?: string;
}

const LOGO_SIZE = 32;

/**
 * A small trading card (direction sections 3 and 5): an ink face with field-colored text, the logo (or a monogram on an
 * accent block, the only text allowed on an accent) in an accent frame, and a hard 3 px accent offset like the tilt slab.
 * Colors come from the stage's field variables, so it reads on every screen. Dead is a word in tag style, not a badge.
 * Props are unchanged from the old chip: other screens import it as is.
 */
export function TokenChip({ symbol, logoUrl, dead = false, className }: TokenChipProps): React.JSX.Element {
  const [failed, setFailed] = useState(false);
  const showLogo = typeof logoUrl === "string" && logoUrl !== "" && !failed;
  return (
    <span
      className={cn(
        "inline-flex max-w-full items-center gap-2 rounded-[10px] bg-[var(--ink)] py-1 pr-3 pl-1 text-body font-extrabold tracking-[-0.02em] text-[var(--field)] shadow-[3px_3px_0_var(--accent)]",
        className,
      )}
    >
      {showLogo ? (
        // eslint-disable-next-line @next/next/no-img-element -- remote token logos, explicit size, falls back on error
        <img
          src={logoUrl}
          alt=""
          width={LOGO_SIZE}
          height={LOGO_SIZE}
          className="size-8 shrink-0 rounded-[7px] border-2 border-[var(--accent)] object-cover"
          onError={() => setFailed(true)}
        />
      ) : (
        <span
          aria-hidden="true"
          className="inline-flex size-8 shrink-0 items-center justify-center rounded-[7px] bg-[var(--accent)] text-label leading-none font-bold text-[var(--on-accent)]"
        >
          {fallbackLetters(symbol)}
        </span>
      )}
      <span className="truncate">{symbol}</span>
      {dead ? <span className="type-tag opacity-80">Dead</span> : null}
    </span>
  );
}
