import { describe, expect, it } from "vitest";
import {
  COUNT_DURATION_MS,
  COUNT_EASE_MS,
  COUNT_EASE_START_MS,
  COUNT_HOLD_MS,
  buildCountPlan,
  countFraction,
  countSteps,
  countTextAt,
} from "@/lib/motion/count-curve";
import { formatCount, formatMoney, formatMultiple, formatPercent } from "@/lib/content/format";

function signedMoney(value: number): string {
  const sign = value >= 0 ? "+" : "-";
  return `${sign}${formatMoney(value)}`;
}

describe("count curve constants", () => {
  it("keeps the g-1 shape, compressed by R1-03 (hold 80, land 1,000)", () => {
    expect(COUNT_HOLD_MS).toBe(80);
    expect(COUNT_DURATION_MS).toBe(1000);
    expect(COUNT_EASE_MS).toBe(300);
    expect(COUNT_EASE_START_MS).toBe(COUNT_DURATION_MS - COUNT_EASE_MS);
  });
});

describe("countFraction", () => {
  it("is 0 at the start and exactly 1 at COUNT_DURATION_MS and after", () => {
    expect(countFraction(0)).toBe(0);
    expect(countFraction(COUNT_DURATION_MS)).toBe(1);
    expect(countFraction(5000)).toBe(1);
    expect(countFraction(-50)).toBe(0);
  });

  it("holds zero for the first COUNT_HOLD_MS", () => {
    expect(countFraction(COUNT_HOLD_MS - 1)).toBe(0);
    expect(countFraction(COUNT_HOLD_MS)).toBe(0);
    expect(countFraction(COUNT_HOLD_MS + 40)).toBeGreaterThan(0);
  });

  it("is monotonic and never passes 1 (no overshoot), sampled every 4 ms", () => {
    let previous = 0;
    for (let t = 0; t <= 2000; t += 4) {
      const f = countFraction(t);
      expect(f).toBeGreaterThanOrEqual(previous);
      expect(f).toBeLessThanOrEqual(1);
      previous = f;
    }
  });

  it("is near-linear before the ease segment and decelerates inside it", () => {
    const early = countFraction(COUNT_HOLD_MS + 200) - countFraction(COUNT_HOLD_MS + 100);
    const mid = countFraction(COUNT_HOLD_MS + 500) - countFraction(COUNT_HOLD_MS + 400);
    expect(mid / early).toBeCloseTo(1, 5);
    const slowStart = countFraction(COUNT_EASE_START_MS + 100) - countFraction(COUNT_EASE_START_MS);
    const slowEnd = countFraction(COUNT_DURATION_MS) - countFraction(COUNT_DURATION_MS - 100);
    expect(slowEnd).toBeLessThan(slowStart / 2);
  });

  it("has no velocity jump where the ease starts", () => {
    const before = countFraction(COUNT_EASE_START_MS) - countFraction(COUNT_EASE_START_MS - 1);
    const after = countFraction(COUNT_EASE_START_MS + 1) - countFraction(COUNT_EASE_START_MS);
    expect(Math.abs(after - before)).toBeLessThan(1e-5);
  });
});

describe("countSteps", () => {
  it("steps in whole units, monotonic, never past the total, exact at the end", () => {
    const total = 5245;
    let previous = 0;
    for (let t = 0; t <= 2000; t += 8) {
      const s = countSteps(t, total);
      expect(Number.isInteger(s)).toBe(true);
      expect(s).toBeGreaterThanOrEqual(previous);
      expect(s).toBeLessThanOrEqual(total);
      previous = s;
    }
    expect(countSteps(COUNT_DURATION_MS, total)).toBe(total);
  });

  it("stays below the total until the landing time", () => {
    expect(countSteps(COUNT_DURATION_MS - 1, 5245)).toBeLessThan(5245);
  });
});

describe("buildCountPlan and countTextAt", () => {
  const cases: ReadonlyArray<{ readonly name: string; readonly final: string }> = [
    { name: "+$5,245", final: signedMoney(5245) },
    { name: "-$3,714", final: signedMoney(-3714) },
    { name: "$5.7K", final: formatMoney(5700) },
    { name: "14x", final: formatMultiple(14.2) },
    { name: "640", final: formatCount(640) },
    { name: "0", final: formatCount(0) },
    { name: "-$1.8K", final: signedMoney(-1800) },
    { name: "62%", final: formatPercent(0.62) },
    { name: "12.4K", final: formatCount(12_400) },
    { name: "3.4x", final: formatMultiple(3.4) },
    { name: "$4.20", final: formatMoney(4.2) },
  ];

  for (const c of cases) {
    it(`${c.name}: final frame is the formatter's string, sign and unit show from t=0`, () => {
      const plan = buildCountPlan(c.final);
      expect(countTextAt(plan, COUNT_DURATION_MS)).toBe(c.final);
      expect(countTextAt(plan, 99_999)).toBe(c.final);
      const first = countTextAt(plan, 0);
      expect(first.length).toBeGreaterThan(0);
      const nonDigits = (s: string): string => s.replace(/[\d,.]/g, "");
      expect(nonDigits(first)).toBe(nonDigits(c.final));
    });
  }

  it("keeps the minus and the dollar on frame 1 and counts only the magnitude", () => {
    const plan = buildCountPlan("-$3,714");
    expect(countTextAt(plan, 0)).toBe("-$0");
    const mid = countTextAt(plan, 1000);
    expect(mid.startsWith("-$")).toBe(true);
  });

  it("steps $5.7K by 0.1K and keeps the K", () => {
    const plan = buildCountPlan("$5.7K");
    expect(countTextAt(plan, 0)).toBe("$0.0K");
    const seen = new Set<string>();
    for (let t = 0; t < COUNT_DURATION_MS; t += 8) {
      const text = countTextAt(plan, t);
      expect(text).toMatch(/^\$\d\.\dK$/);
      seen.add(text);
    }
    expect(seen.size).toBeLessThanOrEqual(58);
    expect(seen.has("$5.7K")).toBe(false);
  });

  it("steps whole dollars by 1 and groups thousands from the first digit that needs it", () => {
    const plan = buildCountPlan("+$5,245");
    for (let t = 0; t < COUNT_DURATION_MS; t += 8) {
      expect(countTextAt(plan, t)).toMatch(/^\+\$\d{1,3}(,\d{3})?$/);
    }
  });

  it("does not count a zero or an unparseable string", () => {
    expect(buildCountPlan("0").countable).toBe(false);
    expect(buildCountPlan("no digits").countable).toBe(false);
    expect(countTextAt(buildCountPlan("0"), 0)).toBe("0");
    expect(countTextAt(buildCountPlan("no digits"), 0)).toBe("no digits");
  });
});
