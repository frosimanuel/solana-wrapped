"use client";

import { useEffect, useRef, useState } from "react";
import { ArtLayer } from "@/components/art";
import { ART_EDGE_STYLE } from "@/components/slides/art-edge";
import { Burst } from "@/components/kit";
import { EmptyState } from "@/components/slides/states";
import { TokenChip, fallbackHue } from "@/components/slides/TokenChip";
import { WrappedHero } from "@/components/slides/WrappedHero";
import { TRADES_PAIR } from "@/lib/slides/copy";
import { useBeat } from "@/components/stage/use-beat";
import { BEATS } from "@/lib/motion/beats";
import { PHASE_START_MS } from "@/lib/motion/phases";
import type { Hero, TradeHalf, TradesSlide as View } from "@/lib/slides/view-model";

/**
 * Screen 3, "Best and toughest", coral (docs/design/wrapped-direction.md section 8).
 * Setup line, then a cream burst grows behind the hero slot (beat), then the best trade lands as the multiple (reveal).
 * With both trades, after the clock settles the best hero slides out and the end frame comes in before that exit ends
 * (the phases overlap, never a blank frame): two equal halves, the win on top and the loss below, each with its token,
 * its figure and a short buy and sell line (R1-04: the old end frame made the loss the hero and shrank a 4.6x, $10,207
 * win to a row with no dollar figure). The steps are driven by `useSlideSteps`, a clock that stops while the screen is
 * held or the tab is hidden (a CSS delay would keep running through a hold). A tap or reduced motion jumps to the same end
 * frame. With the loss only, one reveal and no slide-through. Text is ink only; the accent is the burst and the chip's shadow.
 */

/**
 * Steps after the beat clock settles (BEATS.trades, ms from T0, minus the clock's settled start): 0 best shown; 1 the
 * best exits; 2 the two halves enter, 150 ms into the best's 300 ms exit. The phases cross over, so the screen is never
 * empty (a strict exit-then-enter left a blank dark frame for about 400 ms). With the compressed clock (R1-03) the best
 * lands by 1,000, exits at 1,600 and the end frame is still by about 2,050 ms.
 */
const STEP_AT_MS = [0, BEATS.trades.toughestLabelStartMs - PHASE_START_MS.settled, BEATS.trades.detailStartMs - PHASE_START_MS.settled] as const;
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
type Stage = "best" | "pair" | "single";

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
  // A loss's hero is the dollar loss itself ("-$59", tagged "lost on your toughest trade"): the sentence never says it again.
  const heroIsAmount = half.hero !== null && half.hero.format.kind === "loss";
  if (heroIsAmount) return `${capitalize(when)}.`;
  const paper = half.realized ? "" : " on paper";
  return `${half.amountLabel}: ${half.amount}${paper}. ${capitalize(when)}.`;
}

/**
 * The short line under a half's figure in the end frame. The win's figure is the multiple, so its line leads with the
 * profit in dollars; the loss's figure is already the dollars, so its line is only when it was bought and sold.
 */
export function pairLine(half: TradeHalf, role: PanelRole): string {
  const when = `${capitalize(half.when)}.`;
  if (role === "toughest") return when;
  const paper = half.realized ? "" : " on paper";
  return `${TRADES_PAIR.profit} ${half.amount}${paper}. ${when}`;
}

function transitionFor(settled: boolean, props: string, durationMs: number, delayMs: number, easing: string): React.CSSProperties {
  if (settled) return { transitionProperty: "none", transitionDuration: "0ms", transitionDelay: "0ms" };
  return { transitionProperty: props, transitionDuration: `${durationMs}ms`, transitionDelay: `${delayMs}ms`, transitionTimingFunction: easing };
}

