"use client";

import { CardSlide } from "@/components/slides/CardSlide";
import { GraveyardSlide } from "@/components/slides/GraveyardSlide";
import { IntroSlide } from "@/components/slides/IntroSlide";
import { PercentileSlide } from "@/components/slides/PercentileSlide";
import { ShareProvider, type GetJobId } from "@/components/slides/share-context";
import { renderNewScreen } from "@/components/slides/screen-registry";
import { StoryShell, type Mood, type StorySlide } from "@/components/slides/StoryShell";
import { TotalsSlide } from "@/components/slides/TotalsSlide";
import { TradesSlide } from "@/components/slides/TradesSlide";
import { WhatIfSlide } from "@/components/slides/WhatIfSlide";
import type { CardModel } from "@/lib/card/model";
import { formatCount } from "@/lib/content/format";
import { PARTIAL_NOTICE } from "@/lib/slides/copy";
import type { RegretChartView } from "@/lib/slides/regret-chart";
import type { Banners, ProvenanceView, SlideView, SlideViewModel } from "@/lib/slides/view-model";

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

const DAY_MS = 86_400_000;
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
/** The report year; the cut label ("January 5") carries no year. */
const CUT_YEAR = 2026;

/**
 * How many days a cut report covers, or null for a full report or when it cannot be told. The rhythm screen's window is
 * exact (it knows a late start); without it the cut day ("January 5") counts from January 1. Pure.
 */
export function cutWindowDays(model: Pick<SlideViewModel, "slides" | "banners">): number | null {
  const cutAt = model.banners.truncatedAt;
  if (cutAt === null) return null;
  const rhythm = model.slides.find((view) => view.key === "rhythm");
  if (rhythm !== undefined && rhythm.key === "rhythm" && rhythm.data !== null) {
    const span = (Date.parse(rhythm.data.windowEnd) - Date.parse(rhythm.data.windowStart)) / DAY_MS + 1;
    if (Number.isFinite(span) && span >= 1) return Math.round(span);
  }
  const match = /^([A-Z][a-z]+) (\d{1,2})$/.exec(cutAt);
  if (match === null) return null;
  const month = MONTHS.indexOf(match[1] ?? "");
  if (month < 0) return null;
  return Math.round((Date.UTC(CUT_YEAR, month, Number(match[2])) - Date.UTC(CUT_YEAR, 0, 1)) / DAY_MS) + 1;
}

function renderSlide(
  view: SlideView,
  sharingOff: boolean,
  banners: Banners,
  cardModel: CardModel | null,
  windowDays: number | null,
  regretChart: RegretChartView | null,
): React.ReactNode {
  switch (view.key) {
    case "intro":
      return <IntroSlide view={view} windowDays={windowDays} />;
    case "totals":
      return <TotalsSlide view={view} pricedTopTokens={banners.pricedTopTokens} truncatedAt={banners.truncatedAt} truncatedLine={banners.truncatedLine} />;
    case "trades":
      return <TradesSlide view={view} />;
    case "graveyard":
      return <GraveyardSlide view={view} />;
    case "what-if":
      return <WhatIfSlide view={view} regretChart={regretChart} />;
    case "percentile":
      return <PercentileSlide view={view} />;
    case "card":
      return <CardSlide view={view} sharingOff={sharingOff} model={cardModel} />;
    default:
      return renderNewScreen(view);
  }
}

export interface DeckProps {
  readonly model: SlideViewModel;
  /** Resolves the job id for the share call. Leave out in demo mode: there is no job, so no Share button. */
  readonly getJobId?: GetJobId;
  /** The model the share image is drawn from. With it the card slide shows that card (D-042). */
  readonly cardModel?: CardModel | null;
  /** Open on this screen (a slide key). An unknown key opens on the first screen. Used by /dev/deck and the live deck's ?at=. */
  readonly initialKey?: string;
  /** Called with the key of the screen the deck moved to. */
  readonly onSlideChange?: (key: string) => void;
  /** The what-if slide's chart (`regretChartFor(report.extras)`); null or absent draws none. */
  readonly regretChart?: RegretChartView | null;
}

/** The "priced the top N tokens" caveat lives in the Method drawer, not on the Totals slide (it overflowed 375x812). */
function provenanceFor(view: SlideView, banners: Banners): ProvenanceView {
  const isPartialTotals = view.key === "totals" && banners.pricedTopTokens !== null;
  if (!isPartialTotals || banners.pricedTopTokens === null) return view.provenance;
  const note = PARTIAL_NOTICE.replace("{N}", formatCount(banners.pricedTopTokens));
  return { ...view.provenance, notes: [...(view.provenance.notes ?? []), note] };
}

export function Deck({ model, getJobId, cardModel = null, initialKey, onSlideChange, regretChart = null }: DeckProps): React.JSX.Element {
  const { banners } = model;
  const windowDays = cutWindowDays(model);
  const slides: StorySlide[] = model.slides.map((view) => {
    return {
      id: view.key,
      title: view.label,
      mood: moodFor(view),
      inverted: view.key === "graveyard" || view.key === "card",
      source: view.source,
      provenance: provenanceFor(view, banners),
      // The card shows Share only when it has a face to share; the pill must not lead to a card without one.
      shareable: view.key !== "card" || view.data !== null,
      children: renderSlide(view, banners.sharingOff, banners, cardModel, windowDays, regretChart),
    };
  });
  const personaView = model.slides.find((view) => view.key === "persona");
  const archetypeWhy = personaView !== undefined && personaView.key === "persona" ? personaView.data?.why : undefined;
  const keyIndex = initialKey === undefined ? -1 : model.slides.findIndex((view) => view.key === initialKey);
  const initialIndex = Math.max(keyIndex, 0);
  function onIndexChange(index: number): void {
    const key = model.slides[index]?.key;
    if (key !== undefined) onSlideChange?.(key);
  }
  const shell = <StoryShell slides={slides} initialIndex={initialIndex} onIndexChange={onIndexChange} archetypeWhy={archetypeWhy} profitLabels={model.profitLabels} isCut={model.banners.truncatedAt !== null} />;
  if (getJobId === undefined) return shell;
  return <ShareProvider value={getJobId}>{shell}</ShareProvider>;
}
