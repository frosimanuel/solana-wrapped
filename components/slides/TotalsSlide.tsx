import { HeroNumber } from "@/components/slides/HeroNumber";
import { SlideFrame, Tile } from "@/components/slides/SlideFrame";
import { TokenChip } from "@/components/slides/TokenChip";
import type { TotalsSlide as View } from "@/lib/slides/view-model";

export function TotalsSlide({ view }: { readonly view: View }): React.JSX.Element {
  const d = view.data;
  return (
    <SlideFrame view={view}>
      {d ? (
        <>
          <HeroNumber value={d.trades.split(" ")[0] ?? d.trades} a11yLabel={`You made ${d.trades}`} />
          <p className="text-md">{d.trades}</p>
          <div className="grid grid-cols-2 gap-3">
            <Tile label="Tokens" value={d.tokens} />
            <Tile label="Volume" value={d.volume} />
          </div>
          {d.topToken ? <TokenChip symbol={d.topToken.symbol} mint={d.topToken.mint} logoUrl={d.topToken.logoUrl} /> : null}
        </>
      ) : null}
    </SlideFrame>
  );
}
