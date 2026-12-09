"use client";

import { useEffect, useRef } from "react";
import { WrappedHero } from "@/components/slides/WrappedHero";
import { Rise } from "@/components/slides/n3-rise";
import { useBeat } from "@/components/stage/use-beat";
import { ClipBand, clipFor } from "@/components/motion/ClipBand";
import type { SolCard, SolYearSlide as View } from "@/lib/slides/view-model";

const DRAW_MS = 900;
const CANVAS_HEIGHT = 132;
const PAD = 10;
const FALLBACK_INK = "#f3ead6";
const FALLBACK_ACCENT = "#ff8a6b";

type Point = readonly [string, number];

interface LineProps {
  readonly points: readonly Point[];
  readonly drawing: boolean;
  readonly settled: boolean;
  readonly label: string;
}

function colorOf(el: HTMLElement, name: string, fallback: string): string {
  const v = getComputedStyle(el).getPropertyValue(name).trim();
  return v === "" ? fallback : v;
}

/** Draw the first `progress` share of the points as one line, scaled to the canvas, on a backing store sized for dpr. */
function drawLine(canvas: HTMLCanvasElement, points: readonly Point[], progress: number): void {
  const ctx = canvas.getContext("2d");
  if (ctx === null || ctx === undefined) return;
  const dpr = window.devicePixelRatio || 1;
  const cssW = canvas.clientWidth || 327;
  const cssH = canvas.clientHeight || CANVAS_HEIGHT;
  canvas.width = Math.round(cssW * dpr);
  canvas.height = Math.round(cssH * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, cssW, cssH);
  const values = points.map((p) => p[1]);
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  const span = hi - lo === 0 ? 1 : hi - lo;
  const xOf = (i: number): number => PAD + (points.length === 1 ? 0 : (i / (points.length - 1)) * (cssW - 2 * PAD));
  const yOf = (v: number): number => cssH - PAD - ((v - lo) / span) * (cssH - 2 * PAD);
  const last = Math.max(0, Math.min(points.length - 1, Math.round(progress * (points.length - 1))));
  ctx.lineWidth = 2.5;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.strokeStyle = colorOf(canvas, "--ink", FALLBACK_INK);
  ctx.beginPath();
  for (let i = 0; i <= last; i += 1) {
    const point = points[i];
    if (point === undefined) continue;
    if (i === 0) ctx.moveTo(xOf(i), yOf(point[1]));
    else ctx.lineTo(xOf(i), yOf(point[1]));
  }
  ctx.stroke();
  const tip = points[last];
  if (tip !== undefined) {
    ctx.fillStyle = colorOf(canvas, "--accent", FALLBACK_ACCENT);
    ctx.beginPath();
    ctx.arc(xOf(last), yOf(tip[1]), 4.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** SOL's daily price as a canvas line from the view's points (one vertex per point). Draws in during the beat; settled draws it whole. */
function SolLine({ points, drawing, settled, label }: LineProps): React.JSX.Element {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (canvas === null || points.length === 0) return;
    if (settled || !drawing) {
      drawLine(canvas, points, settled ? 1 : 0);
      return;
    }
    let frame = 0;
    const startedAt = performance.now();
    function step(now: number): void {
      const progress = Math.min(1, (now - startedAt) / DRAW_MS);
      if (canvas !== null) drawLine(canvas, points, progress);
      if (progress < 1) frame = requestAnimationFrame(step);
    }
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [points, drawing, settled]);
  return (
    <canvas
      ref={ref}
      role="img"
      aria-label={label}
      data-points={points.length}
      className="block h-[132px] w-full [@media(max-height:820px)]:h-[72px]"
      style={{ color: "var(--ink)" }}
    />
  );
}

function Comparison({ sol, shown, settled }: { readonly sol: SolCard; readonly shown: boolean; readonly settled: boolean }): React.JSX.Element {
  const rows = [
    { label: sol.yoursLabel, value: sol.yours },
    { label: sol.holdLabel, value: sol.ifSol },
    { label: "Difference", value: sol.differenceSigned },
  ];
  return (
    <section data-testid="solyear-comparison" className="relative flex flex-col gap-1">
      <Rise shown={shown} settled={settled} delayMs={300} className="type-tag">
        {sol.sectionLabel}
      </Rise>
      <dl className="flex flex-col">
        {rows.map((row, i) => (
          <Rise key={row.label} as="div" shown={shown} settled={settled} delayMs={400 + 120 * i} className="flex items-baseline justify-between gap-4 py-1.5 [@media(max-height:820px)]:py-0.5">
            <dt className="type-tag">{row.label}</dt>
            <dd className="type-row-num text-right tabular-nums">{row.value}</dd>
          </Rise>
        ))}
      </dl>
    </section>
  );
}

/** SOL moved less than this (either way) over the window: the level clip. */
const FLAT_MOVE = 0.02;

/** Which SOL clip fits the window's move: first to last point, level under 2%; `isUp` decides when points are missing. */
export function solYearClipId(points: readonly (readonly [string, number])[], isUp: boolean): "solyear-up" | "solyear-down" | "solyear-flat" {
  const first = points[0]?.[1];
  const last = points[points.length - 1]?.[1];
  const hasMove = first !== undefined && last !== undefined && first > 0;
  if (hasMove && Math.abs(last / first - 1) < FLAT_MOVE) return "solyear-flat";
  return isUp ? "solyear-up" : "solyear-down";
}

/**
 * SOL's year: the hero is the view's own ("DOWN 33%"), the line is SOL's daily price drawn on a canvas, and the view's
 * honesty line says it is not the wallet's chart. The held-SOL comparison shows only when the view carries it, with its
 * own window in words (the days you held each token, not the calendar year the hero covers).
 */
export function SolYearSlide({ view }: { readonly view: View }): React.JSX.Element | null {
  const { phase, settled, active } = useBeat();
  const d = view.data;
  if (d === null) return null;
  const revealed = phase === "reveal" || phase === "settled" || settled;
  const beatOn = phase === "beat" || revealed;
  const clip = clipFor(solYearClipId(d.points, d.isUp));
  return (
    <div data-testid="solyear" className={`relative flex flex-col gap-4 [@media(max-height:820px)]:gap-2 ${clip === null ? "" : "min-h-full flex-1"}`}>
      <Rise shown={active || settled} settled={settled} className="type-sentence relative">
        {view.setup}
      </Rise>
      {view.hero === null ? null : <WrappedHero hero={view.hero} />}
      {/* The ball on a ribbon track that ends up, down or level with SOL's move (motion-objects.md, P1). */}
      <ClipBand asset={clip} active={active} testId="solyear-clip" className="min-h-0 -mt-4 [@media(max-height:820px)]:-mt-2" />
      {d.points.length > 1 ? (
        <div className="relative flex flex-col gap-1">
          <SolLine points={d.points} drawing={beatOn} settled={settled} label={d.honestyLine} />
          <div className="type-footer flex justify-between">
            <span>{d.from}</span>
            <span>{d.to}</span>
          </div>
        </div>
      ) : null}
      {/* No "SOL fell 51%" line: the hero already says it (R3-05). */}
      <Rise shown={revealed} settled={settled} delayMs={450} className="type-footer relative">
        {`High ${d.high} · Low ${d.low}`}
      </Rise>
      {d.comparison === null ? null : <Comparison sol={d.comparison} shown={revealed} settled={settled} />}
    </div>
  );
}
