import { QuizSlide } from "@/components/slides/QuizSlide";
import { Top5Slide } from "@/components/slides/Top5Slide";
import { HeldSlide } from "@/components/slides/HeldSlide";
import { NftsSlide } from "@/components/slides/NftsSlide";
import { DoaSlide } from "@/components/slides/DoaSlide";
import { SurvivorsSlide } from "@/components/slides/SurvivorsSlide";
import type { ScreenRenderers } from "@/components/slides/screen-registry";

/**
 * Lane N2's screen renderers (wave-c.md 4.2). Only lane N2 edits this file; the registry spreads it, so three screen lanes
 * never write the same file. Add one line per screen:
 *
 *   day1: (view) => <Day1Slide view={view} />,
 */
export const N2_RENDERERS: ScreenRenderers = {
  quiz: (view) => <QuizSlide view={view} />,
  top5: (view) => <Top5Slide view={view} />,
  held: (view) => <HeldSlide view={view} />,
  nfts: (view) => <NftsSlide view={view} />,
  doa: (view) => <DoaSlide view={view} />,
  survivors: (view) => <SurvivorsSlide view={view} />,
};
