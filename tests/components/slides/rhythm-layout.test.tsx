// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { calendarCells, RHYTHM_CELL_MAX_PX, RHYTHM_STRIP_UNDER_DAYS, rhythmLayout, RhythmSlide, stripLabel } from "@/components/slides/RhythmSlide";
import { SettleProvider } from "@/components/stage/SettleProvider";
import { rhythmView } from "./n1-fixtures";

// R1-09: DNfu's 21-day window (January 1 to 21, every day traded) drew 20 px dots with an outer ring as four week
// columns, a staircase that pushed the sentence under the MORE fade even at 1280x800. jsdom has no layout, so the
// geometry is checked as math: the grid the CSS builds (capped tracks that shrink to the box) for each window length.

afterEach(cleanup);

/** The slide's content box at 375 px wide (24 px side padding). */
const BOX_375 = 327;
/** The grid's max-width (28rem) on a wide screen. */
const BOX_WIDE = 448;
/** The tallest the calendar may be and still leave the sentence above the fold at 375x667. */
const MAX_HEIGHT_PX = 120;

function daysFrom(start: string, count: number): { date: string; swaps: number }[] {
  const base = Date.parse(start);
  return Array.from({ length: count }, (_, i) => ({ date: new Date(base + i * 86_400_000).toISOString().slice(0, 10), swaps: 1 }));
}

function geometry(count: number, start: string, box: number): { cell: number; width: number; height: number; flow: string; cols: number; rows: number } {
  const days = daysFrom(start, count);
  const cells = calendarCells(days, days[0]?.date, days[days.length - 1]?.date);
  const layout = rhythmLayout(cells.length, cells[0]?.weekday ?? 0);
  const cell = Math.min(RHYTHM_CELL_MAX_PX, (box - (layout.cols - 1) * layout.gapPx) / layout.cols);
  return {
    cell,
    width: layout.cols * cell + (layout.cols - 1) * layout.gapPx,
    height: layout.rows * cell + (layout.rows - 1) * layout.gapPx,
    flow: layout.flow,
    cols: layout.cols,
    rows: layout.rows,
  };
}

describe("rhythmLayout: a clean calendar for any window", () => {
  it.each([
    // [days, first day, flow, cols, rows]
    // R2-12: under 14 days, one row of day cells whatever the weekday (5 days from a Thursday used to wrap).
    [1, "2026-01-01", "strip", 1, 1],
    [5, "2026-01-01", "strip", 5, 1],
    [7, "2026-01-05", "strip", 7, 1],
    [7, "2026-01-01", "strip", 7, 1],
    [13, "2026-01-01", "strip", 13, 1],
    [14, "2026-01-01", "rows", 7, 3],
    [21, "2026-01-01", "rows", 7, 4],
    [42, "2026-01-05", "rows", 7, 6],
    [60, "2026-01-01", "columns", 9, 7],
    [365, "2026-01-01", "columns", 53, 7],
  ] as const)("%i days from %s: %s, %i x %i", (count, start, flow, cols, rows) => {
    const g = geometry(count, start, BOX_375);
    expect(g.flow).toBe(flow);
    expect(g.cols).toBe(cols);
    expect(g.rows).toBe(rows);
  });

  it.each([1, 5, 7, 13, 14, 21, 60, 365])("%i days: dots never above the cap, the grid never wider than its box or taller than 120 px", (count) => {
    for (const box of [BOX_375, BOX_WIDE]) {
      const g = geometry(count, "2026-01-01", box);
      expect(g.cell).toBeLessThanOrEqual(RHYTHM_CELL_MAX_PX);
      expect(g.cell).toBeGreaterThanOrEqual(3);
      expect(g.width).toBeLessThanOrEqual(box);
      expect(g.height).toBeLessThanOrEqual(MAX_HEIGHT_PX);
    }
  });

  it("the stylesheet caps every track at RHYTHM_CELL_MAX_PX and draws the lit ring inside the dot", () => {
    const css = readFileSync("components/slides/rhythm.css", "utf8");
    const cap = /minmax\(0,\s*(\d+(?:\.\d+)?)rem\)/.exec(css);
    expect(Number(cap?.[1]) * 16).toBe(RHYTHM_CELL_MAX_PX);
    expect(css).toMatch(/box-shadow:\s*inset/);
    expect(css).not.toMatch(/box-shadow:\s*0 0 0/);
  });
});

