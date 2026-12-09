import { describe, expect, it } from "vitest";
import { CROSSFADE_MS, CROSSFADE_T0_MS, crossfadePlan, overlapPlan } from "@/components/stage/crossfade";
import { cutPlan, floodPlan, resolveTransition } from "@/lib/motion/transitions/plan";

const VIEWPORT = { x: 0, y: 0, w: 375, h: 667 };

// R2-17: every slide change passed through ~650 ms of bare near-black field (exit 280 ms, then the flood until T0 at 930).
describe("overlapPlan (R2-17)", () => {
  it("turns the flood into a crossfade that starts the arriving screen early in the fade", () => {
    const plan = overlapPlan(floodPlan("fwd", "no hand-off rule matched"));
    expect(plan.kind).toBe("fade");
    expect(plan.dir).toBe("fwd");
    expect(plan.exitMs).toBe(0);
    expect(plan.t0Ms).toBe(CROSSFADE_T0_MS);
    expect(plan.totalMs).toBe(CROSSFADE_MS);
    expect(plan.t0Ms).toBeGreaterThan(0);
    expect(plan.t0Ms).toBeLessThan(plan.totalMs);
    expect(plan.reason).toContain("R2-17");
    expect(plan.reason).toContain("no hand-off rule matched");
  });

  it("keeps the direction going back", () => {
    expect(overlapPlan(floodPlan("back", "x")).dir).toBe("back");
  });

  it("is shorter than the flood it replaces and adds no animating layer", () => {
    const plan = crossfadePlan("fwd", "r");
    expect(plan.totalMs).toBeLessThan(floodPlan("fwd", "r").totalMs);
    expect(plan.layers).toBe(0);
    expect(plan.handoff).toBeNull();
  });

  it("leaves the reduced-motion and no-WAAPI cut alone: instant, no fade", () => {
    for (const input of [
      { reduced: true, canAnimate: true },
      { reduced: false, canAnimate: false },
    ]) {
      const resolved = resolveTransition({ from: "intro", to: "totals", dir: "fwd", outs: [], ins: [], viewport: VIEWPORT, ...input });
      const plan = overlapPlan(resolved);
      expect(plan).toBe(resolved);
      expect(plan.kind).toBe("cut");
      expect(plan.totalMs).toBe(0);
    }
    expect(overlapPlan(cutPlan("fwd", "beat cut", 80)).kind).toBe("cut");
  });

  it("an animated pair the planner sends to the flood becomes the crossfade", () => {
    const resolved = resolveTransition({ from: "intro", to: "totals", dir: "fwd", outs: [], ins: [], reduced: false, canAnimate: true, viewport: VIEWPORT });
    expect(resolved.kind).toBe("flood");
    expect(overlapPlan(resolved).kind).toBe("fade");
  });
});
