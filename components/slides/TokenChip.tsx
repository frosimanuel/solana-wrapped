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

const LOGO_SIZE = 24;

/**
 * Plain type, not a pill (style.md bans pills and chips): the symbol in 800 weight, led by a square logo or, with no
 * logo, a solid ink monogram block. Dead is a word in label style, not a badge.
 */
export function TokenChip({ symbol, logoUrl, dead = false, className }: TokenChipProps): React.JSX.Element {
  const [failed, setFailed] = useState(false);
  const showLogo = typeof logoUrl === "string" && logoUrl !== "" && !failed;
  return (
    <span className={cn("inline-flex items-center gap-2 text-body font-extrabold tracking-[-0.02em]", className)}>
      {showLogo ? (
        // eslint-disable-next-line @next/next/no-img-element -- remote token logos, explicit size, falls back on error
        <img src={logoUrl} alt="" width={LOGO_SIZE} height={LOGO_SIZE} className="size-6 object-cover" onError={() => setFailed(true)} />
      ) : (
        <span aria-hidden="true" className="inline-flex size-6 items-center justify-center bg-foreground text-label leading-none font-semibold text-background">
          {fallbackLetters(symbol)}
        </span>
      )}
      <span>{symbol}</span>
      {dead ? <span className="text-label font-semibold tracking-[0.08em] text-text-2 uppercase">Dead</span> : null}
    </span>
  );
}
