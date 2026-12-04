"use client";

import "./doa.css";
import { TokenChip } from "@/components/slides/TokenChip";
import { WrappedHero } from "@/components/slides/WrappedHero";
import { landStyle } from "@/components/slides/n2-land";
import { useBeat } from "@/components/stage/use-beat";
import type { DoaSlide as View } from "@/lib/slides/view-model";

/**
 * DOA, night field: the shortest life among the dead tokens. Setup: the short line. Reveal: the days as the hero, then
 * the token (marked dead in words) with how long it lived, then the view's sentence. Plain copy, no mockery: a token
 * that stopped trading is a fact about the market, not a punchline. Settled shows everything at once.
 */
export function DoaSlide({ view }: { readonly view: View }): React.JSX.Element | null {
  const { phase, settled } = useBeat();
  const d = view.data;
  if (d === null) return null;
  const revealed = settled || phase === "reveal" || phase === "settled";
  return (
    <div className="relative flex min-h-full flex-1 flex-col justify-center-safe gap-5 pb-14">
      <p className="type-sentence">{view.setup}</p>
      {view.hero === null ? <p className="type-headline">{d.lived}</p> : <WrappedHero hero={view.hero} />}
      <div data-part="token" className="doa-life" style={landStyle(revealed, settled, 150)}>
        <TokenChip symbol={d.token.symbol} mint={d.token.mint} logoUrl={d.token.logoUrl} dead />
        <span className="type-tag">Lived {d.lived}</span>
      </div>
      <p data-part="sentence" className="type-sentence doa-sentence" style={landStyle(revealed, settled, 300)}>
        {d.sentence}
      </p>
    </div>
  );
}
