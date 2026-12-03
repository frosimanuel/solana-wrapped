"use client";

import { CardSlide } from "@/components/slides/CardSlide";
import { GraveyardSlide } from "@/components/slides/GraveyardSlide";
import { IntroSlide } from "@/components/slides/IntroSlide";
import { PercentileSlide } from "@/components/slides/PercentileSlide";
import { ShareProvider, type GetJobId } from "@/components/slides/share-context";
import { StoryShell, type Mood, type StorySlide } from "@/components/slides/StoryShell";
import { TotalsSlide } from "@/components/slides/TotalsSlide";
import { TradesSlide } from "@/components/slides/TradesSlide";
import { WhatIfSlide } from "@/components/slides/WhatIfSlide";
import type { CardModel } from "@/lib/card/model";
import type { Banners, SlideView, SlideViewModel } from "@/lib/slides/view-model";

function moodFor(view: SlideView): Mood {
  if (view.key === "graveyard") return "grave";
  if (view.key === "percentile") return "gain";
  if (view.key === "trades" && view.data !== null) {
    if (view.data.win === null) return "loss";
    return "gain";
  }
  if (view.key === "what-if" && view.data?.sol) return view.data.sol.ahead ? "gain" : "loss";
  return "neutral";
}

function renderSlide(view: SlideView, sharingOff: boolean, banners: Banners, cardModel: CardModel | null): React.ReactNode {
  switch (view.key) {
    case "intro":
      return <IntroSlide view={view} />;
    case "totals":
      return <TotalsSlide view={view} pricedTopTokens={banners.pricedTopTokens} truncatedAt={banners.truncatedAt} />;
    case "trades":
      return <TradesSlide view={view} />;
    case "graveyard":
      return <GraveyardSlide view={view} />;
    case "what-if":
      return <WhatIfSlide view={view} />;
    case "percentile":
      return <PercentileSlide view={view} />;
    case "card":
      return <CardSlide view={view} sharingOff={sharingOff} model={cardModel} />;
  }
}

export interface DeckProps {
  readonly model: SlideViewModel;
  /** Resolves the job id for the share call. Leave out in demo mode: there is no job, so no Share button. */
  readonly getJobId?: GetJobId;
  /** The model the share image is drawn from. With it the card slide shows that card (D-042). */
  readonly cardModel?: CardModel | null;
}

export function Deck({ model, getJobId, cardModel = null }: DeckProps): React.JSX.Element {
  const { banners } = model;
  const slides: StorySlide[] = model.slides.map((view) => {
    return {
      id: view.key,
      title: view.label,
      mood: moodFor(view),
      inverted: view.key === "graveyard" || view.key === "card",
      provenance: view.provenance,
      children: renderSlide(view, banners.sharingOff, banners, cardModel),
    };
  });
  const shell = <StoryShell slides={slides} />;
  if (getJobId === undefined) return shell;
  return <ShareProvider value={getJobId}>{shell}</ShareProvider>;
}
