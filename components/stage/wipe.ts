import { animate } from "motion/mini";
import { EASE, SHARED } from "@/lib/motion/beats";

export type WipeDirection = "fwd" | "back";

export interface WipeOptions {
  readonly outgoing: HTMLElement;
  readonly incoming: HTMLElement;
  /** `fwd` wipes up (outgoing leaves through the top), `back` wipes down (motion.md 5, 5.2). */
  readonly dir: WipeDirection;
  readonly durationMs?: number;
  /** Called once, when the wipe ran to its end. Not called after `cancel()`. */
  readonly onDone: () => void;
}

export interface WipeHandle {
  /** Stop now, clear every inline style the wipe set, never call `onDone`. */
  readonly cancel: () => void;
}

/** Parses the points of a `cubic-bezier(a, b, c, d)` string from beats.ts. */
export function bezierPoints(curve: string): [number, number, number, number] {
  const numbers = curve.match(/-?\d*\.?\d+/g) ?? [];
  const [a = 0, b = 0, c = 1, d = 1] = numbers.map(Number);
  return [a, b, c, d];
}

/** Without the Web Animations API (old engines, jsdom) the shell cuts instead of wiping. */
export function wipeSupported(): boolean {
  return typeof Element !== "undefined" && typeof Element.prototype.animate === "function";
}

/**
 * The 400 ms wipe: both screens move together on `translateY` only, flat seam, `E_IO`.
 * `will-change` is set for the wipe and removed after it (motion.md section 10).
 */
export function runWipe({ outgoing, incoming, dir, durationMs = SHARED.wipeMs, onDone }: WipeOptions): WipeHandle {
  const isForward = dir === "fwd";
  const outgoingTo = isForward ? "-100%" : "100%";
  const incomingFrom = isForward ? "100%" : "-100%";
  const ease = bezierPoints(EASE.io);
  const seconds = durationMs / 1000;
  let finished = false;

  incoming.style.transform = `translateY(${incomingFrom})`;
  outgoing.style.willChange = "transform";
  incoming.style.willChange = "transform";

  function clear(): void {
    for (const element of [outgoing, incoming]) {
      element.style.willChange = "";
      element.style.transform = "";
    }
  }

  const outgoingAnimation = animate(
    outgoing,
    { transform: ["translateY(0%)", `translateY(${outgoingTo})`] },
    { duration: seconds, ease },
  );
  const incomingAnimation = animate(
    incoming,
    { transform: [`translateY(${incomingFrom})`, "translateY(0%)"] },
    { duration: seconds, ease },
  );

  void Promise.all([outgoingAnimation, incomingAnimation]).then(() => {
    if (finished) return;
    finished = true;
    clear();
    onDone();
  });

  return {
    cancel(): void {
      if (finished) return;
      finished = true;
      outgoingAnimation.cancel();
      incomingAnimation.cancel();
      clear();
    },
  };
}
