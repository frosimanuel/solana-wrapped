"use client";

import "./card-motion.css";
import { useScreenActive, useSettled } from "@/components/stage/use-settle";
import { invertedColors } from "@/lib/design/tokens";
import { EASE } from "@/lib/motion/beats";
import { cn } from "@/lib/utils";

/** All times in ms from T0, taken from `BEATS.card` or `BEATS.share`. */
export interface TurnTiming {
  readonly edgeStartMs: number;
  readonly edgeMs: number;
  readonly faceStartMs: number;
  readonly faceMs: number;
  readonly faceFadeMs: number;
}

export interface TurnRevealProps {
  readonly timing: TurnTiming;
  /** True while something the turn waits for is not ready (the share image decode). */
  readonly paused?: boolean;
  readonly className?: string;
  readonly style?: React.CSSProperties;
  readonly children: React.ReactNode;
}

/**
 * The card turns from a flat back to its face (motion.md 4.4): hold, turn to the edge (E_IN), turn to the face
 * (E_FACE) while the face fades in. `rotateY` and opacity only, `perspective` on this static parent. Settled and
 * reduced motion show the face. Pure CSS, so the share page can use it without the `motion` library (D-042).
 * The parent gives the size; the face fills it.
 */
export function TurnReveal({ timing, paused = false, className, style, children }: TurnRevealProps): React.JSX.Element {
  const isSettled = useSettled();
  const isActive = useScreenActive();
  const isRunning = isActive && !paused;
  const timeVars = {
    "--turn-edge-d": `${timing.edgeStartMs}ms`,
    "--turn-edge": `${timing.edgeMs}ms`,
    "--turn-face-d": `${timing.faceStartMs}ms`,
    "--turn-face": `${timing.faceMs}ms`,
    "--turn-fade": `${timing.faceFadeMs}ms`,
    "--turn-ease-edge": EASE.in,
    "--turn-ease-face": EASE.face,
  };
  return (
    <div
      data-testid="turn-reveal"
      data-run={isRunning ? "true" : "false"}
      data-settled={isSettled ? "true" : "false"}
      className={cn("turn-reveal", className)}
      style={{ ...timeVars, ...style } as React.CSSProperties}
    >
      <div className="turn-card">
        <div
          data-testid="turn-back"
          aria-hidden="true"
          className="turn-back"
          style={{ backgroundColor: invertedColors.background, border: `1px solid ${invertedColors.rule}` }}
        />
        <div data-testid="turn-face" className="turn-face">
          {children}
        </div>
      </div>
    </div>
  );
}
