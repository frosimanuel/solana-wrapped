import { SHARED } from "@/lib/motion/beats";
import type { WipeDirection } from "@/components/stage/wipe";
import type { TransitionInput, TransitionPlan } from "./types";

/** The budget from D-048 and S3 section 2.7: a plan adds at most two animating layers beyond the always-on ones. */
export const MAX_LAYERS = 2;

/** The beat cut of T12: the exit is short, the field swaps, the next screen's setup runs. */
const CUT_EXIT_MS = 80;
const CUT_TOTAL_MS = 100;

/** T1, the candle flood: exit 280 ms, flood 650 ms, T0 at the end. The fallback for every pair. */
export function floodPlan(dir: WipeDirection, reason: string): TransitionPlan {
  return {
    kind: "flood",
    dir,
    exitMs: SHARED.exitMs,
    t0Ms: SHARED.floodTotalMs,
    totalMs: SHARED.floodTotalMs,
    layers: 1,
    handoff: null,
    fallback: "flood",
    reason,
  };
}

/**
 * T12. With `exitMs` 0 it is the instant swap that reduced motion and no-WAAPI engines get: no overlay node, no clock,
 * T0 at once. With a short exit (the beat cut, 80 ms) it is silence, then a bang.
 */
export function cutPlan(dir: WipeDirection, reason: string, exitMs: number = 0): TransitionPlan {
  const instant = exitMs <= 0;
  return {
    kind: "cut",
    dir,
    exitMs: instant ? 0 : exitMs,
    t0Ms: instant ? 0 : CUT_TOTAL_MS,
    totalMs: instant ? 0 : CUT_TOTAL_MS,
    layers: 0,
    handoff: null,
    fallback: "flood",
    reason,
  };
}

export { CUT_EXIT_MS };

/** T13, the 150 ms crossfade. Available as the reduced-motion alternative; the default is the cut (S3 open decision 2). */
export function fadePlan(dir: WipeDirection, reason: string): TransitionPlan {
  return {
    kind: "fade",
    dir,
    exitMs: 0,
    t0Ms: SHARED.reducedFadeMs,
    totalMs: SHARED.reducedFadeMs,
    layers: 0,
    handoff: null,
    fallback: "flood",
    reason,
  };
}

/** A rule returns a plan, or null to let the next rule try. T1 appends its grow, iris, fly-text and carry rules here. */
export type TransitionRule = (input: TransitionInput) => TransitionPlan | null;
export const TRANSITION_RULES: TransitionRule[] = [];

function breaksBudget(plan: TransitionPlan): string | null {
  if (!Number.isFinite(plan.t0Ms) || !Number.isFinite(plan.totalMs) || plan.t0Ms > plan.totalMs) return "timing is not finite or t0Ms is after the end";
  if (plan.layers > MAX_LAYERS) return `layers ${plan.layers} is over the budget of ${MAX_LAYERS}`;
  return null;
}

/**
 * Pure: the same input gives the same plan. Reduced motion and engines without WAAPI cut. Then the rules in order; a rule
 * that throws, or returns a plan over the budget, is skipped with its reason. It always ends in the flood (S3 section 2.7),
 * so a new screen or a wallet that lacks one never needs a table edit to be safe.
 */
export function resolveTransition(input: TransitionInput): TransitionPlan {
  if (input.reduced) return cutPlan(input.dir, "reduced motion: cut");
  if (!input.canAnimate) return cutPlan(input.dir, "no waapi: cut");
  let skipped: string | null = null;
  for (const rule of TRANSITION_RULES) {
    try {
      const plan = rule(input);
      if (plan === null) continue;
      const problem = breaksBudget(plan);
      if (problem === null) return plan;
      skipped = `${plan.kind} rejected: ${problem}`;
    } catch (error) {
      skipped = `rule failed: ${error instanceof Error ? error.message : String(error)}`;
    }
  }
  return floodPlan(input.dir, skipped === null ? "no hand-off rule matched" : `flood fallback, ${skipped}`);
}
