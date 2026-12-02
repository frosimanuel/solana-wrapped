import { HeroNumber } from "@/components/slides/HeroNumber";
import { SlideFrame } from "@/components/slides/SlideFrame";
import type { PercentileBar, PercentileSlide as View } from "@/lib/slides/view-model";

const FILL_START_MS = 300;
const FILL_STEP_MS = 60;
const MARKER_START_MS = 860;
const MIN_FILL_PCT = 4;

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

export function PercentileSlide({ view }: { readonly view: View }): React.JSX.Element {
  const d = view.data;
  const bestKey = d ? bestBarKey(d.bars) : null;
  // The sample line is also inside the provenance line at the foot; show it on its own only when it is not.
  const showSample = d !== null && !view.source.includes(d.sampleLine);
  return (
    <SlideFrame view={view}>
      {d ? (
        <>
          <div className="flex flex-col gap-3">
            <HeroNumber value={d.heroRank} a11yLabel={`${d.heroRank} ${d.heroNote}`} tone="gain" count={false} />
            <p className="text-body">{d.heroNote}</p>
          </div>
          <ul className="flex flex-col gap-5">
            {d.bars.map((bar, i) => {
              const fill = fillPercent(bar.topPct);
              const isBest = bar.key === bestKey;
              const delay = FILL_START_MS + i * FILL_STEP_MS;
              return (
                <li key={bar.key} className="flex flex-col gap-2">
                  <div className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-4">
                    <span className="text-label font-semibold tracking-[0.08em] uppercase">{bar.label}</span>
                    <span className="text-right text-body font-semibold whitespace-nowrap tabular-nums">{bar.text}</span>
                  </div>
                  <div className="relative h-2 overflow-hidden bg-line" aria-hidden="true">
                    <div
                      className={isBest ? "m-draw h-2 bg-accent" : "m-draw h-2 bg-foreground"}
                      style={{ width: `${fill}%`, "--d": delay } as React.CSSProperties}
                    />
                  </div>
                  {isBest ? (
                    <div className="relative h-4" aria-hidden="true">
                      <span
                        className="m-stamp absolute top-0 border-r-2 border-foreground pr-1 text-label font-semibold tracking-[0.08em] uppercase"
                        style={{ right: `${100 - fill}%`, "--d": MARKER_START_MS, "--origin": "right center" } as React.CSSProperties}
                      >
                        You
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
