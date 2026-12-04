"use client";

import { WrappedHero } from "@/components/slides/WrappedHero";
import { Rise } from "@/components/slides/n3-rise";
import { useBeat } from "@/components/stage/use-beat";
import type { SolMomentsSlide as View } from "@/lib/slides/view-model";

/** W1 may carry whether the wallet traded that day; true or false is said, null or absent says nothing. */
interface TradedFlag {
  readonly traded?: boolean | null;
}

interface Moment {
  readonly label: string;
  readonly date: string;
  readonly value: string;
  readonly traded: boolean | null;
}

function tradedOf(m: TradedFlag): boolean | null {
  return m.traded === undefined ? null : m.traded;
}

function tradedText(traded: boolean | null): string | null {
  if (traded === null) return null;
  return traded ? "You traded that day." : "You did not trade that day.";
}

/**
 * SOL's high, low and worst day: the market's moments, not the wallet's. Dates are UTC and arrive formatted. The
 * "you traded that day" line shows only when the view says so. Hero is the view's own.
 */
export function SolMomentsSlide({ view }: { readonly view: View }): React.JSX.Element | null {
  const { phase, settled, active } = useBeat();
  const d = view.data;
  if (d === null) return null;
  const revealed = phase === "reveal" || phase === "settled" || settled;
  const moments: readonly Moment[] = [
    { label: "Worst day", date: d.worstDay.dateLabel, value: d.worstDay.pct, traded: tradedOf(d.worstDay as TradedFlag) },
    { label: "High", date: d.high.dateLabel, value: d.high.usd, traded: tradedOf(d.high as TradedFlag) },
    { label: "Low", date: d.low.dateLabel, value: d.low.usd, traded: tradedOf(d.low as TradedFlag) },
  ];
  return (
    <div data-testid="solmoments" className="relative flex flex-col gap-5 [@media(max-height:820px)]:gap-3">
      <Rise shown={active || settled} settled={settled} className="type-sentence relative">
        {view.setup}
      </Rise>
      {view.hero === null ? null : <WrappedHero hero={view.hero} />}
      <ol className="relative m-0 flex list-none flex-col p-0">
        {moments.map((m, i) => {
          const traded = tradedText(m.traded);
          return (
            <Rise key={m.label} as="div" shown={revealed} settled={settled} delayMs={250 + 250 * i} className="type-row flex flex-col gap-1 py-2 [@media(max-height:820px)]:py-1">
              <div className="flex items-baseline justify-between gap-4">
                <span className="type-tag">{m.label}</span>
                <span className="type-row-num tabular-nums">{m.value}</span>
              </div>
              <span className="type-sentence">{`${m.date} (UTC)`}</span>
              {traded === null ? null : <span className="type-footer">{traded}</span>}
            </Rise>
          );
        })}
      </ol>
      <Rise shown={revealed} settled={settled} delayMs={1000} className="type-footer relative">
        {d.honestyLine}
      </Rise>
    </div>
  );
}
