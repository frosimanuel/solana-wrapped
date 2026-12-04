import { BusiestSlide } from "@/components/slides/BusiestSlide";
import { Day1Slide } from "@/components/slides/Day1Slide";
import { LongHoldSlide } from "@/components/slides/LongHoldSlide";
import { RhythmSlide } from "@/components/slides/RhythmSlide";
import type { ScreenRenderers } from "@/components/slides/screen-registry";

/**
 * Lane N1's screen renderers (wave-c.md 4.2). Only lane N1 edits this file; the registry spreads it, so three screen lanes
 * never write the same file. Add one line per screen.
 */
export const N1_RENDERERS: ScreenRenderers = {
  day1: (view) => <Day1Slide view={view} />,
  busiest: (view) => <BusiestSlide view={view} />,
  rhythm: (view) => <RhythmSlide view={view} />,
  longhold: (view) => <LongHoldSlide view={view} />,
};
