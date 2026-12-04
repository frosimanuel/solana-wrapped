import { EASE, SHARED } from "@/lib/motion/beats";

export type WipeDirection = "fwd" | "back";

export interface WipeOptions {
  readonly outgoing: HTMLElement;
  readonly incoming: HTMLElement;
  /** `fwd` exits upward and the flood rises; `back` exits downward and the flood runs down from the top (D-042). */
  readonly dir: WipeDirection;
  /** Exit plus flood. Defaults to `SHARED.floodTotalMs`. */
  readonly durationMs?: number;
  /** Called once, when the transition ran to its end. Not called after `cancel()`. */
  readonly onDone: () => void;
}

export interface WipeHandle {
  /** Stop now, clear every inline style the transition set, never call `onDone`. */
  readonly cancel: () => void;
}

/** Without the Web Animations API (old engines, jsdom) the shell cuts instead of running the flood. */
export function wipeSupported(): boolean {
  return typeof Element !== "undefined" && typeof Element.prototype.animate === "function";
}

/**
 * Exit first, then the Backdrop's flood (wrapped-direction.md section 6). The outgoing content fades and moves
 * `exitPx` out over `exitMs`, then stays hidden while the flood paints the next field. The incoming content stays
 * hidden until the end, so the next screen's T0 starts on a solid field. `opacity` and `transform` only.
 * The flood itself is CSS in the Backdrop; both start in the same commit.
 */
export function runWipe({ outgoing, incoming, dir, durationMs = SHARED.floodTotalMs, onDone }: WipeOptions): WipeHandle {
  const travel = dir === "fwd" ? -SHARED.exitPx : SHARED.exitPx;
  const exitEnd = Math.min(SHARED.exitMs / durationMs, 1);
  let finished = false;

  incoming.style.opacity = "0";
  outgoing.style.willChange = "transform, opacity";

  function clear(): void {
    incoming.style.opacity = "";
    outgoing.style.willChange = "";
  }

  const animation = outgoing.animate(
    [
      { opacity: 1, transform: "translateY(0px)", offset: 0, easing: EASE.out },
      { opacity: 0, transform: `translateY(${travel}px)`, offset: exitEnd },
      { opacity: 0, transform: `translateY(${travel}px)`, offset: 1 },
    ],
    { duration: durationMs, fill: "forwards" },
  );
  animation.onfinish = (): void => {
    if (finished) return;
    finished = true;
    clear();
    onDone();
  };

  return {
    cancel(): void {
      if (finished) return;
      finished = true;
      animation.cancel();
      clear();
    },
  };
}
