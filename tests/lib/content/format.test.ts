import { describe, expect, it } from "vitest";
import {
  formatCount,
  formatDate,
  formatDuration,
  formatMoney,
  formatMultiple,
  formatPercent,
  truncateDisplay,
} from "@/lib/content/format";

describe("formatMoney", () => {
  it("follows the copy doc formats", () => {
    expect(formatMoney(842)).toBe("$842");
    expect(formatMoney(1200)).toBe("$1.2K");
    expect(formatMoney(3_400_000)).toBe("$3.4M");
    expect(formatMoney(4.2)).toBe("$4.20");
    expect(formatMoney(12_400)).toBe("$12K");
  });
  it("never prints $1000 or $1000K at a rounding edge", () => {
    expect(formatMoney(999.6)).toBe("$1K");
    expect(formatMoney(999_600)).toBe("$1M");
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
