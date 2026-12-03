"use client";

import { useEffect, useState } from "react";
import { HeroNumber } from "@/components/slides/HeroNumber";
import { SlideFrame } from "@/components/slides/SlideFrame";
import { useSettled, useSettleSignal } from "@/components/stage/use-settle";
import { BEATS, SHARED } from "@/lib/motion/beats";
import { atStyle, listStyle, mergeStyles } from "@/lib/motion/delays";
import type { PercentileBar, PercentileSlide as View } from "@/lib/slides/view-model";

const MIN_FILL_PCT = 4;
/** The ripple fades from half opacity to nothing (motion.md 4.7). */
const RIPPLE_FROM_OPACITY = 0.5;

export function fillPercent(topPct: number): number {
  return Math.max(MIN_FILL_PCT, 100 - topPct);
}

/** The bar the hero is about: the best rank. It carries the slide's one accent block. */
export function bestBarKey(bars: readonly PercentileBar[]): PercentileBar["key"] | null {
  let best: PercentileBar | null = null;
  for (const bar of bars) {
    if (best === null || bar.topPct < best.topPct) best = bar;
  }
  return best === null ? null : best.key;
}

type RipplePhase = "waiting" | "armed" | "going" | "done";

function osPrefersReducedMotion(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Ripple (g-8, motion.md 4.7): a flat square outline at the marker that grows to 2.4x and fades, once. It starts when
 * the marker has finished staging in. Absent when settled, after a settle tap, and under reduced motion.
 */
export function Ripple({ delayMs }: { readonly delayMs: number }): React.JSX.Element | null {
  const settled = useSettled();
  const signal = useSettleSignal();
  const [baseSignal] = useState(signal);
  const skip = settled || signal > baseSignal || osPrefersReducedMotion();
  const [phase, setPhase] = useState<RipplePhase>("waiting");

  useEffect(() => {
    if (skip) return undefined;
    const arm = setTimeout(() => setPhase("armed"), delayMs);
    return (): void => clearTimeout(arm);
  }, [skip, delayMs]);

  useEffect(() => {
    if (phase !== "armed") return undefined;
    const frame = requestAnimationFrame(() => setPhase("going"));
    return (): void => cancelAnimationFrame(frame);
  }, [phase]);

  useEffect(() => {
    if (phase !== "going") return undefined;
    const done = setTimeout(() => setPhase("done"), SHARED.rippleMs);
    return (): void => clearTimeout(done);
  }, [phase]);

  if (skip || phase === "waiting" || phase === "done") return null;
  const going = phase === "going";
  return (
    <span
      aria-hidden="true"
      data-ripple={phase}
      className="pointer-events-none absolute inset-0 border-2 border-line"
      style={{
        opacity: going ? 0 : RIPPLE_FROM_OPACITY,
        transform: going ? `scale(${SHARED.rippleScaleTo})` : "scale(1)",
        transition: going ? `transform ${SHARED.rippleMs}ms cubic-bezier(0, 0, 0.2, 1), opacity ${SHARED.rippleMs}ms cubic-bezier(0, 0, 0.2, 1)` : "none",
      }}
    />
  );
}

export function PercentileSlide({ view }: { readonly view: View }): React.JSX.Element {
  const d = view.data;
  const beats = BEATS.percentile;
  const bestKey = d ? bestBarKey(d.bars) : null;
  // The sample line is also inside the provenance line at the foot; show it on its own only when it is not.
  const showSample = d !== null && !view.source.includes(d.sampleLine);
  return (
    <SlideFrame view={view}>
      {d ? (
        <>
          <div className="flex flex-col gap-3">
            <HeroNumber value={d.heroRank} a11yLabel={`${d.heroRank} ${d.heroNote}`} tone="gain" />
            <p data-m="fade" className="text-body" style={atStyle(beats.captionStartMs, beats.captionFadeMs)}>
              {d.heroNote}
            </p>
          </div>
          <ul className="flex flex-col gap-5">
            {d.bars.map((bar, i) => {
              const fill = fillPercent(bar.topPct);
              const isBest = bar.key === bestKey;
              return (
                <li key={bar.key} className="flex flex-col gap-2">
                  <div className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-4">
                    <span className="text-label font-semibold tracking-[0.08em] uppercase">{bar.label}</span>
                    <span className="text-right text-body font-semibold whitespace-nowrap tabular-nums">{bar.text}</span>
                  </div>
                  <div className="relative h-2 overflow-hidden bg-line" aria-hidden="true">
                    <div
                      data-m="rule"
                      className={isBest ? "h-2 bg-accent" : "h-2 bg-foreground"}
                      style={mergeStyles({ width: `${fill}%` }, listStyle(beats.barsStartMs, beats.barStepMs, i, beats.barMs))}
                    />
                  </div>
                  {isBest ? (
                    <div className="relative h-4" aria-hidden="true">
                      <span
                        data-m="rise"
                        data-marker="you"
                        className="absolute top-0 border-r-2 border-foreground pr-1 text-label font-semibold tracking-[0.08em] uppercase"
                        style={mergeStyles({ right: `${100 - fill}%` }, atStyle(beats.markerStartMs))}
                      >
                        You
                        <Ripple delayMs={beats.markerStartMs + SHARED.riseMs} />
                      </span>
                    </div>
                  ) : null}
                  {bar.note ? <p className="text-meta text-text-2">{bar.note}</p> : null}
                </li>
              );
            })}
          </ul>
          {showSample ? <p className="text-meta text-text-2">{d.sampleLine}</p> : null}
        </>
      ) : null}
    </SlideFrame>
  );
}
