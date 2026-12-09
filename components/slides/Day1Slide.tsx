"use client";

import { ClipBand, clipFor } from "@/components/motion/ClipBand";
import { useBeat } from "@/components/stage/use-beat";
import { Rise, useN1Phase } from "@/components/slides/N1Parts";
import { EmptyState } from "@/components/slides/states";
import { TokenChip } from "@/components/slides/TokenChip";
import { WrappedHero } from "@/components/slides/WrappedHero";
import type { Day1Slide as View } from "@/lib/slides/view-model";

/**
 * DAY1, "Where it started" (night field). Setup line, the beat left to the generated object (D-068), the first-swap date as the hero, then
 * the token and the sentence. Everything is the view's; the container is transparent over the stage.
 */
/** This screen's generated clip (motion-objects.md), or null until it ships. */
const DAY1_CLIP = clipFor("day1");

export function Day1Slide({ view }: { readonly view: View }): React.JSX.Element {
  const { settled, revealed, setupOn } = useN1Phase();
  const { active } = useBeat();
  const d = view.data;
  if (d === null) {
    return (
      <>
        <h2 className="sr-only">{view.label}</h2>
        <EmptyState text={view.emptyText ?? ""} />
      </>
    );
  }
  return (
    <div data-testid="day1" className="relative flex min-h-full flex-col gap-6">
      <h2 className="sr-only">{view.label}</h2>
      <Rise shown={setupOn} settled={settled} className="type-sentence">
        {view.setup}
      </Rise>
      {view.hero === null ? <p className="type-headline">{d.dateLabel}</p> : <WrappedHero hero={view.hero} />}
      {/* The first domino tips (motion-objects.md screen 4). */}
      <ClipBand asset={DAY1_CLIP} active={active} testId="day1-clip" className="min-h-0 -mt-6" />
      <Rise shown={revealed} settled={settled} delayMs={200} as="div" className="flex items-center gap-3">
        <TokenChip symbol={d.token.symbol} mint={d.token.mint} logoUrl={d.token.logoUrl} />
      </Rise>
      <Rise shown={revealed} settled={settled} delayMs={350} className="type-sentence">
        {d.sentence}
      </Rise>
    </div>
  );
}
