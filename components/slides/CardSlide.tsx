"use client";

import "./card-motion.css";
import {
  CARD_FACE_BOX,
  CARD_FACE_FIT_CLASS,
  CardFace,
} from "@/components/slides/CardFace";
import { ShareActions } from "@/components/slides/ShareActions";
import { OnchainCollectible } from "@/components/collectible/OnchainCollectible";
import { ShareReveal } from "@/components/slides/ShareReveal";
import { TurnReveal } from "@/components/slides/TurnReveal";
import { ArtLayer } from "@/components/art";
import { useBeat } from "@/components/stage/use-beat";
import { useScreenActive, useSettled } from "@/components/stage/use-settle";
import { artVisible, isPlaceholder } from "@/lib/art/manifest";
import type { CardModel } from "@/lib/card/model";
import { BEATS, EASE } from "@/lib/motion/beats";
import { atStyle } from "@/lib/motion/delays";
import type { CardSlide as View } from "@/lib/slides/view-model";

export interface CardSlideProps {
  readonly view: View;
  readonly sharingOff?: boolean;
  /** The share model: the owner of the face's title, rows, address and period when present (D-058). */
  readonly model?: CardModel | null;
}

const TURN_TIMING = {
  edgeStartMs: BEATS.card.edgeStartMs,
  edgeMs: BEATS.card.edgeMs,
  faceStartMs: BEATS.card.faceStartMs,
  faceMs: BEATS.card.faceMs,
  faceFadeMs: BEATS.card.faceFadeMs,
} as const;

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

/** The setup line rises 12 px and fades in over 320 ms (direction section 6). */
const SETUP_FADE_MS = 320;

function SetupLine({ text }: { readonly text: string }): React.JSX.Element {
  const isSettled = useSettled();
  const isActive = useScreenActive();
  return (
    <p
      data-testid="card-setup"
      data-run={isActive ? "true" : "false"}
      data-settled={isSettled ? "true" : "false"}
      className="card-stage type-sentence"
      style={
        {
          ...atStyle(0, SETUP_FADE_MS),
          "--card-ease": EASE.out,
        } as React.CSSProperties
      }
    >
      {text}
    </p>
  );
}

/**
 * Screen 7, on the sun field (U1; direction section 8). Setup line, the card turns in from the
 * beat on, then Share. The face carries the persona's object (R1-01, CardFace). Replay and Try another wallet are the End row in the
 * shell footer. The container stays transparent: the backdrop shows through (D-051).
 */
export function CardSlide({
  view,
  sharingOff = false,
  model = null,
}: CardSlideProps): React.JSX.Element {
  const { settled } = useBeat();
  const d = view.data;
  if (d === null) {
    return (
      <>
        <SetupLine text={view.setup} />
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
        <SetupLine text={view.setup} />
        <div
          className={`relative w-full ${CARD_FACE_FIT_CLASS}`}
          style={CARD_FACE_BOX}
        >
          <TurnReveal
            timing={TURN_TIMING}
            className="h-full w-full [--turn-radius:14px]"
          >
            <CardFace data={d} settled={settled} model={model} />
          </TurnReveal>
        </div>
        <ShareReveal>
          <ShareActions initiallyOff={sharingOff} />
          {sharingOff ? null : <OnchainCollectible />}
        </ShareReveal>
      </div>
    </div>
  );
}
