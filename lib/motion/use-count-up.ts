"use client";

import { useLayoutEffect, useRef, type RefObject } from "react";
import { countDurationMs, countFrameText, parseCountText, shouldCount, type CountParts } from "./count-format";

export type RafFn = (callback: (timestamp: number) => void) => number;
export type CafFn = (handle: number) => void;

export interface CountUpOptions {
  /** Start delay in ms (after mount). Default 120: the label and tone are seen first. */
  readonly delayMs?: number;
  /** Override the magnitude-based duration. */
  readonly durationMs?: number;
  /** false renders the final text and never runs a frame. */
  readonly enabled?: boolean;
  /** Injected for tests; default reads `matchMedia("(prefers-reduced-motion: reduce)")`. */
  readonly reducedMotion?: boolean;
  readonly now?: () => number;
  readonly raf?: RafFn;
  readonly caf?: CafFn;
}

export const DEFAULT_COUNT_DELAY_MS = 120;

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

interface RunConfig {
  readonly delayMs: number;
  readonly durationMs: number;
  readonly now: () => number;
  readonly raf: RafFn;
  readonly caf: CafFn;
}

/** The frame loop, outside React: writes `textContent`, returns a canceller. */
function runCount(element: HTMLElement, finalText: string, parts: CountParts, config: RunConfig): () => void {
  const startAt = config.now() + config.delayMs;
  const frame = { handle: 0 };
  element.textContent = countFrameText(finalText, parts, 0);
  function tick(): void {
    const t = (config.now() - startAt) / config.durationMs;
    if (t >= 1) {
      element.textContent = finalText;
      return;
    }
    element.textContent = countFrameText(finalText, parts, Math.max(0, t));
    frame.handle = config.raf(tick);
  }
  frame.handle = config.raf(tick);
  return (): void => config.caf(frame.handle);
}

/**
 * The `count` word. Attach the returned ref to the element whose text is the final formatted string
 * (rendered server-side as that string). On mount the text becomes the zero frame, ease-out-cubic fills
 * it in, and the last frame is the exact final string. Writes go to `textContent`: no re-render per frame.
 */
export function useCountUp(
  finalText: string,
  options: CountUpOptions = {},
): RefObject<HTMLElement | null> {
  const ref = useRef<HTMLElement | null>(null);
  const { delayMs = DEFAULT_COUNT_DELAY_MS, durationMs, enabled = true } = options;
  const { reducedMotion, now, raf, caf } = options;

  useLayoutEffect(() => {
    const element = ref.current;
    if (element === null) return undefined;
    const parts = parseCountText(finalText);
    const reduced = reducedMotion ?? prefersReducedMotion();
    if (!enabled || reduced || !shouldCount(parts)) {
      element.textContent = finalText;
      return undefined;
    }
    const cancelRun = runCount(element, finalText, parts, {
      delayMs,
      durationMs: durationMs ?? countDurationMs(parts.magnitude),
      now: now ?? ((): number => performance.now()),
      raf: raf ?? ((cb): number => window.requestAnimationFrame(cb)),
      caf: caf ?? ((h): void => window.cancelAnimationFrame(h)),
    });

    return (): void => {
      cancelRun();
      element.textContent = finalText;
    };
  }, [finalText, delayMs, durationMs, enabled, reducedMotion, now, raf, caf]);

  return ref;
}
