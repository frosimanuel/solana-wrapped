import { CARD_FACE_BOX, CardFace } from "@/components/slides/CardFace";
import { HeroNumber } from "@/components/slides/HeroNumber";
import { ShareActions } from "@/components/slides/ShareActions";
import { ShareReveal } from "@/components/slides/ShareReveal";
import { Row, SlideFrame, Spec } from "@/components/slides/SlideFrame";
import { TurnReveal } from "@/components/slides/TurnReveal";
import type { CardModel } from "@/lib/card/model";
import { BEATS } from "@/lib/motion/beats";
import type { CardSlide as View } from "@/lib/slides/view-model";

export interface CardSlideProps {
  readonly view: View;
  readonly sharingOff?: boolean;
  /**
   * The card model the share image is drawn from (`buildCardModel(buildSharePayload(report, 0))`). With it the slide
   * shows the same card as the image (D-042). Without it the slide keeps its own rows, as before.
   */
  readonly model?: CardModel | null;
}

const TURN_TIMING = {
  edgeStartMs: BEATS.card.edgeStartMs,
  edgeMs: BEATS.card.edgeMs,
  faceStartMs: BEATS.card.faceStartMs,
  faceMs: BEATS.card.faceMs,
  faceFadeMs: BEATS.card.faceFadeMs,
} as const;

/** The card slide is inverted (ink, paper type). Its one accent block is the one above the figure, as on the shared image. */
export function CardSlide({ view, sharingOff = false, model = null }: CardSlideProps): React.JSX.Element {
  const d = view.data;
  if (d && model !== null) {
    return (
      <SlideFrame view={{ ...view, subline: "" }}>
        <TurnReveal timing={TURN_TIMING} className="self-start" style={CARD_FACE_BOX}>
          <CardFace model={model} />
        </TurnReveal>
        <ShareReveal>
          <ShareActions initiallyOff={sharingOff} />
        </ShareReveal>
      </SlideFrame>
    );
  }
  return (
    <SlideFrame view={view}>
      {d ? (
        <>
          <p className="bg-accent p-4 text-headline font-extrabold text-ink">{d.moment}</p>
          <Spec>
            {d.chips.map((chip) => (
              <Row key={chip.key} label={chip.key === "topToken" ? "Top token" : chip.key} value={chip.text} className="py-1.5" />
            ))}
            <Row label="Wallet" value={`${d.shortAddress} · ${d.period}`} className="py-1.5" />
          </Spec>
          {d.result ? (
            <div className="flex flex-col gap-2">
              <p className="text-label font-semibold tracking-[0.08em] text-text-2 uppercase">{d.result.label}</p>
              <HeroNumber
                value={d.result.value}
                a11yLabel={`${d.result.label}: ${d.result.value}`}
                tone={d.result.isGain ? "gain" : "loss"}
                signed
              />
            </div>
          ) : null}
          <ShareActions initiallyOff={sharingOff} />
        </>
      ) : null}
    </SlideFrame>
  );
}
