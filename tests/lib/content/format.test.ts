import { describe, expect, it } from "vitest";
import {
  formatCount,
  formatDate,
  formatDuration,
  formatMoney,
  formatMultiple,
  formatDropPct,
  formatPercent,
  truncateDisplay,
} from "@/lib/content/format";

describe("formatMoney", () => {
  it("follows the copy doc formats", () => {
    expect(formatMoney(842)).toBe("$842");
    expect(formatMoney(4.2)).toBe("$4.20");
  });
  it("one precision: whole dollars with separators under $100K, K or M with one decimal from there", () => {
    expect(formatMoney(1200)).toBe("$1,200");
    expect(formatMoney(5245)).toBe("$5,245");
    expect(formatMoney(12_400)).toBe("$12,400");
    expect(formatMoney(99_999.4)).toBe("$99,999");
    expect(formatMoney(100_000)).toBe("$100K");
    expect(formatMoney(123_456)).toBe("$123.5K");
    expect(formatMoney(3_400_000)).toBe("$3.4M");
  });
  it("never prints $1000 or $1000K at a rounding edge", () => {
    expect(formatMoney(999.6)).toBe("$1,000");
    expect(formatMoney(999_960)).toBe("$1M");
    expect(formatMoney(99_999.6)).toBe("$100K");
  });
  it("always positive: the template supplies the sign in words", () => {
    expect(formatMoney(-620)).toBe("$620");
  });
});

describe("formatCount", () => {
  it("uses separators and compacts from 10,000", () => {
    expect(formatCount(1284)).toBe("1,284");
    expect(formatCount(12_400)).toBe("12.4K");
    expect(formatCount(37)).toBe("37");
  });
});

describe("formatMultiple", () => {
  it("keeps one decimal below 10 and none from 10", () => {
    expect(formatMultiple(3.44)).toBe("3.4x");
    expect(formatMultiple(12.2)).toBe("12x");
  });
});

describe("formatDuration", () => {
  it("handles days, weeks and months", () => {
    expect(formatDuration(1)).toBe("1 day");
    expect(formatDuration(4)).toBe("4 days");
    expect(formatDuration(20)).toBe("20 days");
    expect(formatDuration(21)).toBe("3 weeks");
    expect(formatDuration(90)).toBe("3 months");
    expect(formatDuration(150)).toBe("5 months");
  });
});

describe("formatDate", () => {
  it("prints the month and day in UTC, adds the year only outside the period", () => {
    expect(formatDate("2026-03-14T23:30:00Z", 2026)).toBe("March 14");
    expect(formatDate("2025-12-31T23:59:00Z", 2026)).toBe("December 31, 2025");
  });
});

describe("formatPercent and truncateDisplay", () => {
  it("rounds to whole percents", () => {
    expect(formatPercent(0.624)).toBe("62%");
  });
  it("truncates with three dots to the max length", () => {
    expect(truncateDisplay("BONK", 12)).toBe("BONK");
    expect(truncateDisplay("ABCDEFGHIJKLMNOP", 12)).toBe("ABCDEFGHI...");
    expect(truncateDisplay("ABCDEFGHIJKLMNOP", 12)).toHaveLength(12);
  });
});

describe("formatDropPct", () => {
  it("rounds a fall to a whole percent", () => {
    expect(formatDropPct(54.4)).toBe("54%");
    expect(formatDropPct(98.6)).toBe("99%");
  });
  it("never rounds a partial fall up to 100%", () => {
    expect(formatDropPct(99.6)).toBe("99%");
    expect(formatDropPct(99.999)).toBe("99%");
  });
  it("keeps 100% for a price that went to zero", () => {
    expect(formatDropPct(100)).toBe("100%");
  });
});