describe("RhythmSlide renders the layout", () => {
  function mount(count: number, start: string): HTMLElement {
    const days = daysFrom(start, count);
    const end = days[days.length - 1]?.date ?? start;
    const view = { ...rhythmView, data: { ...rhythmView.data!, activeDays: count, days, windowStart: start, windowEnd: end } };
    return render(
      <SettleProvider settled>
        <RhythmSlide view={view} />
      </SettleProvider>,
    ).container;
  }

  it.each([1, 5, 13])("%i days: one row of day cells, no weekday padding, a short date under every dot (R2-12)", (count) => {
    const c = mount(count, "2026-01-01");
    const grid = c.querySelector<HTMLElement>(".rhythm-grid");
    expect(grid?.dataset.flow).toBe("strip");
    expect(grid?.style.getPropertyValue("--rhythm-cols")).toBe(String(count));
    // No empty weekday slots: every child of the grid is a day cell.
    expect(grid?.children).toHaveLength(count);
    expect(c.querySelectorAll(".rhythm-cell")).toHaveLength(count);
    expect(c.querySelectorAll("[data-day]")).toHaveLength(count);
    const labels = Array.from(c.querySelectorAll(".rhythm-day-label")).map((l) => l.textContent);
    expect(labels).toHaveLength(count);
    expect(labels[0]).toBe("Jan 1");
    expect(labels.slice(1)).toEqual(Array.from({ length: count - 1 }, (_, i) => String(i + 2)));
    // Each dot sits in its own cell, over its own label.
    for (const cell of Array.from(c.querySelectorAll(".rhythm-cell"))) {
      expect(cell.querySelectorAll("[data-day]")).toHaveLength(1);
      expect(cell.querySelectorAll(".rhythm-day-label")).toHaveLength(1);
    }
  });

  it("14 days is the first window drawn as the calendar again", () => {
    expect(RHYTHM_STRIP_UNDER_DAYS).toBe(14);
    const c = mount(14, "2026-01-01");
    expect(c.querySelector<HTMLElement>(".rhythm-grid")?.dataset.flow).toBe("rows");
    expect(c.querySelectorAll(".rhythm-day-label")).toHaveLength(0);
  });

  it("strip labels: the short date on the first day and on the first of a month, the day number elsewhere", () => {
    expect(stripLabel("2026-01-30", true)).toBe("Jan 30");
    expect(stripLabel("2026-01-31", false)).toBe("31");
    expect(stripLabel("2026-02-01", false)).toBe("Feb 1");
    expect(stripLabel("2026-02-02", false)).toBe("2");
  });

  it("the strip stylesheet keeps the dot at the cap inside a wider labelled track", () => {
    const css = readFileSync("components/slides/rhythm.css", "utf8");
    expect(css).toMatch(/\.rhythm-grid\[data-flow="strip"\]/);
    expect(css).toMatch(/\.rhythm-cell \.rhythm-dot \{[^}]*width: min\(100%, 0\.875rem\)/);
    expect(css).toMatch(/\.rhythm-day-label \{[^}]*white-space: nowrap/);
  });

  it("21 days (DNfu): a wall calendar, seven columns, one dot per day, all lit", () => {
    const c = mount(21, "2026-01-01");
    const grid = c.querySelector<HTMLElement>(".rhythm-grid");
    expect(grid?.dataset.flow).toBe("rows");
    expect(grid?.style.getPropertyValue("--rhythm-cols")).toBe("7");
    expect(c.querySelectorAll("[data-day]")).toHaveLength(21);
    expect(c.querySelectorAll('[data-lit="true"]')).toHaveLength(21);
    // January 1 2026 is a Thursday: three empty Monday-to-Wednesday slots come first.
    expect(grid?.children).toHaveLength(24);
  });

  it("365 days: weeks as columns, 53 of them, 2 px gaps", () => {
    const c = mount(365, "2026-01-01");
    const grid = c.querySelector<HTMLElement>(".rhythm-grid");
    expect(grid?.dataset.flow).toBe("columns");
    expect(grid?.style.getPropertyValue("--rhythm-cols")).toBe("53");
    expect(grid?.style.getPropertyValue("--rhythm-gap")).toBe("2px");
    expect(c.querySelectorAll("[data-day]")).toHaveLength(365);
  });
});
