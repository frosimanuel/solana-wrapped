"use client";

import { useId } from "react";
import { formatDateShort } from "@/lib/content/format";
import { FIELDS } from "@/lib/design/fields";
import { REPORT_YEAR } from "@/lib/report/constants";
import type { RegretChartView } from "@/lib/slides/regret-chart";

/** Drawing height (viewBox units, and CSS px at full size: about 220 px at 390x844). */
export const REGRET_CHART_HEIGHT = 220;
/** Shorter screens get a shorter chart, so the slide never scrolls at 375x667. */
const CSS_HEIGHT = `clamp(120px, calc(100svh - 624px), ${REGRET_CHART_HEIGHT}px)`;
/** Room above and below the line for the dots and the two labels. */
const PAD_TOP = 34;
const PAD_BOTTOM = 30;
/** viewBox width; x stretches to the content width (preserveAspectRatio none), strokes keep their width. */
const VIEW_W = 1000;
const DAY_MS = 86_400_000;

const DRAW_MS = 600;
const HOLD_MS = 300;
const GHOST_MS = 800;
const LABEL_MS = 300;

/** The card's lavender (the "12x" colour on the share images): the night field's accent. */
const GHOST = FIELDS.night.accent;

export interface RegretChartProps {
  readonly chart: RegretChartView;
  /** The slide's existing sentence, read out for the picture. */
  readonly ariaLabel: string;
  /** The end label's lead: the view's own rise ("12x"), drop ("Fell 78%") or "Stopped trading". */
  readonly endLabel: string;
  /** Start drawing (the slide's reveal). */
  readonly shown: boolean;
  /** Settled or reduced motion: the final frame at first paint, no transition. */
  readonly settled: boolean;
}

interface Pt {
  readonly x: number;
  readonly y: number;
}

function dayOf(iso: string): number {
  return Date.parse(`${iso}T00:00:00Z`) / DAY_MS;
}

function pathOf(points: readonly Pt[]): string {
  return points.map((p, i) => `${i === 0 ? "M" : "L"}${p.x.toFixed(2)} ${p.y.toFixed(2)}`).join(" ");
}

/** Time x (days without trades leave a gap the line crosses), linear y. Pure; exported for tests. */
export function layoutRegretChart(chart: RegretChartView): { readonly pts: readonly Pt[]; readonly saleY: number } {
  const first = chart.points[0];
  const last = chart.points[chart.points.length - 1];
  const x0 = first === undefined ? 0 : dayOf(first.date);
  const span = Math.max(1, (last === undefined ? 0 : dayOf(last.date)) - x0);
  let min = Number.POSITIVE_INFINITY;
  let max = Number.NEGATIVE_INFINITY;
  for (const p of chart.points) {
    min = Math.min(min, p.close);
    max = Math.max(max, p.close);
  }
  const range = max - min > 0 ? max - min : 1;
  const inner = REGRET_CHART_HEIGHT - PAD_TOP - PAD_BOTTOM;
  const pts = chart.points.map((p) => ({ x: ((dayOf(p.date) - x0) / span) * VIEW_W, y: PAD_TOP + (1 - (p.close - min) / range) * inner }));
  const sale = pts[chart.saleIndex];
  return { pts, saleY: sale === undefined ? REGRET_CHART_HEIGHT - PAD_BOTTOM : sale.y };
}

function pct(x: number): string {
  return `${((x / VIEW_W) * 100).toFixed(3)}%`;
}

function pctY(y: number): string {
  return `${((y / REGRET_CHART_HEIGHT) * 100).toFixed(3)}%`;
}

interface DotProps {
  readonly at: Pt;
  readonly color: string;
  readonly visible: boolean;
  readonly settled: boolean;
  readonly delayMs: number;
  readonly testId: string;
}

function Dot({ at, color, visible, settled, delayMs, testId }: DotProps): React.JSX.Element {
  return (
    <span
      data-testid={testId}
      aria-hidden="true"
      className="absolute size-3 rounded-full"
      style={{
        left: pct(at.x),
        top: pctY(at.y),
        background: color,
        boxShadow: "0 0 0 3px var(--field)",
        transform: `translate(-50%, -50%) scale(${visible ? 1 : 0})`,
        transition: settled ? "none" : `transform 240ms var(--arrival-ease) ${delayMs}ms`,
      }}
    />
  );
}

interface LabelProps {
  readonly text: string;
  readonly at: Pt;
  /** Which side of the dot the text sits on. */
  readonly align: "left-of" | "right-of";
  /** Above or below the dot. */
  readonly above: boolean;
  readonly visible: boolean;
  readonly settled: boolean;
  readonly delayMs: number;
  readonly testId: string;
  readonly color?: string;
}

function Label({ text, at, align, above, visible, settled, delayMs, testId, color }: LabelProps): React.JSX.Element {
  const dx = align === "left-of" ? "calc(-100% - 8px)" : "8px";
  const dy = above ? "calc(-100% - 8px)" : "8px";
  return (
    <span
      data-testid={testId}
      className="type-tag absolute whitespace-nowrap"
      style={{
        left: pct(at.x),
        top: pctY(at.y),
        transform: `translate(${dx}, ${dy})`,
        opacity: visible ? 1 : 0,
        ...(color === undefined ? {} : { color }),
        transition: settled ? "none" : `opacity ${LABEL_MS}ms var(--arrival-ease) ${delayMs}ms`,
      }}
    >
      {text}
    </span>
  );
}

