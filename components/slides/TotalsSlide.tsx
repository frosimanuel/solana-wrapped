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
          <HeroNumber value={d.tradeCount} a11yLabel={d.hero} />
          <p className="text-md">{d.hero}</p>
          <div className="grid grid-cols-2 gap-3">
            <Tile label="Active days" value={d.activeDays} />
            <Tile label="Tokens" value={d.tokens} />
            <Tile label="Volume" value={d.volume} />
          </div>
          {d.busiestLine ? <p className="text-md">{d.busiestLine}</p> : null}
          {d.extraLines.map((line) => (
            <p key={line} className="text-sm text-text-2">
              {line}
            </p>
          ))}
          {d.topToken ? <TokenChip symbol={d.topToken.symbol} mint={d.topToken.mint} logoUrl={d.topToken.logoUrl} /> : null}
        </>
      ) : null}
    </SlideFrame>
  );
}
