"use client";

import { useEffect, useState } from "react";
import { useBeat } from "@/components/stage/use-beat";
import { useScreenPaused } from "@/components/stage/use-settle";
import { BEATS, EASE } from "@/lib/motion/beats";

export interface HalvesProps {
  /** The figure underneath. It is already final in the DOM and never counts. */
  readonly children: React.ReactNode;
}

const COVER_MS = 240;

/**
 * R2-17: two flat pale-blue slabs over the figure read as a broken image mid-transition. The panels are frosted glass
 * instead: a see-through accent tint over a blur of the figure, with a fine edge, so they read as doors over the number.
 * Static; only transform and opacity move.
 */
export const PANEL_GLASS: React.CSSProperties = {
  background: "linear-gradient(160deg, color-mix(in srgb, var(--accent) 48%, transparent), color-mix(in srgb, var(--accent) 22%, transparent))",
  backdropFilter: "blur(16px) saturate(1.2)",
  WebkitBackdropFilter: "blur(16px) saturate(1.2)",
  boxShadow: "inset 0 0 0 1px color-mix(in srgb, var(--ink) 22%, transparent)",
};

type Stage = "waiting" | "closed" | "opening" | "gone";

/**
 * Open in halves (direction section 8, screen 5). Two frosted-glass panels cover the hero slot. They are drawn in at the
 * beat (opacity), shut through it with a seam between them, and slide out one to each side at the reveal while the figure
 * underneath, already final, lands. Staged off the beat clock (no timers of its own for the beats); the only timer is
 * the one that removes the panels after their slide, and it stops while the screen is paused. Settled screens (tap,
 * seen, reduced motion) render no panels. Only `transform` and `opacity` move. Colors come from the field variables.
 */
export function Halves({ children }: HalvesProps): React.JSX.Element {
  const { phase, settled, active } = useBeat();
  const paused = useScreenPaused();
  const [removed, setRemoved] = useState(false);
  const revealed = phase === "reveal" || phase === "settled";
  const covers = phase === "beat" || revealed;
  const opens = revealed && !settled;

  useEffect(() => {
    if (!opens || paused || removed) return undefined;
    const gone = setTimeout(() => setRemoved(true), BEATS.whatIf.halvesMs);
    return (): void => clearTimeout(gone);
  }, [opens, paused, removed]);

  if (settled || removed || !active) return <div data-halves="gone">{children}</div>;

  let stage: Stage = "waiting";
  if (covers) stage = "closed";
  if (opens) stage = "opening";
  const slide = `transform ${BEATS.whatIf.halvesMs}ms ${EASE.io}, opacity ${COVER_MS}ms linear`;
  const panelOpacity = stage === "waiting" ? 0 : 1;
  const leftTransform = stage === "opening" ? "translateX(-100%)" : "translateX(0%)";
  const rightTransform = stage === "opening" ? "translateX(100%)" : "translateX(0%)";
  return (
    <div data-halves={stage} className="relative overflow-x-clip">
      {children}
      <span
        aria-hidden="true"
        data-halves-panel="left"
        className="absolute inset-y-0 left-0 w-1/2"
        style={{ ...PANEL_GLASS, opacity: panelOpacity, transform: leftTransform, transition: slide }}
      />
      <span
        aria-hidden="true"
        data-halves-panel="right"
        className="absolute inset-y-0 right-0 w-1/2"
        style={{ ...PANEL_GLASS, opacity: panelOpacity, transform: rightTransform, transition: slide }}
      />
      {stage === "closed" ? (
        <span
          aria-hidden="true"
          data-halves-seam=""
          className="absolute inset-y-0 left-1/2 w-0.5 -translate-x-1/2"
          style={{ background: "var(--field)", opacity: 1 }}
        />
      ) : null}
    </div>
  );
}
