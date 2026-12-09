"use client";

import { ClipBand, clipFor } from "@/components/motion/ClipBand";
import { Rise } from "@/components/slides/n3-rise";
import { useBeat } from "@/components/stage/use-beat";
import type { TickerSlide as View } from "@/lib/slides/view-model";

const MAX_FACTS = 5;
const MIN_FACTS = 2;
const FIRST_STEP_MS = 0;
const STEP_MS = 220;
/** A "$0" that is not the start of a bigger amount ("$0.35" stays). A free token worth nothing is never shown as a value. */
const ZERO_VALUE = /\$0(?!\.?\d)/;

/** The facts we may show: no $0 value, at most five. Fewer than two means the screen shows nothing. */
export function showableFacts(facts: readonly string[]): readonly string[] {
  return facts.filter((fact) => !ZERO_VALUE.test(fact)).slice(0, MAX_FACTS);
}

/**
 * The small print as a short stepped list: no hero, just three to five plain facts that rise in one by one after the
 * setup line. Each fact is the view's own sentence. Attribution and the drawer belong to the shell.
 */
/** This screen's generated clip (motion-objects.md), or null until it ships. */
const TICKER_CLIP = clipFor("ticker");

export function TickerSlide({ view }: { readonly view: View }): React.JSX.Element | null {
  const { phase, settled, active } = useBeat();
  const facts = view.data === null ? [] : showableFacts(view.data.facts);
  if (facts.length < MIN_FACTS) return null;
  const beatOn = phase !== "setup" || settled;
  const revealed = phase === "reveal" || phase === "settled" || settled;
  return (
    <div data-testid="ticker" className={`relative flex flex-col gap-6 ${TICKER_CLIP === null ? "" : "min-h-full flex-1"}`}>
      <Rise shown={active || settled} settled={settled} className="type-sentence relative">
        {view.setup}
      </Rise>
      {/* The ticker tape unspooling (motion-objects.md screen 9). */}
      <ClipBand asset={TICKER_CLIP} active={active} testId="ticker-clip" className="min-h-0 -mt-6" />
      <ol className="m-0 flex list-none flex-col p-0">
        {facts.map((fact, i) => {
          const shown = i === 0 ? beatOn : revealed;
          return (
            <li key={fact} className="type-row" style={{ borderBottomColor: "color-mix(in srgb, var(--ink) 20%, transparent)" }}>
              <Rise as="div" shown={shown} settled={settled} delayMs={FIRST_STEP_MS + STEP_MS * i} className="flex items-baseline gap-3 py-3">
                <span aria-hidden="true" className="type-tag">{`0${i + 1}`}</span>
                <span>{fact}</span>
              </Rise>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
