"use client";

import "./card-motion.css";
import { useScreenActive, useSettled } from "@/components/stage/use-settle";
import { BEATS, EASE } from "@/lib/motion/beats";
import { atStyle } from "@/lib/motion/delays";
import { cn } from "@/lib/utils";

/** The Share row after the turn: a 200 ms fade with `translateY(8px)` at 1,800 ms (motion.md section 6, slide 7). */
export function ShareReveal({ children, className }: { readonly children: React.ReactNode; readonly className?: string }): React.JSX.Element {
  const isSettled = useSettled();
  const isActive = useScreenActive();
  return (
    <div
      data-testid="share-reveal"
      data-run={isActive ? "true" : "false"}
      data-settled={isSettled ? "true" : "false"}
      className={cn("card-stage empty:hidden", className)}
      style={{ ...atStyle(BEATS.card.shareStartMs, BEATS.card.shareFadeMs), "--card-ease": EASE.out } as React.CSSProperties}
    >
      {children}
    </div>
  );
}
