"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useScreenActive, useSettled } from "@/components/stage/use-settle";
import { BEATS, atStyle } from "@/lib/motion";

export const TAP_HINT_KEY = "sw:tap-hint-done";

/** Below this the unmount is a React remount, not a reader leaving the Intro. */
const MIN_LIVE_MS = 250;

function readFlag(): boolean {
  try {
    return window.localStorage.getItem(TAP_HINT_KEY) === "1";
  } catch {
    return false;
  }
}

/** Kept in memory too, so with storage unavailable the hint still goes after the first advance of this page load. */
let doneInMemory = false;
const listeners = new Set<() => void>();

function isDone(): boolean {
  return doneInMemory || readFlag();
}

function markDone(): void {
  doneInMemory = true;
  try {
    window.localStorage.setItem(TAP_HINT_KEY, "1");
  } catch {
    // Storage unavailable: the in-memory flag covers this page load.
  }
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return (): void => {
    listeners.delete(listener);
  };
}

/** Test seam: forget the in-memory flag. */
export function resetTapHintMemory(): void {
  doneInMemory = false;
}

/**
 * R2-18: the desktop line needs a mouse (hover and a fine pointer) and a desktop-width screen. Any touch device (coarse
 * pointer or no hover) and any phone-width screen read "Tap to continue", so a 375 px viewport never says "Click or
 * press" even when its browser reports a fine pointer (an emulated phone, a desktop browser shrunk to phone size).
 */
// Written out whole: Tailwind finds classes by scanning the source, so a class built from parts would never be generated.
export const TOUCH_HINT_CLASS = "inline [@media(hover:hover)_and_(pointer:fine)_and_(min-width:768px)]:hidden";
export const DESKTOP_HINT_CLASS = "hidden [@media(hover:hover)_and_(pointer:fine)_and_(min-width:768px)]:inline";

/**
 * The first slide's "Tap to continue" line (motion.md 3.2). Absolutely positioned in the body's bottom padding, so it
 * adds no layout height and cannot turn on the More cue. It hides itself if the body overflows (375x667), where the
 * cue owns that strip. The Intro "has advanced" when its screen goes inactive after being active, when it mounts
 * already inactive (the shell's outgoing copy), or when it unmounts after living past a remount blip (no wipe).
 */
export function TapHint(): React.JSX.Element | null {
  const settled = useSettled();
  const active = useScreenActive();
  const done = useSyncExternalStore(subscribe, isDone, () => false);
  const [fits, setFits] = useState(false);
  const ref = useRef<HTMLParagraphElement | null>(null);
  const wasActive = useRef(false);
  const mountedAt = useRef(0);

  useEffect(() => {
    mountedAt.current = performance.now();
    return (): void => {
      if (wasActive.current && performance.now() - mountedAt.current > MIN_LIVE_MS) markDone();
    };
  }, []);

  useEffect(() => {
    if (active) {
      wasActive.current = true;
      return;
    }
    markDone();
  }, [active]);

  useEffect(() => {
    const body = ref.current?.closest<HTMLElement>("[data-testid=slide-body]") ?? null;
    const measure = (): void => setFits(body === null || body.scrollHeight - body.clientHeight <= 4);
    const frame = requestAnimationFrame(measure);
    window.addEventListener("resize", measure);
    const observer = typeof ResizeObserver === "function" && body !== null ? new ResizeObserver(measure) : null;
    if (observer !== null && body !== null) observer.observe(body);
    return (): void => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", measure);
      observer?.disconnect();
    };
  }, [done]);

  if (done) return null;
  const staged = settled ? {} : { "data-m": "fade", style: atStyle(BEATS.intro.hintStartMs) };
  return (
    <p
      ref={ref}
      data-testid="tap-hint"
      aria-hidden="true"
      className={`pointer-events-none absolute inset-x-6 bottom-2 text-center text-meta text-text-2 ${fits ? "" : "invisible"}`}
      {...staged}
    >
      <span data-hint="touch" className={TOUCH_HINT_CLASS}>
        Tap to continue
      </span>
      <span data-hint="desktop" className={DESKTOP_HINT_CLASS}>
        Click or press → to continue
      </span>
    </p>
  );
}
