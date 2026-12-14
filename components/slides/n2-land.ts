import { useEffect, useRef, useState } from "react";

const LAND_MS = 200;

/** Opacity and a small rise, nothing else. A settled screen (tap, seen, reduced motion) has no transition at all. */
export function landStyle(visible: boolean, settled: boolean, delayMs: number): React.CSSProperties {
  return {
    opacity: visible ? 1 : 0,
    transform: visible ? "translateY(0)" : "translateY(0.75rem)",
    transition: settled ? "none" : `opacity ${LAND_MS}ms var(--arrival-ease) ${delayMs}ms, transform ${LAND_MS}ms var(--arrival-ease) ${delayMs}ms`,
  };
}

/**
 * How many of `total` steps have shown, one every `stepMs`, the first as soon as `armed`. The clock counts only while
 * running and not `paused`, so a hold (or a hidden tab) freezes the steps where they are.
 */
export function useStepCount(armed: boolean, paused: boolean, total: number, stepMs: number): number {
  const [elapsed, setElapsed] = useState(0);
  const elapsedRef = useRef(0);
  const running = armed && !paused;
  useEffect(() => {
    if (!running) return;
    const startedAt = Date.now() - elapsedRef.current;
    let timer: ReturnType<typeof setTimeout> | undefined;
    function tick(): void {
      const now = Date.now() - startedAt;
      elapsedRef.current = now;
      setElapsed(now);
      const nextIndex = Math.floor(now / stepMs) + 1;
      if (nextIndex >= total) return;
      timer = setTimeout(tick, nextIndex * stepMs - now);
    }
    tick();
    return () => {
      if (timer !== undefined) clearTimeout(timer);
      elapsedRef.current = Date.now() - startedAt;
    };
  }, [running, stepMs, total]);
  if (!armed) return 0;
  return Math.min(total, Math.floor(elapsed / stepMs) + 1);
}
