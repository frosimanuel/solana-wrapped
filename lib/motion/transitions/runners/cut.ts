import type { RunContext, TransitionHandle } from "../types";
import { startRun } from "./kit";

/**
 * T12. Exit 0 is the instant swap (reduced motion, no WAAPI): nothing animates and T0 and done fire at once. With an exit
 * (the 80 ms beat cut) the leaving content fades out, then the swap lands.
 */
export function runCut(ctx: RunContext): TransitionHandle {
  const { plan, outgoing, incoming } = ctx;
  return startRun(ctx, () => {
    if (plan.exitMs <= 0) return { animations: [], cleanup: () => {} };
    incoming.style.opacity = "0";
    const exit = outgoing.animate([{ opacity: 1 }, { opacity: 0 }], { duration: plan.exitMs, fill: "forwards" });
    return {
      animations: [exit],
      atT0: (): void => {
        incoming.style.opacity = "";
      },
      cleanup: (): void => {
        incoming.style.opacity = "";
      },
    };
  });
}
