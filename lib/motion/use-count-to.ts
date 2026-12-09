"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { COUNT_DURATION_MS, buildCountPlan, countTextAt, type CountPlan } from "./count-curve";

export type CountPhase = "idle" | "counting" | "settled";

/** The clock and frame scheduler. Injected in tests; the default is `performance.now` and requestAnimationFrame. */
export interface CountDriver {
  readonly now: () => number;
  readonly raf: (callback: () => void) => number;
  readonly caf: (handle: number) => void;
}

export interface UseCountToOptions {
  readonly target: number;
  /** The app's own formatter (`formatMoney`, `formatCount`, ... plus any sign). Its output is the final frame. */
  readonly format: (value: number) => string;
  /** False: the slide has not started. True starts the count from zero. */
  readonly active: boolean;
  /** Overrides the OS `prefers-reduced-motion` query. */
  readonly reducedMotion?: boolean;
  readonly driver?: CountDriver;
}

export interface UseCountToResult {
  /** Always carries sign and unit. While `idle` it is already the final string, so the slot keeps its width. */
  readonly text: string;
  readonly phase: CountPhase;
  /** Jump to the final string at once (a tap). */
  readonly settle: () => void;
}

const browserDriver: CountDriver = {
  now: () => performance.now(),
  raf: (callback) => window.requestAnimationFrame(() => callback()),
  caf: (handle) => window.cancelAnimationFrame(handle),
};

function osPrefersReducedMotion(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Count to value (g-1): hold 80 ms, near-linear steps, ease over the last 300 ms, landing at 1,000 ms (count-curve.ts).
 * Driven by requestAnimationFrame, not motion's `animate()`: the count is text steps, not a tween of a style,
 * and a plain clock keeps the curve exact and the tests deterministic. It also keeps `motion` out of this hook.
 * Phase and text are derived from `active`, a tap flag and the elapsed time the frame loop reports.
 */
export function useCountTo(options: UseCountToOptions): UseCountToResult {
  const { target, format, active, reducedMotion } = options;
  const clock = options.driver ?? browserDriver;
  const finalText = useMemo(() => format(target), [format, target]);
  const plan: CountPlan = useMemo(() => buildCountPlan(finalText), [finalText]);
  const reduced = reducedMotion ?? osPrefersReducedMotion();
  const skip = reduced || !plan.countable;

  const [tapped, setTapped] = useState(false);
  const [elapsed, setElapsed] = useState<number | null>(null);

  const settle = useCallback((): void => setTapped(true), []);

  const running = active && !skip && !tapped;
  useEffect(() => {
    if (!running) return undefined;
    const startedAt = clock.now();
    let handle = 0;
    function tick(): void {
      const ms = clock.now() - startedAt;
      setElapsed(ms);
      if (ms < COUNT_DURATION_MS) handle = clock.raf(tick);
    }
    handle = clock.raf(tick);
    return (): void => {
      clock.caf(handle);
      setElapsed(null);
    };
  }, [running, clock, plan]);

  // A tap only lasts for the run it was made in: leaving `active` or changing the value re-arms the count.
  useEffect(() => (): void => setTapped(false), [active, plan]);

  if (!active) return { text: finalText, phase: "idle", settle };
  const finished = elapsed !== null && elapsed >= COUNT_DURATION_MS;
  if (skip || tapped || finished) return { text: finalText, phase: "settled", settle };
  return { text: countTextAt(plan, elapsed ?? 0), phase: "counting", settle };
}
