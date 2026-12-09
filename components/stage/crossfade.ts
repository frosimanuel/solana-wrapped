import type { WipeDirection } from "@/components/stage/wipe";
import type { TransitionPlan } from "@/lib/motion/transitions/types";

/**
 * R2-17: the flood took the leaving screen out in 280 ms and held the next one back until 930 ms, so every slide change
 * passed through about 650 ms of a near-black field with no words on it. The shell now crossfades instead: both screens
 * are on stage together, the leaving one fades out while the arriving one fades in, and the arriving screen's beat clock
 * (T0) starts early in the fade, so its setup line is already rising while the old words are still visible. There is
 * never a frame with neither. Reduced motion and engines without WAAPI still cut (the planner decides that first).
 */
export const CROSSFADE_MS = 360;
/** The arriving screen's T0: a third into the fade, when the leaving screen is still at about two thirds. */
export const CROSSFADE_T0_MS = 120;

export function crossfadePlan(dir: WipeDirection, reason: string): TransitionPlan {
  return {
    kind: "fade",
    dir,
    exitMs: 0,
    t0Ms: CROSSFADE_T0_MS,
    totalMs: CROSSFADE_MS,
    layers: 0,
    handoff: null,
    fallback: "flood",
    reason,
  };
}

/** The flood becomes the overlapping crossfade; every other plan (the instant cut above all) is kept as it is. Pure. */
export function overlapPlan(plan: TransitionPlan): TransitionPlan {
  if (plan.kind !== "flood") return plan;
  return crossfadePlan(plan.dir, `crossfade in place of the flood (R2-17): ${plan.reason}`);
}
