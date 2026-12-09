// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { calendarCells, RHYTHM_CELL_MAX_PX, rhythmLayout, RhythmSlide } from "@/components/slides/RhythmSlide";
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
    [1, "2026-01-01", "rows", 7, 1],
    [7, "2026-01-05", "rows", 7, 1],
    [7, "2026-01-01", "rows", 7, 2],
    [21, "2026-01-01", "rows", 7, 4],
    [60, "2026-01-01", "columns", 9, 7],
    [365, "2026-01-01", "columns", 53, 7],
  ] as const)("%i days from %s: %s, %i x %i", (count, start, flow, cols, rows) => {
    const g = geometry(count, start, BOX_375);
    expect(g.flow).toBe(flow);
    expect(g.cols).toBe(cols);
    expect(g.rows).toBe(rows);
  });

  it.each([1, 7, 21, 60, 365])("%i days: dots never above the cap, the grid never wider than its box or taller than 120 px", (count) => {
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
