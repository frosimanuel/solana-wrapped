import { runCut } from "./runners/cut";
import { runFade } from "./runners/fade";
import { runFlood } from "./runners/flood";
import type { RunContext, TransitionHandle } from "./types";

/**
 * The one seam the shell calls (tests mock this, not WAAPI). Picks the runner by the plan's kind. T1's carry kinds are
 * added here when their runners land; until then a kind with no runner here degrades to the flood, which every plan can
 * fall back to.
 */
export function runTransition(ctx: RunContext): TransitionHandle {
  switch (ctx.plan.kind) {
    case "cut":
      return runCut(ctx);
    case "fade":
      return runFade(ctx);
    default:
      return runFlood(ctx);
  }
}
