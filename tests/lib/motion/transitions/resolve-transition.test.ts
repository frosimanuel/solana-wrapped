import { describe, expect, it } from "vitest";
import { SLIDE_KEYS } from "@/lib/content/types";
import { SHARED } from "@/lib/motion/beats";
import { cutPlan, fadePlan, floodPlan, resolveTransition, TRANSITION_RULES } from "@/lib/motion/transitions/plan";
import type { TransitionInput } from "@/lib/motion/transitions/types";

// Clauses: S3 section 2.7 (flood is the fallback for every pair, exhaustive pair test), 2.9 (reduced and no-WAAPI give a cut),
// 2.2 (plan shape), D-042 (back runs the flood down).
const VIEWPORT = { x: 0, y: 0, w: 375, h: 812 };

function input(from: string, to: string, patch: Partial<TransitionInput> = {}): TransitionInput {
  return { from, to, dir: "fwd", outs: [], ins: [], reduced: false, canAnimate: true, viewport: VIEWPORT, ...patch };
}

const pairs: readonly (readonly [string, string])[] = SLIDE_KEYS.flatMap((from) =>
  SLIDE_KEYS.filter((to) => to !== from).map((to) => [from, to] as const),
);

describe("resolveTransition: every ordered pair of slide keys", () => {
  it("covers every ordered pair", () => {
    expect(pairs).toHaveLength(SLIDE_KEYS.length * (SLIDE_KEYS.length - 1));
  });

  it.each(pairs)("%s to %s: a finite plan with t0Ms <= totalMs, layers <= 2 and the flood as fallback", (from, to) => {
    for (const dir of ["fwd", "back"] as const) {
      const plan = resolveTransition(input(from, to, { dir }));
      expect(plan.fallback).toBe("flood");
      expect(plan.dir).toBe(dir);
      expect(Number.isFinite(plan.t0Ms)).toBe(true);
      expect(Number.isFinite(plan.totalMs)).toBe(true);
      expect(plan.t0Ms).toBeLessThanOrEqual(plan.totalMs);
      expect(plan.exitMs).toBeLessThanOrEqual(plan.t0Ms);
      expect(plan.layers).toBeLessThanOrEqual(2);
      expect(plan.reason.length).toBeGreaterThan(0);
    }
  });

  it.each(pairs)("%s to %s: with no hand-off measured the plan is the flood", (from, to) => {
    expect(resolveTransition(input(from, to)).kind).toBe("flood");
  });

  it("an unknown slide id (a screen or a variant not in the table) still floods", () => {
    const plan = resolveTransition(input("brand-new-screen", "another-new-screen"));
    expect(plan.kind).toBe("flood");
  });
});

describe("the flood plan", () => {
  it("keeps today's numbers: exit 280, T0 and end at 930", () => {
    const plan = floodPlan("fwd", "test");
    expect(plan).toMatchObject({ kind: "flood", exitMs: SHARED.exitMs, t0Ms: SHARED.floodTotalMs, totalMs: SHARED.floodTotalMs, handoff: null });
  });
  it("runs down on back", () => {
    expect(resolveTransition(input("totals", "intro", { dir: "back" })).dir).toBe("back");
  });
});

describe("reduced motion and no WAAPI", () => {
  it.each(pairs)("%s to %s: reduced is an instant cut with no layers", (from, to) => {
    const plan = resolveTransition(input(from, to, { reduced: true }));
    expect(plan).toMatchObject({ kind: "cut", exitMs: 0, t0Ms: 0, totalMs: 0, layers: 0, handoff: null });
    expect(plan.reason).toContain("reduced");
  });
  it("no WAAPI (jsdom, old engines) is the same instant cut, with its own reason", () => {
    const plan = resolveTransition(input("intro", "totals", { canAnimate: false }));
    expect(plan).toMatchObject({ kind: "cut", totalMs: 0 });
    expect(plan.reason).toContain("waapi");
  });
  it("reduced wins over a matching rule", () => {
    const rule = (): ReturnType<typeof floodPlan> => floodPlan("fwd", "rule");
    TRANSITION_RULES.push(rule);
    try {
      expect(resolveTransition(input("intro", "totals", { reduced: true })).kind).toBe("cut");
    } finally {
      TRANSITION_RULES.splice(TRANSITION_RULES.indexOf(rule), 1);
    }
  });
});

describe("rules (where T1 plugs in)", () => {
  it("the first rule that returns a plan wins, a null falls through, an empty table floods", () => {
    expect(TRANSITION_RULES).toHaveLength(0);
    const grow = { ...floodPlan("fwd", "grow rule"), kind: "grow" as const };
    const skip = (): null => null;
    const match = (): typeof grow => grow;
    TRANSITION_RULES.push(skip, match);
    try {
      expect(resolveTransition(input("intro", "totals")).kind).toBe("grow");
    } finally {
      TRANSITION_RULES.length = 0;
    }
  });
  it("a rule that throws, or returns a plan that breaks the budget, falls back to the flood with the reason", () => {
    const boom = (): never => {
      throw new Error("bad measure");
    };
    TRANSITION_RULES.push(boom);
    try {
      const plan = resolveTransition(input("intro", "totals"));
      expect(plan.kind).toBe("flood");
      expect(plan.reason).toContain("bad measure");
    } finally {
      TRANSITION_RULES.length = 0;
    }
    const heavy = (): ReturnType<typeof floodPlan> => ({ ...floodPlan("fwd", "x"), kind: "grow", layers: 3 });
    TRANSITION_RULES.push(heavy);
    try {
      const plan = resolveTransition(input("intro", "totals"));
      expect(plan.kind).toBe("flood");
      expect(plan.reason).toContain("layers");
    } finally {
      TRANSITION_RULES.length = 0;
    }
  });
});

describe("cut and fade plans", () => {
  it("a cut on a beat exits in 80 ms and lands at about 100 ms", () => {
    expect(cutPlan("fwd", "beat", 80)).toMatchObject({ kind: "cut", exitMs: 80, t0Ms: 100, totalMs: 100 });
  });
  it("the fade is the 150 ms crossfade of SHARED.reducedFadeMs", () => {
    expect(fadePlan("fwd", "test")).toMatchObject({ kind: "fade", exitMs: 0, t0Ms: SHARED.reducedFadeMs, totalMs: SHARED.reducedFadeMs });
  });
});
