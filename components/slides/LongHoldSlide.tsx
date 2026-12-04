"use client";

import { BeatBar, Rise, useN1Phase } from "@/components/slides/N1Parts";
import { EmptyState } from "@/components/slides/states";
import { TokenChip } from "@/components/slides/TokenChip";
import { WrappedHero } from "@/components/slides/WrappedHero";
import type { LongHoldSlide as View } from "@/lib/slides/view-model";

/** LONGHOLD, "Your longest hold" (pink field). The days held are the hero; the token and the view's sentence follow. */
export function LongHoldSlide({ view }: { readonly view: View }): React.JSX.Element {
  const { settled, beatOn, revealed, setupOn } = useN1Phase();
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
    <div data-testid="longhold" className="relative flex min-h-full flex-col gap-6">
      <h2 className="sr-only">{view.label}</h2>
      <Rise shown={setupOn} settled={settled} className="type-sentence">
        {view.setup}
      </Rise>
      <BeatBar on={beatOn} settled={settled} />
      {view.hero === null ? <p className="type-headline">{`${d.days} days`}</p> : <WrappedHero hero={view.hero} />}
      <Rise shown={revealed} settled={settled} delayMs={200} as="div" className="flex items-center gap-3">
        <TokenChip symbol={d.token.symbol} mint={d.token.mint} logoUrl={d.token.logoUrl} />
      </Rise>
      <Rise shown={revealed} settled={settled} delayMs={350} className="type-sentence">
        {d.sentence}
      </Rise>
    </div>
  );
}
