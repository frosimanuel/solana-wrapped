"use client";

import { useEffect, useState } from "react";
import { useScreenActive, useSettled, useSettleSignal } from "@/components/stage/use-settle";
import { BEATS, EASE, SHARED } from "@/lib/motion/beats";

export interface HalvesProps {
  /** The figure underneath. It is already final in the DOM and never counts. */
  readonly children: React.ReactNode;
  /** Overrides the OS `prefers-reduced-motion` query (tests). */
  readonly reducedMotion?: boolean;
}

/** The seam starts at 0.6 and pulses up to 1 (motion.md 4.5). */
const SEAM_FROM = 0.6;

type Stage = "closed" | "opening" | "gone";

function osPrefersReducedMotion(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Open in halves (g-2, motion.md 4.5). Two flat panels cover the figure. After the hold they slide out, one to each
 * side, `translateX(-100%)` and `translateX(100%)`, and the figure underneath is already final. The seam between them
 * pulses opacity 0.6 to 1 once while they are shut. Settled, a seen screen and reduced motion render no panels.
 * Only `transform` and `opacity` move. The clock starts at mount, like the CSS delays of the rest of the slide (measured: waiting for `active` put the opening 450 ms late).
 */
export function Halves({ children, reducedMotion }: HalvesProps): React.JSX.Element {
  const settled = useSettled();
  const active = useScreenActive();
  const signal = useSettleSignal();
  const reduced = reducedMotion ?? osPrefersReducedMotion();
  const [baseSignal] = useState(signal);
  const skip = settled || signal > baseSignal || reduced;
  const [stage, setStage] = useState<Stage>("closed");
  const [seamLit, setSeamLit] = useState(false);
  const beats = BEATS.whatIf;
  const running = !skip && active;

  useEffect(() => {
    if (!running) return undefined;
    const lit = setTimeout(() => setSeamLit(true), 0);
    const open = setTimeout(() => setStage("opening"), beats.halvesOpenStartMs);
    const gone = setTimeout(() => setStage("gone"), beats.halvesOpenStartMs + beats.halvesMs);
    return (): void => {
      clearTimeout(lit);
      clearTimeout(open);
      clearTimeout(gone);
    };
  }, [running, beats.halvesOpenStartMs, beats.halvesMs]);

  if (skip || stage === "gone") return <div data-halves="gone">{children}</div>;

  const isOpening = stage === "opening";
  let seamOpacity = SEAM_FROM;
  if (seamLit) seamOpacity = 1;
  const transition = `transform ${beats.halvesMs}ms ${EASE.io}`;
  return (
    <div data-halves={stage} className="relative overflow-x-clip">
      {children}
      <span
        aria-hidden="true"
        data-halves-panel="left"
        className="absolute inset-y-0 left-0 w-1/2 bg-foreground"
        style={{ transform: isOpening ? "translateX(-100%)" : "translateX(0%)", transition }}
      />
      <span
        aria-hidden="true"
        data-halves-panel="right"
        className="absolute inset-y-0 right-0 w-1/2 bg-foreground"
        style={{ transform: isOpening ? "translateX(100%)" : "translateX(0%)", transition }}
      />
      {isOpening ? null : (
        <span
          aria-hidden="true"
          data-halves-seam=""
          className="absolute inset-y-0 left-1/2 w-0.5 -translate-x-1/2 bg-background"
          style={{ opacity: seamOpacity, transition: `opacity ${SHARED.halvesHoldMs}ms linear` }}
        />
      )}
    </div>
  );
}
