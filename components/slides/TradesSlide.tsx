"use client";

import { useEffect, useRef, useState } from "react";
import { ArtLayer } from "@/components/art";
import { ART_EDGE_STYLE } from "@/components/slides/art-edge";
import { Burst } from "@/components/kit";
import { EmptyState } from "@/components/slides/states";
import { TokenChip, fallbackHue } from "@/components/slides/TokenChip";
import { WrappedHero } from "@/components/slides/WrappedHero";
import { useBeat } from "@/components/stage/use-beat";
import type { Hero, TradeHalf, TradesSlide as View } from "@/lib/slides/view-model";

/**
 * Screen 3, "Best and toughest", coral (docs/design/wrapped-direction.md section 8).
 * Setup line, then a cream burst grows behind the hero slot (beat), then the best trade lands as the multiple (reveal).
 * With both trades, the toughest slides through after the clock settles: as the best exits, its one-line row fades in and
 * the toughest enters before the exit ends (the phases overlap, never a blank frame). The steps are driven by `useSlideSteps`, a clock that stops while the screen is held or the
 * tab is hidden (a CSS delay would keep running through a hold). A tap or reduced motion jumps to the same end frame, where the best stays as a one-line row above the toughest hero. With the loss only,
 * one reveal and no slide-through. Text is ink only; the accent is the burst and the chip's shadow.
 */

/**
 * Steps after the beat clock settles: 0 best shown; 1 the best exits while the best row fades in; 2 the toughest enters,
 * 150 ms into the best's 300 ms exit. The phases cross over, so the screen is never empty (a strict exit-then-enter left
 * a blank dark frame for about 400 ms).
 */
const STEP_AT_MS = [0, 1000, 1150] as const;
const SLIDE_MS = 300;
const BURST_GROW_MS = 900;
const LAND_MS = 200;

/**
 * Elapsed time since `armed`, in steps. It counts only while `armed` and not `paused`, so a hold (or a hidden tab)
 * freezes the slide-through where it is and resumes from there.
 */
function useSlideSteps(armed: boolean, paused: boolean): number {
  const [elapsed, setElapsed] = useState(0);
  const elapsedRef = useRef(0);
  const running = armed && !paused;
  useEffect(() => {
    if (!running) return;
    const startedAt = Date.now() - elapsedRef.current;
    let timer: ReturnType<typeof setTimeout> | undefined;
    function schedule(): void {
      const now = Date.now() - startedAt;
      elapsedRef.current = now;
      setElapsed(now);
      const next = STEP_AT_MS.find((at) => at > now);
      if (next === undefined) return;
      timer = setTimeout(schedule, next - now);
    }
    const first = STEP_AT_MS.find((at) => at > elapsedRef.current);
    if (first !== undefined) timer = setTimeout(schedule, first - elapsedRef.current);
    return () => {
      if (timer !== undefined) clearTimeout(timer);
      elapsedRef.current = Date.now() - startedAt;
    };
  }, [running]);
  let step = 0;
  STEP_AT_MS.forEach((at, i) => {
    if (elapsed >= at) step = i;
  });
  return step;
}


/** The burst is a faint shape behind the figure, never a light slab under it (D-059: text lives on dark). */
const BURST_OPACITY = 0.22;

type PanelRole = "best" | "toughest";
type Stage = "best" | "toughest" | "single";

