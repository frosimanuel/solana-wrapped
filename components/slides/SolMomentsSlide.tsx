"use client";

import { WrappedHero } from "@/components/slides/WrappedHero";
import { Rise } from "@/components/slides/n3-rise";
import { useBeat } from "@/components/stage/use-beat";
import type { SolMomentsSlide as View } from "@/lib/slides/view-model";

/** W1 may carry whether the wallet traded that day; true or false is said, null or absent says nothing. */
interface TradedFlag {
  readonly traded?: boolean | null;
}

function tradedOf(m: TradedFlag): boolean | null {
  return m.traded === undefined ? null : m.traded;
}

function tradedText(traded: boolean | null): string | null {
  if (traded === null) return null;
  return traded ? "You traded that day." : "You did not trade that day.";
}

/**
 * SOL's worst day: the market's moment, not the wallet's. Dates are UTC and arrive formatted. The
 * "you traded that day" line shows only when the view says so. Hero is the view's own.
 */
export function SolMomentsSlide({ view }: { readonly view: View }): React.JSX.Element | null {
  const { phase, settled, active } = useBeat();
  const d = view.data;
  if (d === null) return null;
  const revealed = phase === "reveal" || phase === "settled" || settled;
  const traded = tradedText(tradedOf(d.worstDay as TradedFlag));
  return (
    <div data-testid="solmoments" className="relative flex flex-col gap-5 [@media(max-height:820px)]:gap-3">
      <Rise shown={active || settled} settled={settled} className="type-sentence relative">
        {view.setup}
      </Rise>
      {view.hero === null ? null : <WrappedHero hero={view.hero} />}
      {/* The hero is the fall; the percent is not repeated. High and low are on SOL's year. */}
      <Rise shown={revealed} settled={settled} delayMs={150} className="relative flex flex-col gap-1 py-2 [@media(max-height:820px)]:py-1">
        <span className="type-tag">Worst day</span>
        <span className="type-sentence">{`${d.worstDay.dateLabel} (UTC)`}</span>
        {traded === null ? null : <span className="type-footer">{traded}</span>}
      </Rise>
      <Rise shown={revealed} settled={settled} delayMs={600} className="type-footer relative">
        {d.honestyLine}
      </Rise>
    </div>
  );
}
