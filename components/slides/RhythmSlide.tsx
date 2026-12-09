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
  const active = new Set(sorted);
  const cells: Cell[] = [];
  for (let ms = Date.parse(first); ms <= Date.parse(last); ms += DAY_MS) {
    const date = isoOf(ms);
    const weekday = (new Date(ms).getUTCDay() + 6) % 7;
    cells.push({ date, lit: active.has(date), weekday });
  }
  return cells;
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
  const pad = cells[0]?.weekday ?? 0;
  const cols = Math.ceil((pad + cells.length) / 7);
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
        <div aria-hidden="true" className="rhythm-grid" style={{ "--rhythm-cols": cols, opacity: beatOn ? 1 : 0, transition: settled ? "none" : "opacity 400ms ease-out" } as React.CSSProperties}>
          {Array.from({ length: pad }, (_, i) => (
            <span key={`pad-${i}`} />
          ))}
          {cells.map((c) => (
            <span
              key={c.date}
              data-day={c.date}
              data-lit={c.lit && revealed ? "true" : "false"}
              className="rhythm-dot"
              style={{ transition: settled ? "none" : "background 300ms ease-out" }}
            />
          ))}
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
