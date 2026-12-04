import { EASE, SHARED } from "@/lib/motion/beats";
import type { RunContext, TransitionHandle } from "../types";
import { startRun } from "./kit";

/**
 * T1, the candle flood. The Backdrop paints the candles (CSS, started in the same commit); this exits the leaving content
 * over `exitMs` and keeps the incoming content hidden until T0, so the next screen's T0 starts on a solid field.
 * `opacity` and `transform` only. `back` exits downward (D-042).
 */
export function runFlood(ctx: RunContext): TransitionHandle {
  const { plan, outgoing, incoming } = ctx;
  return startRun(ctx, () => {
    const travel = plan.dir === "fwd" ? -SHARED.exitPx : SHARED.exitPx;
    const exitEnd = Math.min(plan.exitMs / plan.totalMs, 1);
    incoming.style.opacity = "0";
    outgoing.style.willChange = "transform, opacity";
    const exit = outgoing.animate(
      [
        { opacity: 1, transform: "translateY(0px)", offset: 0, easing: EASE.out },
        { opacity: 0, transform: `translateY(${travel}px)`, offset: exitEnd },
        { opacity: 0, transform: `translateY(${travel}px)`, offset: 1 },
      ],
      { duration: plan.totalMs, fill: "forwards" },
    );
    return {
      animations: [exit],
      atT0: (): void => {
        incoming.style.opacity = "";
      },
      cleanup: (): void => {
        incoming.style.opacity = "";
        outgoing.style.willChange = "";
      },
    };
  });
}
