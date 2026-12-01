import { SlideFrame, Tile } from "@/components/slides/SlideFrame";
import { TokenChip } from "@/components/slides/TokenChip";
import type { BusiestDaySlide as View } from "@/lib/slides/view-model";

export function BusiestDaySlide({ view }: { readonly view: View }): React.JSX.Element {
  const d = view.data;
  return (
    <SlideFrame view={view}>
      {d ? (
        <>
          <p className="font-display text-xl">{d.date}</p>
          <div className="grid grid-cols-2 gap-3">
            <Tile label="Trades" value={d.trades} />
            <Tile label="Moved" value={d.volume} />
          </div>
          <p className="text-sm text-text-2">Busiest hour: {d.busiestHour}</p>
          {d.topToken ? <TokenChip symbol={d.topToken.symbol} mint={d.topToken.mint} logoUrl={d.topToken.logoUrl} /> : null}
        </>
      ) : null}
    </SlideFrame>
  );
}
