"use client";

import { WrappedHero } from "@/components/slides/WrappedHero";
import { Rise } from "@/components/slides/n3-rise";
import { useBeat } from "@/components/stage/use-beat";
import type { FeesSlide as View } from "@/lib/slides/view-model";

export const FEES_PLAIN =
  "A network fee is the small charge Solana takes every time a transaction goes through. A failed attempt still pays it.";

/**
 * Fees: the cost of trying. The hero is the view's own (the failed count when there were failures, else the dollars),
 * with its own unit and tag; under it the sentence, the dollars paid and the failed count, then what a fee is in plain
 * words. Nothing is recomputed here.
 */
export function FeesSlide({ view }: { readonly view: View }): React.JSX.Element | null {
  const { phase, settled, active } = useBeat();
  const d = view.data;
  if (d === null) return null;
  const revealed = phase === "reveal" || phase === "settled" || settled;
  return (
    <div data-testid="fees" className="relative flex flex-col gap-5">
      <Rise shown={active || settled} settled={settled} className="type-sentence relative">
        {view.setup}
      </Rise>
      {view.hero === null ? (
        <p className="type-headline relative">{d.paid}</p>
      ) : (
        <WrappedHero hero={view.hero} />
      )}
      <Rise shown={revealed} settled={settled} delayMs={250} className="type-sentence relative font-semibold">
        {d.sentence}
      </Rise>
      <dl className="relative flex flex-col">
        <Rise as="div" shown={revealed} settled={settled} delayMs={450} className="flex items-baseline justify-between gap-4 py-1.5">
          <dt className="type-tag">Fees paid</dt>
          <dd className="type-row-num text-right tabular-nums">{d.paid}</dd>
        </Rise>
        {d.failedCount > 0 ? (
          <Rise as="div" shown={revealed} settled={settled} delayMs={650} className="flex items-baseline justify-between gap-4 py-1.5">
            <dt className="type-tag">Failed attempts</dt>
            <dd className="type-row-num text-right tabular-nums">{d.failedCount}</dd>
          </Rise>
        ) : null}
      </dl>
      <Rise shown={revealed} settled={settled} delayMs={850} className="type-footer relative">
        {FEES_PLAIN}
      </Rise>
    </div>
  );
}