function capitalize(text: string): string {
  if (text === "") return text;
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/**
 * One sentence per trade: the label the view model gives the amount, the amount ("on paper" when it is not realized),
 * then when it was bought and sold. The multiple is the hero, so it is cut from the front of `detail`.
 */
export function tradeSentence(half: TradeHalf): string {
  const lead = half.multiple === null ? "" : `${half.multiple}, `;
  const when = half.detail.startsWith(lead) ? half.detail.slice(lead.length) : half.detail;
  const paper = half.realized ? "" : " on paper";
  return `${half.amountLabel}: ${half.amount}${paper}. ${capitalize(when)}.`;
}

function transitionFor(settled: boolean, props: string, durationMs: number, delayMs: number, easing: string): React.CSSProperties {
  if (settled) return { transitionProperty: "none", transitionDuration: "0ms", transitionDelay: "0ms" };
  return { transitionProperty: props, transitionDuration: `${durationMs}ms`, transitionDelay: `${delayMs}ms`, transitionTimingFunction: easing };
}

function landStyle(visible: boolean, settled: boolean, delayMs: number): React.CSSProperties {
  return {
    opacity: visible ? 1 : 0,
    transform: visible ? "translateY(0)" : "translateY(0.5rem)",
    ...transitionFor(settled, "opacity, transform", LAND_MS, delayMs, "ease-out"),
  };
}

interface PanelProps {
  readonly half: TradeHalf;
  readonly role: PanelRole;
  /** Whether this panel is the one on show. Both are on in the single (loss only) layout. */
  readonly current: boolean;
  readonly single: boolean;
  readonly settled: boolean;
  readonly revealed: boolean;
  readonly burstOn: boolean;
}

function Panel({ half, role, current, single, settled, revealed, burstOn }: PanelProps): React.JSX.Element {
  const isCurrent = single || current;
  let style: React.CSSProperties = {};
  if (!single) {
    const off = role === "best" ? "translateX(-120%)" : "translateX(120%)";
    style = {
      opacity: isCurrent ? 1 : 0,
      transform: isCurrent ? "translateX(0)" : off,
      ...transitionFor(settled, "opacity, transform", SLIDE_MS, 0, role === "best" ? "ease-in" : "ease-out"),
    };
  }
  // The toughest never counts: its hero arrives final (rule 1: only the first figure counts).
  const seed = fallbackHue(half.token.mint ?? half.token.symbol) + 1;
  let hero: Hero | null = half.hero;
  if (hero !== null && role === "toughest") hero = { ...hero, countTo: null };
  return (
    <div
      data-panel={role}
      aria-hidden={isCurrent ? undefined : true}
      inert={isCurrent ? undefined : true}
      className="relative z-10 flex flex-col gap-4 [grid-area:1/1]"
      style={style}
    >
      <div className="relative z-10 flex" style={landStyle(revealed, settled, 0)}>
        <TokenChip symbol={half.token.symbol} mint={half.token.mint} logoUrl={half.token.logoUrl} dead={half.dead} />
      </div>
      {hero === null ? null : (
        <div className="relative">
          <div
            data-part="burst"
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 flex items-center justify-center"
            style={{
              opacity: BURST_OPACITY,
              transform: `scale(${burstOn ? 1 : 0})`,
              ...transitionFor(settled, "transform", BURST_GROW_MS, 0, "ease-out"),
            }}
          >
            <Burst size="120cqi" seed={seed} settled={settled} className="max-w-none shrink-0" />
          </div>
          <div className="relative">
            <WrappedHero hero={hero} />
          </div>
        </div>
      )}
      <p className="type-sentence relative z-10" style={landStyle(revealed, settled, LAND_MS)}>
        {tradeSentence(half)}
      </p>
    </div>
  );
}

function BestRow({ half, shown, settled }: { readonly half: TradeHalf; readonly shown: boolean; readonly settled: boolean }): React.JSX.Element {
  const figure = half.hero === null ? half.amount : half.hero.text;
  return (
    <div
      data-part="best-row"
      aria-hidden={shown ? undefined : true}
      className="absolute inset-x-0 top-0 z-20 flex flex-col gap-1"
      style={{ opacity: shown ? 1 : 0, ...transitionFor(settled, "opacity", LAND_MS, 0, "ease-out") }}
    >
      <p className="type-tag">Best trade</p>
      <div className="type-row flex items-center justify-between gap-3 pb-2">
        <TokenChip symbol={half.token.symbol} mint={half.token.mint} logoUrl={half.token.logoUrl} dead={half.dead} />
        <span className="type-row-num tabular-nums">{figure}</span>
      </div>
    </div>
  );
}

export function TradesSlide({ view }: { readonly view: View }): React.JSX.Element {
  const { phase, settled, paused } = useBeat();
  const d = view.data;
  const hasBoth = d !== null && d.win !== null && d.loss !== null;
  const clockSettled = phase === "settled";
  const step = useSlideSteps(hasBoth && clockSettled && !settled, paused);
  if (view.emptyText !== null || d === null) return <EmptyState text={view.emptyText ?? ""} />;
  const { win, loss } = d;
  const revealed = phase === "reveal" || clockSettled;
  const burstOn = phase !== "setup";
  // Tap or reduced motion jump to the end frame; otherwise the steps decide (overlapping, see STEP_AT_MS).
  const slid = hasBoth && (settled || step >= 2);
  const rowShown = hasBoth && (settled || step >= 1);
  let stage: Stage = "single";
  if (hasBoth) stage = slid ? "toughest" : "best";
  return (
    <div data-stage={stage} className="relative -mx-6 flex min-h-full flex-1 flex-col justify-center gap-6 overflow-clip px-6">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 overflow-hidden" style={ART_EDGE_STYLE}>
        <ArtLayer id="trades.hero" />
      </div>
      <div className="relative z-10 min-h-[4.5rem]">
        <p
          data-part="setup"
          className="type-sentence absolute inset-x-0 top-0"
          style={{ opacity: revealed ? 0 : 1, ...transitionFor(settled, "opacity", LAND_MS, 0, "ease-out") }}
        >
          {view.setup}
        </p>
        {hasBoth && win !== null ? <BestRow half={win} shown={rowShown} settled={settled} /> : null}
      </div>
      <div className="relative z-10 grid">
        <div aria-hidden="true" className="pointer-events-none absolute -top-6 right-0 z-0 w-20 -rotate-6">
          <ArtLayer id="trades.overlay-1" className="w-full" />
        </div>
        {win === null ? null : (
          <Panel half={win} role="best" current={stage === "best" && step < 1} single={stage === "single"} settled={settled} revealed={revealed} burstOn={burstOn} />
        )}
        {loss === null ? null : (
          <Panel half={loss} role="toughest" current={slid} single={stage === "single"} settled={settled} revealed={revealed} burstOn={burstOn} />
        )}
      </div>
    </div>
  );
}
