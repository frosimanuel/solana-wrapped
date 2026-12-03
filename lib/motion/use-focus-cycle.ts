"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useScreenActive, useSettled, useSettleSignal } from "@/components/stage/use-settle";
import { SHARED } from "./beats";

/** The opacity change between two focused rows (motion.md 4.8). It is an inferred curve, so it lives here, not in beats.ts. */
export const FOCUS_EASE = "cubic-bezier(0.4, 0, 0.2, 1)";

export interface UseFocusCycleOptions {
  /** How many rows the list has. Fewer than two rows has nothing to cycle. */
  readonly count: number;
  /** ms from T0 until the first row takes focus: the last row's start plus `focusAfterLastMs`. */
  readonly startMs: number;
  /** Overrides the OS `prefers-reduced-motion` query. */
  readonly reducedMotion?: boolean;
  /** Overrides the settle context (tests). */
  readonly active?: boolean;
  readonly settled?: boolean;
  readonly signal?: number;
}

function subscribeVisibility(onChange: () => void): () => void {
  document.addEventListener("visibilitychange", onChange);
  return (): void => document.removeEventListener("visibilitychange", onChange);
}

function tabIsVisible(): boolean {
  return document.visibilityState !== "hidden";
}

function osPrefersReducedMotion(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** The Method drawer is a Radix dialog: while one is open the focus holds still (motion.md 4.8). */
function aDialogIsOpen(): boolean {
  return document.querySelector('[role="dialog"][data-state="open"]') !== null;
}

/**
 * Focus cycle (g-3): one row at full opacity, the rest dimmed, stepping down one row every 2,500 ms from
 * `startMs`. Returns the focused row, or `null` when every row shows at full opacity: before the cycle starts, after
 * a settle tap (it stays stopped), under reduced motion, while the screen is not active, and for a list of one.
 * Pauses while the tab is hidden or the Method drawer is open. Nothing runs on a screen that is not active.
 */
export function useFocusCycle(options: UseFocusCycleOptions): number | null {
  const { count, startMs } = options;
  const contextActive = useScreenActive();
  const contextSettled = useSettled();
  const contextSignal = useSettleSignal();
  const active = options.active ?? contextActive;
  const settled = options.settled ?? contextSettled;
  const signal = options.signal ?? contextSignal;
  const reduced = options.reducedMotion ?? osPrefersReducedMotion();
  const visible = useSyncExternalStore(subscribeVisibility, tabIsVisible, () => true);

  const [baseSignal] = useState(signal);
  const stopped = settled || signal > baseSignal;
  const runs = active && !stopped && !reduced && count > 1;
  const [index, setIndex] = useState<number | null>(null);
  const started = useRef(false);

  useEffect(() => {
    if (!runs || !visible) return undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const step = (): void => {
      if (!aDialogIsOpen()) setIndex((current) => (current === null ? 0 : (current + 1) % count));
      timer = setTimeout(step, SHARED.focusStepMs);
    };
    const first = (): void => {
      started.current = true;
      setIndex((current) => current ?? 0);
      timer = setTimeout(step, SHARED.focusStepMs);
    };
    if (started.current) timer = setTimeout(step, SHARED.focusStepMs);
    else timer = setTimeout(first, startMs);
    return (): void => clearTimeout(timer);
  }, [runs, visible, count, startMs]);

  if (!runs || index === null) return null;
  return index % count;
}
