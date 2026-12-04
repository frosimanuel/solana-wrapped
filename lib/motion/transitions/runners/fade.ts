import type { RunContext, TransitionHandle } from "../types";
import { startRun } from "./kit";

/** T13, the 150 ms crossfade: the leaving content fades out as the arriving content fades in. */
export function runFade(ctx: RunContext): TransitionHandle {
  const { plan, outgoing, incoming } = ctx;
  return startRun(ctx, () => {
    incoming.style.opacity = "0";
    const out = outgoing.animate([{ opacity: 1 }, { opacity: 0 }], { duration: plan.totalMs, fill: "forwards" });
    const inn = incoming.animate([{ opacity: 0 }, { opacity: 1 }], { duration: plan.totalMs, fill: "forwards" });
    return {
      animations: [out, inn],
      atT0: (): void => {
        incoming.style.opacity = "";
      },
      cleanup: (): void => {
        incoming.style.opacity = "";
      },
    };
  });
}
