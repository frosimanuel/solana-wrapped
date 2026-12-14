"use client";

import { WrappedHero } from "@/components/slides/WrappedHero";
import { landStyle } from "@/components/slides/n2-land";
import { useBeat } from "@/components/stage/use-beat";
import { formatCount } from "@/lib/content/format";
import type { NftsSlide as View } from "@/lib/slides/view-model";

/**
 * NFTS, night field: how many NFTs the wallet holds now. Setup: the short line. Reveal: the count as the hero, then the
 * one punchline, then the top collection's name and count when there is one. It says nothing about when an NFT arrived or
 * left, and shows no value. Settled shows everything at once.
 */
export function NftsSlide({ view }: { readonly view: View }): React.JSX.Element | null {
  const { phase, settled } = useBeat();
  const d = view.data;
  if (d === null) return null;
  const revealed = settled || phase === "reveal" || phase === "settled";
  const punchline = view.punchlines[0];
  return (
    <div className="relative flex min-h-full flex-1 flex-col justify-center-safe gap-5 pb-14">
      <p className="type-sentence">{view.setup}</p>
      {view.hero === null ? <p className="type-display-word">{formatCount(d.count)}</p> : <WrappedHero hero={view.hero} />}
      {punchline === undefined ? null : (
        <p data-nfts-punchline="" className="text-body font-extrabold tracking-[-0.02em]" style={landStyle(revealed, settled, 0)}>
          {punchline.text}
        </p>
      )}
      {d.topCollection === null ? null : (
        <p data-nfts-top="" className="type-row flex items-baseline gap-4 py-3" style={landStyle(revealed, settled, 120)}>
          <span className="min-w-0 flex-1 truncate">{d.topCollection.name}</span>
          <span className="shrink-0 text-right tabular-nums">{formatCount(d.topCollection.count)} here</span>
        </p>
      )}
    </div>
  );
}
