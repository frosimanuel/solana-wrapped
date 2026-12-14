"use client";

import "./rhythm.css";
import { Rise, shortDate, useN1Phase } from "@/components/slides/N1Parts";
import { EmptyState } from "@/components/slides/states";
import { WrappedHero } from "@/components/slides/WrappedHero";
import { useBeat } from "@/components/stage/use-beat";
import { ClipBand, clipFor } from "@/components/motion/ClipBand";
import type { RhythmSlide as View } from "@/lib/slides/view-model";

const DAY_MS = 86_400_000;
interface DaySwaps {
  readonly date: string;
  readonly swaps: number;
}

interface Cell {
  readonly date: string;
  readonly lit: boolean;
  /** Trades that day (0 for a quiet day). */
  readonly swaps: number;
  /** Monday-first weekday, 0..6: pads the first column so a column is a real week. */
  readonly weekday: number;
}

function isoOf(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

/** Every real UTC day from `start` to `end`, flagged lit when it is an active day. Pure. */
export function calendarCells(days: readonly DaySwaps[], windowStart?: string, windowEnd?: string): readonly Cell[] {
  if (days.length === 0) return [];
  const sorted = days.map((d) => d.date).sort();
  const first = windowStart ?? sorted[0] ?? "";
  const last = windowEnd ?? sorted[sorted.length - 1] ?? "";
  const active = new Map(days.map((d) => [d.date, d.swaps] as const));
  const cells: Cell[] = [];
  for (let ms = Date.parse(first); ms <= Date.parse(last); ms += DAY_MS) {
    const date = isoOf(ms);
    const weekday = (new Date(ms).getUTCDay() + 6) % 7;
    cells.push({ date, lit: active.has(date), swaps: active.get(date) ?? 0, weekday });
  }
  return cells;
}

/** How strong a lit dot is, 1 to 3, by that day's trades against the busiest day (R3: the dots read faint and all alike). Pure. */
export function dotLevel(swaps: number, maxSwaps: number): 1 | 2 | 3 {
  if (maxSwaps <= 0) return 1;
  const share = swaps / maxSwaps;
  if (share > 2 / 3) return 3;
  if (share > 1 / 3) return 2;
  return 1;
}

/** Windows shorter than this many days draw one row of day cells with short dates, no calendar weeks (R2-12). */
export const RHYTHM_STRIP_UNDER_DAYS = 14;
/** Above this many grid slots (padding included) the calendar turns: weeks become columns instead of rows. */
export const RHYTHM_ROWS_MAX_SLOTS = 42;
/** The largest a dot ever gets, in px. rhythm.css caps every track at this (0.875rem). */
export const RHYTHM_CELL_MAX_PX = 14;

export interface RhythmLayout {
  /**
   * "strip": one row of day cells, each with its short date, no weekday padding. "rows": a wall calendar, one row per
   * week, Monday first. "columns": one column per week, Monday on top.
   */
  readonly flow: "strip" | "rows" | "columns";
  readonly cols: number;
  readonly rows: number;
  readonly gapPx: number;
}

/**
 * The label under a strip cell: the short date ("Jan 1") on the first day and on the first of a month, the day number
 * alone on the others, so 13 labels fit a 375 px screen. Pure.
 */
export function stripLabel(date: string, isFirst: boolean): string {
  const day = Number(date.slice(8, 10));
  if (isFirst || day === 1) return shortDate(date);
  return String(day);
}

/**
 * The calendar's shape for `cellCount` real days after `pad` empty weekday slots. Pure. A window of up to six weeks reads
 * as a wall calendar (seven columns, a row per week); a longer one turns, so a year is 53 short columns of seven. The
 * tracks are capped (RHYTHM_CELL_MAX_PX) and shrink with the box, so no window ever draws dots bigger than that or
 * wider than its box (R1-09: a 21-day window drew 20 px dots in a staircase that pushed the sentence off screen).
 */
export function rhythmLayout(cellCount: number, pad: number): RhythmLayout {
  // R2-12: a 5-day window drew as a calendar week that wrapped (four dots, then one alone on the next row). Under two
  // weeks there is no week to show: the days sit in one row, in order, each with its date under it.
  if (cellCount < RHYTHM_STRIP_UNDER_DAYS) return { flow: "strip", cols: Math.max(1, cellCount), rows: 1, gapPx: 4 };
  const slots = Math.max(0, pad) + Math.max(0, cellCount);
  if (slots <= RHYTHM_ROWS_MAX_SLOTS) {
    return { flow: "rows", cols: 7, rows: Math.max(1, Math.ceil(slots / 7)), gapPx: 4 };
  }
  const cols = Math.ceil(slots / 7);
  const gapPx = cols > 26 ? 2 : 3;
  return { flow: "columns", cols, rows: 7, gapPx };
}

/**
 * RHYTHM, "Your rhythm" (pink field). The active-day count is the hero over a calendar of real days: one DOM dot per
 * day of the window, lit on the days with a swap. Lit dots switch on at the reveal (all at once when settled).
 */
/** The rhythm screen's generated clip, or null until it ships. */
const RHYTHM_CLIP = clipFor("rhythm");

export function RhythmSlide({ view }: { readonly view: View }): React.JSX.Element {
  const { settled, beatOn, revealed, setupOn } = useN1Phase();
  const { active } = useBeat();
  const d = view.data;
  if (d === null) {
    return (
      <>
        <h2 className="sr-only">{view.label}</h2>
        <EmptyState text={view.emptyText ?? ""} />
      </>
    );
  }
  const cells = calendarCells(d.days, d.windowStart, d.windowEnd);
  const weekPad = cells[0]?.weekday ?? 0;
  const layout = rhythmLayout(cells.length, weekPad);
  const isStrip = layout.flow === "strip";
  const pad = isStrip ? 0 : weekPad;
  const maxSwaps = cells.reduce((best, c) => Math.max(best, c.swaps), 0);
  const gridStyle = {
    "--rhythm-cols": layout.cols,
    "--rhythm-gap": `${layout.gapPx}px`,
    opacity: beatOn ? 1 : 0,
    transition: settled ? "none" : "opacity 400ms var(--arrival-ease)",
  } as React.CSSProperties;
  return (
    <div data-testid="rhythm" className="relative flex min-h-full flex-col gap-6">
      <h2 className="sr-only">{view.label}</h2>
      <Rise shown={setupOn} settled={settled} className="type-sentence">
        {view.setup}
      </Rise>
      {view.hero === null ? <p className="type-headline">{`${d.activeDays} active days`}</p> : <WrappedHero hero={view.hero} />}
      {/* The strand of beads (motion-objects.md screen 6): the feeling; the day strip below stays the exact record. */}
      <ClipBand asset={RHYTHM_CLIP} active={active} testId="rhythm-clip" className="min-h-0 -mt-6" />
      {cells.length === 0 ? null : (
        <div aria-hidden="true" className="rhythm-grid" data-flow={layout.flow} style={gridStyle}>
          {Array.from({ length: pad }, (_, i) => (
            <span key={`pad-${i}`} />
          ))}
          {cells.map((c, i) => {
            const dot = (
              <span
                key={c.date}
                data-day={c.date}
                data-lit={c.lit && revealed ? "true" : "false"}
                data-level={c.lit ? dotLevel(c.swaps, maxSwaps) : undefined}
                className="rhythm-dot"
                style={{ transition: settled ? "none" : "background 300ms var(--arrival-ease)" }}
              />
            );
            if (!isStrip) return dot;
            return (
              <span key={c.date} className="rhythm-cell">
                {dot}
                <span className="rhythm-day-label">{stripLabel(c.date, i === 0)}</span>
              </span>
            );
          })}
        </div>
      )}
      <Rise shown={revealed} settled={settled} delayMs={200} className="type-sentence">
        {d.sentence}
      </Rise>
      {d.streak === null || d.streak.days < 2 ? null : (
        <Rise shown={revealed} settled={settled} delayMs={300} className="type-tag">
          {`Longest streak: ${d.streak.days} days, ${shortDate(d.streak.from)} to ${shortDate(d.streak.to)}`}
        </Rise>
      )}
    </div>
  );
}
