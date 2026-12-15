"use client";

import "./card-motion.css";
import {
  CARD_FACE_BOX,
  CARD_FACE_FIT_CLASS,
  CardFace,
} from "@/components/slides/CardFace";
import { ShareActions } from "@/components/slides/ShareActions";
import { OnchainCollectible } from "@/components/collectible/OnchainCollectible";
import { CardArrival } from "@/components/slides/CardArrival";
import { ArtLayer } from "@/components/art";
import { useBeat } from "@/components/stage/use-beat";
import { artVisible, isPlaceholder } from "@/lib/art/manifest";
import type { CardModel } from "@/lib/card/model";
import type { CardSlide as View } from "@/lib/slides/view-model";

export interface CardSlideProps {
  readonly view: View;
  readonly sharingOff?: boolean;
  /** The share model: the owner of the face's title, rows, address and period when present (D-058). */
  readonly model?: CardModel | null;
}

/**
 * D-059: the middle of the screen is calm and dark and the card sits in it. The screen's hero shows only in a ring at
 * the edges (clear across the middle, opaque at the rim), so a saturated placeholder never floods the screen behind the
 * card. The same mask as the Intro hero.
 */
export const CARD_ART_EDGE_MASK = "radial-gradient(ellipse 62% 56% at 50% 50%, transparent 62%, black 100%)";
/** A flat amber placeholder over the near-black base reads olive, so it stays a faint ring until real art replaces it. */
const PLACEHOLDER_HERO_OPACITY = 0.14;
const GENERATED_HERO_OPACITY = 0.85;
/** The mask itself lives in `.card-art-fade` (stage.css): the ring above plus fades on the layer's own edges, so the layer never shows a box. */
function cardArtFade(): React.CSSProperties {
  return { opacity: isPlaceholder("card.hero") ? PLACEHOLDER_HERO_OPACITY : GENERATED_HERO_OPACITY };
}

/** The deck finale lands the readable card in its box. Share stays available during the entrance. */
export function CardSlide({
  view,
  sharingOff = false,
  model = null,
}: CardSlideProps): React.JSX.Element {
  const { settled } = useBeat();
  const d = view.data;
  const closing = model?.closing ?? null;
  if (d === null) {
    return (
      <>
        <p data-testid="card-setup" className="type-sentence">{view.setup}</p>
        {view.emptyText === null ? null : (
          <p className="type-sentence">{view.emptyText}</p>
        )}
        {view.punchlines.map((p) => (
          <p key={p.id} className="type-sentence">
            {p.text}
          </p>
        ))}
      </>
    );
  }
  return (
    <div className="relative flex min-h-full flex-1 flex-col">
      {/* The screen's generated hero (a labeled placeholder until the art pick lands), full bleed behind the text. */}
      {artVisible("card.hero") ? (
        <div
          aria-hidden="true"
          data-testid="card-hero-wrap"
          className="card-art-fade pointer-events-none absolute -inset-x-6 inset-y-0 z-0 overflow-hidden"
          style={cardArtFade()}
        >
          <ArtLayer id="card.hero" priority />
        </div>
      ) : null}
      <h2 className="sr-only">{view.headline}</h2>
      <div className="relative z-10 flex flex-col gap-6 pt-3">
        <p data-testid="card-setup" className="type-sentence">{view.setup}</p>
        <div
          className={`relative w-full ${CARD_FACE_FIT_CLASS}`}
          style={CARD_FACE_BOX}
        >
          <CardArrival className="h-full w-full">
            <CardFace data={d} settled={settled} model={model} />
          </CardArrival>
        </div>
        {/* Wave 2: three actions under the card; the closing line and the collectible sit in "More" with the receipt. */}
        <div className="empty:hidden">
          <ShareActions initiallyOff={sharingOff} address={model?.address ?? null} model={model}>
            {closing === null ? null : (
              <p data-slot="card-closing" className="type-sentence">
                {closing}
              </p>
            )}
            {sharingOff ? null : <OnchainCollectible />}
          </ShareActions>
        </div>
      </div>
    </div>
  );
}
