"use client";

import { ClipBand, clipFor } from "@/components/motion/ClipBand";
import { useBeat } from "@/components/stage/use-beat";
import { Rise, shortDate, useN1Phase } from "@/components/slides/N1Parts";
import { EmptyState } from "@/components/slides/states";
import { TokenChip } from "@/components/slides/TokenChip";
import { WrappedHero } from "@/components/slides/WrappedHero";
import type { BusiestSlide as View } from "@/lib/slides/view-model";

/**
 * BUSIEST, "Your busiest day" (night field). The day's trade count is the hero; the date, the peak hour (always UTC,
 * from the view) and the most traded token sit under it.
 */
/** This screen's generated clip (motion-objects.md), or null until it ships. */
const BUSIEST_CLIP = clipFor("busiest");

export function BusiestSlide({ view }: { readonly view: View }): React.JSX.Element {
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
  const day = shortDate(d.dateLabel);
  const when = d.hourLabel === null ? day : `${day} · peak ${d.hourLabel}`;
  return (
    <div data-testid="busiest" className="relative flex min-h-full flex-col gap-6">
      <h2 className="sr-only">{view.label}</h2>
      <Rise shown={setupOn} settled={settled} className="type-sentence">
        {view.setup}
      </Rise>
      {view.hero === null ? <p className="type-headline">{`${d.swaps} trades`}</p> : <WrappedHero hero={view.hero} />}
      {/* The tallest stack of coins (motion-objects.md screen 5). */}
      <ClipBand asset={BUSIEST_CLIP} active={active} testId="busiest-clip" className="min-h-0 -mt-6" />
      <Rise shown={revealed} settled={settled} delayMs={200} className="type-tag">
        {when}
      </Rise>
      {d.token === null ? null : (
        <Rise shown={revealed} settled={settled} delayMs={300} as="div" className="flex items-center gap-3">
          <TokenChip symbol={d.token.symbol} mint={d.token.mint} logoUrl={d.token.logoUrl} />
        </Rise>
      )}
      {/* R2-14: the sentence carries only the dollars; a day with no priced volume has none, so nothing renders. */}
      {d.sentence === "" ? null : (
        <Rise shown={revealed} settled={settled} delayMs={400} className="type-sentence">
          {d.sentence}
        </Rise>
      )}
    </div>
  );
}