function landStyle(visible: boolean, settled: boolean, delayMs: number): React.CSSProperties {
  return {
    opacity: visible ? 1 : 0,
    transform: visible ? "translateY(0)" : "translateY(0.5rem)",
    ...transitionFor(settled, "opacity, transform", LAND_MS, delayMs, "var(--arrival-ease)"),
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
      ...transitionFor(settled, "opacity, transform", SLIDE_MS, 0, role === "best" ? "ease-in" : "var(--arrival-ease)"),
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
              ...transitionFor(settled, "transform", BURST_GROW_MS, 0, "var(--arrival-ease)"),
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

/** One half of the end frame: tag, token chip and figure on one row, then the short line. Both halves are the same size. */
function PairHalf({ half, role }: { readonly half: TradeHalf; readonly role: PanelRole }): React.JSX.Element {
  const figure = half.hero === null ? half.amount : half.hero.text;
  const tag = role === "best" ? TRADES_PAIR.best : TRADES_PAIR.toughest;
  return (
    <section data-half={role} className="flex flex-col gap-2">
      <p className="type-tag">{tag}</p>
      {/* A long symbol next to a wide figure ("COPPERINU" and "-$29,693" on 3YNc) does not fit one 390 px row: the figure
          wraps under the chip and stays right-aligned instead of pushing the column past the screen edge. */}
      <div data-part="pair-row" className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <TokenChip symbol={half.token.symbol} mint={half.token.mint} logoUrl={half.token.logoUrl} dead={half.dead} />
        <p data-part="pair-figure" className="type-pair-figure ml-auto">
          {figure}
        </p>
      </div>
      <p className="type-sentence">{pairLine(half, role)}</p>
    </section>
  );
}

/** The end frame with both trades: the win on top, a rule, the loss below. It rises in as the best hero leaves. */
function Pair({ win, loss, shown, settled }: { readonly win: TradeHalf; readonly loss: TradeHalf; readonly shown: boolean; readonly settled: boolean }): React.JSX.Element {
  return (
    <div
      data-part="pair"
      aria-hidden={shown ? undefined : true}
      inert={shown ? undefined : true}
      className="relative z-10 flex flex-col gap-5 self-start [grid-area:1/1]"
      style={{
        opacity: shown ? 1 : 0,
        transform: shown ? "translateY(0)" : "translateY(0.75rem)",
        ...transitionFor(settled, "opacity, transform", SLIDE_MS, 0, "var(--arrival-ease)"),
      }}
    >
      <PairHalf half={win} role="best" />
      <hr aria-hidden="true" className="border-t-2 border-[color-mix(in_srgb,var(--ink)_20%,transparent)]" />
      <PairHalf half={loss} role="toughest" />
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
  const paired = hasBoth && (settled || step >= 2);
  const bestLeaving = hasBoth && (settled || step >= 1);
  let stage: Stage = "single";
  if (hasBoth) stage = paired ? "pair" : "best";
  return (
    <div data-stage={stage} className="relative -mx-6 flex min-h-full flex-1 flex-col justify-start gap-6 overflow-clip px-6">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 overflow-hidden" style={ART_EDGE_STYLE}>
        <ArtLayer id="trades.hero" />
      </div>
      {/* R2-09: the header stays through every stage and in the end frame, at the top like every other screen's setup
          line; the panels and the two halves hang right under it (it used to fade at the reveal and the centred end frame
          left the top third empty). */}
      <p data-part="setup" className="type-sentence relative z-10">
        {view.setup}
      </p>
      {/* minmax(0,1fr): the one column never grows past the slide to fit a panel's min-content width. */}
      <div className="relative z-10 grid grid-cols-[minmax(0,1fr)]">
        <div aria-hidden="true" className="pointer-events-none absolute -top-6 right-0 z-0 w-20 -rotate-6">
          <ArtLayer id="trades.overlay-1" className="w-full" />
        </div>
        {win === null ? null : (
          <Panel half={win} role="best" current={!bestLeaving} single={stage === "single"} settled={settled} revealed={revealed} burstOn={burstOn} />
        )}
        {hasBoth && win !== null && loss !== null ? <Pair win={win} loss={loss} shown={paired} settled={settled} /> : null}
        {loss !== null && !hasBoth ? (
          <Panel half={loss} role="toughest" current single settled={settled} revealed={revealed} burstOn={burstOn} />
        ) : null}
      </div>
    </div>
  );
}
