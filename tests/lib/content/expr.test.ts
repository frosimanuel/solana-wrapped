import { describe, expect, it } from "vitest";
import { evaluateWhen, firstMetricName } from "@/lib/content/expr";

describe("evaluateWhen", () => {
  const m = { "totals.swaps": 12, "totals.volumeUsd": 50, "loss.exists": false, "pnl.totalUsd": -10 };

  it("evaluates comparisons and boolean operators", () => {
    expect(evaluateWhen("totals.swaps >= 2 && totals.volumeUsd < 100", m)).toBe(true);
    expect(evaluateWhen("totals.swaps == 0", m)).toBe(false);
    expect(evaluateWhen("totals.swaps >= 100 && totals.volumeUsd < 100", m)).toBe(false);
  });

  it("supports negation and abs()", () => {
    expect(evaluateWhen("!loss.exists && totals.swaps >= 5", m)).toBe(true);
    expect(evaluateWhen("abs(pnl.totalUsd) < 25 && totals.swaps >= 5", m)).toBe(true);
  });

  it("reads negative number literals", () => {
    expect(evaluateWhen("pnl.totalUsd <= -5 && pnl.totalUsd > -10000", m)).toBe(true);
    expect(evaluateWhen("pnl.totalUsd <= -50", m)).toBe(false);
  });

  it("supports parentheses and ||", () => {
    expect(evaluateWhen("(totals.swaps == 1 || totals.swaps == 12) && totals.volumeUsd < 100", m)).toBe(true);
  });

  it("returns undefined when a referenced metric is missing (suppress, never soften)", () => {
    expect(evaluateWhen("win.usd >= 50", m)).toBeUndefined();
    expect(evaluateWhen("!win.exists", m)).toBeUndefined();
  });

  it("is false when a known false operand short-circuits an unknown one", () => {
    expect(evaluateWhen("totals.swaps == 0 && win.usd >= 50", m)).toBe(false);
  });

  it("throws on syntax it does not know", () => {
    expect(() => evaluateWhen("totals.swaps >=", m)).toThrow();
    expect(() => evaluateWhen("totals.swaps ~ 3", m)).toThrow();
  });
});

describe("firstMetricName", () => {
  it("returns the first metric named, the magnitude for tie-breaks", () => {
    expect(firstMetricName("abs(pnl.totalUsd) < 25 && totals.swaps >= 5")).toBe("pnl.totalUsd");
    expect(firstMetricName("!loss.exists && totals.swaps >= 5")).toBe("loss.exists");
  });
});