/**
 * The one that got away, drawn (wave 2). CoinGecko onchain daily closes: a cream line to the sale, then a dashed
 * lavender ghost line to the peak (or down to the low) over a soft band from the sale level. Two labels, no axis, no
 * figure the slide does not already say. Every value comes from `RegretChartView`, which passed the guard.
 */
export function RegretChart({ chart, ariaLabel, endLabel, shown, settled }: RegretChartProps): React.JSX.Element {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const { pts, saleY } = layoutRegretChart(chart);
  const sale = pts[chart.saleIndex] as Pt;
  const end = chart.peakIndex === null ? null : (pts[chart.peakIndex] ?? null);
  const before = pts.slice(0, chart.saleIndex + 1);
  const after = chart.peakIndex === null ? [] : pts.slice(chart.saleIndex, chart.peakIndex + 1);
  // The band: between the sale's level (a flat line from the sale dot) and the ghost line.
  const bandEnd = after[after.length - 1];
  const band = after.length < 2 || bandEnd === undefined ? "" : `${pathOf(after)} L${bandEnd.x.toFixed(2)} ${saleY.toFixed(2)} Z`;

  const isFinal = settled;
  const drawOn = shown || settled;
  const ghostDelay = DRAW_MS + HOLD_MS;
  const endAt = ghostDelay + GHOST_MS;
  const clipTransition = (ms: number, delay: number): string => (isFinal ? "none" : `transform ${ms}ms cubic-bezier(0.33, 0, 0.2, 1) ${delay}ms`);
  const saleText = `You sold · ${formatDateShort(chart.saleDate, REPORT_YEAR)}`;
  const endDate = chart.peakDate === null ? null : formatDateShort(chart.peakDate, REPORT_YEAR);
  const endText = endDate === null ? endLabel : `${endLabel} · ${endDate}`;
  const isSaleNearRight = sale.x > VIEW_W * 0.6;
  const isUp = chart.direction === "up";
  const stoppedAt: Pt = { x: VIEW_W, y: sale.y };

  return (
    <div
      data-testid="regret-chart"
      data-direction={chart.direction}
      role="img"
      aria-label={ariaLabel}
      className="relative w-full"
      style={{ height: CSS_HEIGHT }}
    >
      <svg aria-hidden="true" className="absolute inset-0 h-full w-full overflow-visible" viewBox={`0 0 ${VIEW_W} ${REGRET_CHART_HEIGHT}`} preserveAspectRatio="none">
        <defs>
          <clipPath id={`${id}-before`}>
            <rect
              x={0}
              y={-20}
              width={sale.x + 1}
              height={REGRET_CHART_HEIGHT + 40}
              style={{ transformBox: "fill-box", transformOrigin: "left", transform: `scaleX(${drawOn ? 1 : 0})`, transition: clipTransition(DRAW_MS, 0) }}
            />
          </clipPath>
          <clipPath id={`${id}-after`}>
            <rect
              x={sale.x}
              y={-20}
              width={Math.max(1, (end?.x ?? sale.x) - sale.x + 1)}
              height={REGRET_CHART_HEIGHT + 40}
              style={{ transformBox: "fill-box", transformOrigin: "left", transform: `scaleX(${drawOn ? 1 : 0})`, transition: clipTransition(GHOST_MS, ghostDelay) }}
            />
          </clipPath>
        </defs>
        {band === "" ? null : <path data-testid="regret-band" d={band} fill={GHOST} fillOpacity={0.16} clipPath={`url(#${id}-after)`} />}
        <path
          data-testid="regret-line"
          d={pathOf(before)}
          fill="none"
          stroke="var(--ink)"
          strokeWidth={2.5}
          strokeLinejoin="round"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
          clipPath={`url(#${id}-before)`}
        />
        {after.length < 2 ? null : (
          <path
            data-testid="regret-ghost"
            d={pathOf(after)}
            fill="none"
            stroke={GHOST}
            strokeWidth={2.5}
            strokeDasharray="6 5"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
            clipPath={`url(#${id}-after)`}
          />
        )}
      </svg>
      <Dot at={sale} color="var(--ink)" visible={drawOn} settled={isFinal} delayMs={DRAW_MS - 80} testId="regret-sale-dot" />
      {end === null ? null : <Dot at={end} color={GHOST} visible={drawOn} settled={isFinal} delayMs={endAt - 80} testId="regret-peak-dot" />}
      <Label
        text={saleText}
        at={sale}
        align={isSaleNearRight ? "left-of" : "right-of"}
        above
        visible={drawOn}
        settled={isFinal}
        delayMs={DRAW_MS}
        testId="regret-sale-label"
      />
      <Label
        text={endText}
        at={end ?? stoppedAt}
        align="left-of"
        above={isUp || end === null}
        color={end === null ? undefined : GHOST}
        visible={drawOn}
        settled={isFinal}
        delayMs={end === null ? DRAW_MS + HOLD_MS : endAt}
        testId="regret-peak-label"
      />
    </div>
  );
}
