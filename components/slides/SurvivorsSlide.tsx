"use client";

import "./doa.css";
import { TokenChip } from "@/components/slides/TokenChip";
import { WrappedHero } from "@/components/slides/WrappedHero";
import { landStyle } from "@/components/slides/n2-land";
import { useBeat } from "@/components/stage/use-beat";
import type { SurvivorsSlide as View } from "@/lib/slides/view-model";

const CHIPS_SHOWN = 6;
const CHIP_STEP_MS = 100;

/**
 * SURVIVORS, night field, only for wallets with no dead token: "all N still trading". Setup: the short line. Reveal:
 * the hero, then each token as a chip (six at most, then "+N more"), then the view's sentence. Settled shows everything.
 */
export function SurvivorsSlide({ view }: { readonly view: View }): React.JSX.Element | null {
  const { phase, settled } = useBeat();
  const d = view.data;
  if (d === null) return null;
  const revealed = settled || phase === "reveal" || phase === "settled";
  const shown = d.tokens.slice(0, CHIPS_SHOWN);
  const more = Math.max(d.count, d.tokens.length) - shown.length;
  return (
    <div className="relative flex min-h-full flex-1 flex-col justify-center-safe gap-5 pb-14">
      <p className="type-sentence">{view.setup}</p>
      {view.hero === null ? <p className="type-headline">All {d.count}</p> : <WrappedHero hero={view.hero} />}
      <ul className="survivor-chips">
        {shown.map((t, i) => (
          <li key={t.mint ?? `${i}-${t.symbol}`} data-survivor="" style={landStyle(revealed, settled, i * CHIP_STEP_MS)}>
            <TokenChip symbol={t.symbol} mint={t.mint} logoUrl={t.logoUrl} />
          </li>
        ))}
      </ul>
      {more > 0 ? (
        <p className="type-tag" style={landStyle(revealed, settled, CHIPS_SHOWN * CHIP_STEP_MS)}>
          +{more} more
        </p>
      ) : null}
      <p className="type-sentence doa-sentence" style={landStyle(revealed, settled, (CHIPS_SHOWN + 1) * CHIP_STEP_MS)}>
        {d.sentence}
      </p>
    </div>
  );
}
