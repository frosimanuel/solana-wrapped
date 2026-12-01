"use client";

import { AirdropsAndFeesSlide } from "@/components/slides/AirdropsAndFeesSlide";
import { BiggestLossSlide } from "@/components/slides/BiggestLossSlide";
import { BiggestWinSlide } from "@/components/slides/BiggestWinSlide";
import { BusiestDaySlide } from "@/components/slides/BusiestDaySlide";
import { ClosingSlide } from "@/components/slides/ClosingSlide";
import { CounterfactualSlide } from "@/components/slides/CounterfactualSlide";
import { GraveyardSlide } from "@/components/slides/GraveyardSlide";
import { IntroSlide } from "@/components/slides/IntroSlide";
import { PercentileSlide } from "@/components/slides/PercentileSlide";
import { ShareProvider, type GetJobId } from "@/components/slides/share-context";
import { ShareCardSlide } from "@/components/slides/ShareCardSlide";
import { SolStorySlide } from "@/components/slides/SolStorySlide";
import { StoryShell, type Mood, type StorySlide } from "@/components/slides/StoryShell";
import { TotalsSlide } from "@/components/slides/TotalsSlide";
import { FallbackBanner, PartialNotice, TruncatedNotice } from "@/components/slides/states";
import type { SlideView, SlideViewModel } from "@/lib/slides/view-model";

function moodFor(view: SlideView): Mood {
  if (view.key === "graveyard") return "grave";
  if (view.key === "biggest-loss") return "loss";
  if (view.key === "biggest-win" || view.key === "percentile") return "gain";
  if (view.key === "sol-story" && view.data !== null) return view.data.ahead ? "gain" : "loss";
  return "neutral";
}

function renderSlide(view: SlideView, sharingOff: boolean): React.ReactNode {
  switch (view.key) {
    case "intro":
      return <IntroSlide view={view} />;
    case "totals":
      return <TotalsSlide view={view} />;
    case "busiest-day":
      return <BusiestDaySlide view={view} />;
    case "biggest-win":
      return <BiggestWinSlide view={view} />;
    case "biggest-loss":
      return <BiggestLossSlide view={view} />;
    case "counterfactual":
      return <CounterfactualSlide view={view} />;
    case "graveyard":
      return <GraveyardSlide view={view} />;
    case "percentile":
      return <PercentileSlide view={view} />;
    case "airdrops-and-fees":
      return <AirdropsAndFeesSlide view={view} />;
    case "sol-story":
      return <SolStorySlide view={view} />;
    case "closing-card":
      return <ClosingSlide view={view} />;
    case "share-card":
      return <ShareCardSlide view={view} sharingOff={sharingOff} />;
  }
}

export interface DeckProps {
  readonly model: SlideViewModel;
  /** Resolves the job id for the share call. Leave out in demo mode: there is no job, so no Share button. */
  readonly getJobId?: GetJobId;
}

export function Deck({ model, getJobId }: DeckProps): React.JSX.Element {
  const { banners } = model;
  const slides: StorySlide[] = model.slides.map((view) => {
    const isTotals = view.key === "totals";
    return {
      id: view.key,
      title: view.label,
      mood: moodFor(view),
      provenance: view.provenance,
      children: (
        <>
          {renderSlide(view, banners.sharingOff)}
          {isTotals && banners.fallbackMode ? <FallbackBanner /> : null}
          {isTotals && banners.pricedTopTokens !== null ? <PartialNotice count={banners.pricedTopTokens} /> : null}
          {isTotals && banners.truncatedAt !== null ? <TruncatedNotice date={banners.truncatedAt} /> : null}
        </>
      ),
    };
  });
  const shell = <StoryShell slides={slides} />;
  if (getJobId === undefined) return shell;
  return <ShareProvider value={getJobId}>{shell}</ShareProvider>;
}
