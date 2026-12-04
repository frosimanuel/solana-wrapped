"use client";

import { Burst } from "@/components/kit";
import { EmptyState } from "@/components/slides/states";
import { TokenChip, fallbackHue } from "@/components/slides/TokenChip";
import { WrappedHero } from "@/components/slides/WrappedHero";
import { useBeat } from "@/components/stage/use-beat";
import type { Hero, TradeHalf, TradesSlide as View } from "@/lib/slides/view-model";

/**
 * Screen 3, "Best and toughest", coral (docs/design/wrapped-direction.md section 8).
 * Setup line, then a cream burst grows behind the hero slot (beat), then the best trade lands as the multiple (reveal).
 * With both trades, the toughest slides through after the clock settles: the best exits first, then the toughest
 * enters (exit before enter), both with CSS transitions and delays so no screen timer runs. A tap or reduced motion
 * jumps to the same end frame, where the best stays as a one-line row above the toughest hero. With the loss only,
 * one reveal and no slide-through. Text is ink only; the accent is the burst and the chip's shadow.
 */

const EXIT_DELAY_MS = 1000;
const SLIDE_MS = 300;
const ENTER_DELAY_MS = EXIT_DELAY_MS + SLIDE_MS;
const ROW_DELAY_MS = ENTER_DELAY_MS + SLIDE_MS;
const BURST_GROW_MS = 900;
const LAND_MS = 200;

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
  readonly stage: Stage;
  readonly settled: boolean;
  readonly revealed: boolean;
  readonly burstOn: boolean;
}

function Panel({ half, role, stage, settled, revealed, burstOn }: PanelProps): React.JSX.Element {
  const isSingle = stage === "single";
  const isCurrent = isSingle || stage === role;
  let style: React.CSSProperties = {};
  if (!isSingle && role === "best") {
    style = {
      opacity: isCurrent ? 1 : 0,
      transform: isCurrent ? "translateX(0)" : "translateX(-120%)",
      ...transitionFor(settled, "opacity, transform", SLIDE_MS, isCurrent ? 0 : EXIT_DELAY_MS, "ease-in"),
    };
  }
  if (!isSingle && role === "toughest") {
    style = {
      opacity: isCurrent ? 1 : 0,
      transform: isCurrent ? "translateX(0)" : "translateX(120%)",
      ...transitionFor(settled, "opacity, transform", SLIDE_MS, isCurrent ? ENTER_DELAY_MS : 0, "ease-out"),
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
      style={{ opacity: shown ? 1 : 0, ...transitionFor(settled, "opacity", LAND_MS, ROW_DELAY_MS, "ease-out") }}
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
  const { phase, settled } = useBeat();
  const d = view.data;
  if (view.emptyText !== null || d === null) return <EmptyState text={view.emptyText ?? ""} />;
  const { win, loss } = d;
  const hasBoth = win !== null && loss !== null;
  const clockSettled = phase === "settled";
  const revealed = phase === "reveal" || clockSettled;
  const burstOn = phase !== "setup";
  const slid = hasBoth && clockSettled;
  let stage: Stage = "single";
  if (hasBoth) stage = slid ? "toughest" : "best";
  return (
    <div data-stage={stage} className="relative -mx-6 flex flex-1 flex-col justify-center gap-6 overflow-clip px-6">
      <div className="relative min-h-[4.5rem]">
        <p
          data-part="setup"
          className="type-sentence absolute inset-x-0 top-0"
          style={{ opacity: revealed ? 0 : 1, ...transitionFor(settled, "opacity", LAND_MS, 0, "ease-out") }}
        >
          {view.setup}
        </p>
        {hasBoth ? <BestRow half={win} shown={slid} settled={settled} /> : null}
      </div>
      <div className="relative grid">
        {win === null ? null : <Panel half={win} role="best" stage={stage} settled={settled} revealed={revealed} burstOn={burstOn} />}
        {loss === null ? null : <Panel half={loss} role="toughest" stage={stage} settled={settled} revealed={revealed} burstOn={burstOn} />}
      </div>
    </div>
  );
}
