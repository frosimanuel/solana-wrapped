import { HeroNumber } from "@/components/slides/HeroNumber";
import { ShareActions } from "@/components/slides/ShareActions";
import { SlideFrame } from "@/components/slides/SlideFrame";
import type { CardSlide as View } from "@/lib/slides/view-model";

export interface CardSlideProps {
  readonly view: View;
  readonly sharingOff?: boolean;
}

export function CardSlide({ view, sharingOff = false }: CardSlideProps): React.JSX.Element {
  const d = view.data;
  return (
    <SlideFrame view={view}>
      {d ? (
        <>
          <div className="flex flex-col gap-3 rounded-tile border border-line bg-surface p-5">
            <p className="font-display text-lg">{d.moment}</p>
            <ul className="flex flex-wrap gap-2 text-sm text-text-2">
              {d.chips.map((chip) => (
                <li key={chip.key} className="rounded-chip bg-surface-2 px-3 py-1">
                  {chip.text}
                </li>
              ))}
            </ul>
            {d.result ? (
              <div className="flex flex-col gap-1">
                <p className="text-sm text-text-2">{d.result.label}</p>
                <HeroNumber
                  value={d.result.value}
                  a11yLabel={`${d.result.label}: ${d.result.value}`}
                  tone={d.result.isGain ? "gain" : "loss"}
                  signed
                />
              </div>
            ) : null}
            <p className="font-mono text-xs text-text-2">
              {d.shortAddress} · {d.period}
            </p>
          </div>
          <ShareActions initiallyOff={sharingOff} />
        </>
      ) : null}
    </SlideFrame>
  );
}
