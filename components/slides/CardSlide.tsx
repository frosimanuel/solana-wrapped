import { HeroNumber } from "@/components/slides/HeroNumber";
import { ShareActions } from "@/components/slides/ShareActions";
import { Row, SlideFrame, Spec } from "@/components/slides/SlideFrame";
import type { CardSlide as View } from "@/lib/slides/view-model";

export interface CardSlideProps {
  readonly view: View;
  readonly sharingOff?: boolean;
}

/** The card slide is inverted (ink, paper type). Its one accent block is the moment sentence, as on the shared image. */
export function CardSlide({ view, sharingOff = false }: CardSlideProps): React.JSX.Element {
  const d = view.data;
  return (
    <SlideFrame view={view}>
      {d ? (
        <>
          <p className="bg-accent p-4 text-[32px] leading-[1.02] font-extrabold tracking-[-0.02em] text-ink">{d.moment}</p>
          <Spec>
            {d.chips.map((chip) => (
              <Row key={chip.key} label={chip.key === "topToken" ? "Top token" : chip.key} value={chip.text} />
            ))}
            <Row label="Wallet" value={`${d.shortAddress} · ${d.period}`} />
          </Spec>
          {d.result ? (
            <div className="flex flex-col gap-2">
              <p className="text-label font-semibold tracking-[0.08em] text-text-2 uppercase">{d.result.label}</p>
              <HeroNumber
                value={d.result.value}
                a11yLabel={`${d.result.label}: ${d.result.value}`}
                tone={d.result.isGain ? "gain" : "loss"}
                signed
                className="text-[60px]"
              />
            </div>
          ) : null}
          <ShareActions initiallyOff={sharingOff} />
        </>
      ) : null}
    </SlideFrame>
  );
}
