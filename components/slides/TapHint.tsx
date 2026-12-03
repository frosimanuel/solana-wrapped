"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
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

function writeFlag(): void {
  try {
    window.localStorage.setItem(TAP_HINT_KEY, "1");
  } catch {
    // Storage unavailable: the hint shows once per page load, which is the fallback.
  }
}

/**
 * The first slide's "Tap to continue" line (motion.md 3.2). Absolutely positioned in the body's bottom padding, so it
 * adds no layout height and cannot turn on the More cue. It hides itself if the body overflows (375x667), where the
 * cue owns that strip. The Intro "has advanced" when its screen goes inactive after being active, when it mounts
 * already inactive (the shell's outgoing copy), or when it unmounts after living past a remount blip (no wipe).
 */
export function TapHint(): React.JSX.Element | null {
  const settled = useSettled();
  const active = useScreenActive();
  const [done, setDone] = useState(false);
  const [overflows, setOverflows] = useState(false);
  const ref = useRef<HTMLParagraphElement | null>(null);
  const wasActive = useRef(false);
  const mountedAt = useRef(0);

  useLayoutEffect(() => {
    if (readFlag()) setDone(true);
  }, []);

  useEffect(() => {
    mountedAt.current = performance.now();
    return (): void => {
      if (wasActive.current && performance.now() - mountedAt.current > MIN_LIVE_MS) writeFlag();
    };
  }, []);

  useEffect(() => {
    if (active) {
      wasActive.current = true;
      return;
    }
    writeFlag();
    setDone(true);
  }, [active]);

  useLayoutEffect(() => {
    const body = ref.current?.closest<HTMLElement>("[data-testid=slide-body]") ?? null;
    if (body === null) return undefined;
    const measure = (): void => setOverflows(body.scrollHeight - body.clientHeight > 4);
    measure();
    window.addEventListener("resize", measure);
    return (): void => window.removeEventListener("resize", measure);
  }, []);

  if (done) return null;
  const staged = settled ? {} : { "data-m": "fade", style: atStyle(BEATS.intro.hintStartMs) };
  return (
    <p
      ref={ref}
      data-testid="tap-hint"
      aria-hidden="true"
      className={`pointer-events-none absolute inset-x-6 bottom-2 text-center text-meta text-text-2 ${overflows ? "invisible" : ""}`}
      {...staged}
    >
      <span className="inline [@media(hover:hover)_and_(pointer:fine)]:hidden">Tap to continue</span>
      <span className="hidden [@media(hover:hover)_and_(pointer:fine)]:inline">Click or press → to continue</span>
    </p>
  );
}
