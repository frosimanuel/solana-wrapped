import { EASE } from "../../beats";
import { CROSSFADE_IN_DELAY_MS, CROSSFADE_IN_MS, CROSSFADE_OUT_MS } from "../crossfade-timing";
import type { RunContext, TransitionHandle } from "../types";
import { startRun } from "./kit";

/**
 * The slide crossfade, in sequence rather than overlapped: the leaving words clear quickly (160 ms) and the arriving
 * screen rises in just behind them (320 ms from 80 ms), both on the deck's deceleration curve. Both screens are
 * transparent, so an even, linear overlap put the two texts on top of each other at about half opacity mid-fade.
 */
export function runFade(ctx: RunContext): TransitionHandle {
  const { outgoing, incoming } = ctx;
  return startRun(ctx, () => {
    incoming.style.opacity = "0";
    const out = outgoing.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: CROSSFADE_OUT_MS,
      easing: EASE.out,
      fill: "forwards",
    });
    const inn = incoming.animate([{ opacity: 0 }, { opacity: 1 }], {
      duration: CROSSFADE_IN_MS,
      delay: CROSSFADE_IN_DELAY_MS,
      easing: EASE.out,
      fill: "both",
    });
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
