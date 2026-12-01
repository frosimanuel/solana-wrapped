import { HeroNumber } from "@/components/slides/HeroNumber";
import { SlideFrame } from "@/components/slides/SlideFrame";
import type { PercentileSlide as View } from "@/lib/slides/view-model";

export function PercentileSlide({ view }: { readonly view: View }): React.JSX.Element {
  const d = view.data;
  return (
    <SlideFrame view={view}>
      {d ? (
        <>
          <HeroNumber value={d.headlineRank} a11yLabel={`You are in the ${d.headlineRank.toLowerCase()} for ${d.metricLabel}`} tone="gain" />
          <p className="text-md">for {d.metricLabel}, among {d.sample}</p>
          <ul className="flex flex-col gap-3">
            {d.bars.map((bar) => (
              <li key={bar.key} className="flex flex-col gap-1">
                <div className="flex justify-between text-sm">
                  <span>{bar.label}</span>
                  <span className="font-semibold">{bar.text}</span>
                </div>
                <div className="h-2 rounded-full bg-surface-2" aria-hidden="true">
                  <div className="h-2 rounded-full bg-gain" style={{ width: `${Math.max(4, 100 - bar.topPct)}%` }} />
                </div>
                {bar.note ? <p className="text-xs text-text-2">{bar.note}</p> : null}
              </li>
            ))}
          </ul>
          {d.collected ? <p className="text-xs text-text-2">Sample collected {d.collected}</p> : null}
        </>
      ) : null}
    </SlideFrame>
  );
}
