"use client";

import { useContext, useEffect, useRef, useState } from "react";
import { msToNextPhase, phaseAt, type BeatPhase } from "@/lib/motion/phases";
import { SettleContext } from "./use-settle";

export interface BeatState {
  /** setup, beat, reveal or settled. Settled when a tap, a seen screen or reduced motion put the screen at its end. */
  readonly phase: BeatPhase;
  readonly settled: boolean;
  /** False while the flood brings the screen in; the clock starts at T0, when this turns true. */
  readonly active: boolean;
  readonly paused: boolean;
  /** Jump to the settled frame, like a tap. The next tap moves on (D-040). */
  readonly requestSettle: () => void;
}

/**
 * After the clock reaches settled, how long until the shell is told the screen is settled, so the next tap moves on.
 * The clock settles at 1,500 ms (phases.ts); the longest staged animation (graveyard stones) ends by about 2,400 ms, so settling at 2,500 ms snaps nothing.
 */
export const SETTLE_GRACE_MS = 1000;

export interface BeatOptions {
  /**
   * False for a screen that waits for input (the quiz): its clock still ends, but the shell is only told by a tap or a
   * pick, never by itself, so the screen does not answer its own question.
   */
  readonly autoSettle?: boolean;
}

/**
 * The one hook a screen uses to read the beat phase. The clock runs from T0 (the screen becoming active), stops while
 * paused (hold, hidden tab) and is overridden by `settled`.
 */
export function useBeat(options: BeatOptions = {}): BeatState {
  const autoSettle = options.autoSettle ?? true;
  const { settled, active, paused, requestSettle } = useContext(SettleContext);
  const [elapsed, setElapsed] = useState(0);
  const [wasActive, setWasActive] = useState(active);
  const elapsedRef = useRef(0);
  const isRunning = active && !paused && !settled;

  // A screen that leaves resets its clock, so it re-enters at setup. Adjusting state during render (not in an effect)
  // avoids a stale-phase frame and a cascading render (react.dev, "You might not need an effect").
  if (wasActive !== active) {
    setWasActive(active);
    if (!active) setElapsed(0);
  }

  useEffect(() => {
    if (!isRunning) return;
    const startedAt = Date.now() - elapsedRef.current;
    let timer: ReturnType<typeof setTimeout> | undefined;
    function schedule(): void {
      const now = Date.now() - startedAt;
      elapsedRef.current = now;
      setElapsed(now);
      const wait = msToNextPhase(now);
      if (wait === null) return;
      timer = setTimeout(schedule, wait);
    }
    const first = msToNextPhase(elapsedRef.current);
    if (first !== null) timer = setTimeout(schedule, first);
    return () => {
      if (timer !== undefined) clearTimeout(timer);
      elapsedRef.current = Date.now() - startedAt;
    };
  }, [isRunning]);

  useEffect(() => {
    if (!active) elapsedRef.current = 0;
  }, [active]);

  const clockDone = phaseAt(elapsed) === "settled";
  const shouldTellShell = autoSettle && clockDone && isRunning;
  useEffect(() => {
    if (!shouldTellShell) return;
    const timer = setTimeout(requestSettle, SETTLE_GRACE_MS);
    return () => clearTimeout(timer);
  }, [shouldTellShell, requestSettle]);

  const phase: BeatPhase = settled ? "settled" : phaseAt(elapsed);
  return { phase, settled, active, paused, requestSettle };
}

