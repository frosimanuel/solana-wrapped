import { CARD_FACE_BOX, CARD_FACE_FIT_CLASS, CardFace } from "@/components/slides/CardFace";
import { HeroNumber } from "@/components/slides/HeroNumber";
import { ShareActions } from "@/components/slides/ShareActions";
import { ShareReveal } from "@/components/slides/ShareReveal";
import { Row, SlideFrame, Spec } from "@/components/slides/SlideFrame";
import { TurnReveal } from "@/components/slides/TurnReveal";
import type { CardModel } from "@/lib/card/model";
import { BEATS } from "@/lib/motion/beats";
import { SHARED, atStyle } from "@/lib/motion";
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
      <>
        {/* No subline node: the face is the content. The privacy line lives in the Method drawer notes. */}
        <header className="flex flex-col gap-2">
          <div data-m="fade" style={atStyle(0, SHARED.headerLabelFadeMs)}>
            <h2 className="text-label font-semibold tracking-[0.08em] uppercase">{view.headline}</h2>
          </div>
          <div aria-hidden="true" data-m="rule" className="h-px bg-line" style={atStyle(SHARED.headerRuleStartMs, SHARED.headerRuleMs)} />
        </header>
        <div className="flex flex-col gap-6">
          <TurnReveal timing={TURN_TIMING} className={`self-start ${CARD_FACE_FIT_CLASS}`} style={CARD_FACE_BOX}>
            <CardFace model={model} />
          </TurnReveal>
          <ShareReveal>
            <ShareActions initiallyOff={sharingOff} />
          </ShareReveal>
        </div>
      </>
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
