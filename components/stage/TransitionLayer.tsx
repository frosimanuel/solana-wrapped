"use client";

import { forwardRef } from "react";
import type { TransitionKind } from "@/lib/motion/transitions/types";

export interface TransitionLayerProps {
  readonly kind: TransitionKind;
  /** Counts transitions; a new one remounts the layer so nothing leaks from the last run. */
  readonly id: number;
}

/**
 * The overlay every animated node of a transition lives in (S3 section 2.5): the dummy clocks and, for the carry kinds,
 * the clones. It is not rendered at rest and not at all when the plan is an instant cut. `aria-hidden`, no pointer events.
 */
export const TransitionLayer = forwardRef<HTMLDivElement, TransitionLayerProps>(function TransitionLayer({ kind }, ref) {
  return (
    <div
      ref={ref}
      aria-hidden="true"
      data-transition=""
      data-kind={kind}
      className="pointer-events-none absolute inset-0 z-30 overflow-hidden"
    />
  );
});
