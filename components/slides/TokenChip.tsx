"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

/** Hue 0 to 359 from a hash of the mint, so the same token always gets the same fallback color. */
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

const LOGO_SIZE = 28;

export function TokenChip({ symbol, mint, logoUrl, dead = false, className }: TokenChipProps): React.JSX.Element {
  const [failed, setFailed] = useState(false);
  const showLogo = typeof logoUrl === "string" && logoUrl !== "" && !failed;
  const hue = fallbackHue(mint ?? symbol);
  return (
    <span className={cn("inline-flex items-center gap-2 rounded-chip bg-surface-2 py-1 pr-3 pl-1 text-md", className)}>
      {showLogo ? (
        // eslint-disable-next-line @next/next/no-img-element -- remote token logos, explicit size, falls back on error
        <img src={logoUrl} alt="" width={LOGO_SIZE} height={LOGO_SIZE} className="size-7 rounded-full" onError={() => setFailed(true)} />
      ) : (
        <span
          aria-hidden="true"
          className="inline-flex size-7 items-center justify-center rounded-full text-xs font-semibold text-text"
          style={{ backgroundColor: `hsl(${hue} 30% 28%)` }}
        >
          {fallbackLetters(symbol)}
        </span>
      )}
      <span className="font-semibold">{symbol}</span>
      {dead ? <span className="rounded-chip border border-grave px-2 text-xs text-grave">Dead</span> : null}
    </span>
  );
}
