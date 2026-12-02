import { HeroNumber } from "@/components/slides/HeroNumber";
import { Row, SlideFrame, Spec } from "@/components/slides/SlideFrame";
import { TokenChip } from "@/components/slides/TokenChip";
import type { TotalsSlide as View } from "@/lib/slides/view-model";

/** The label already names the unit, so the row shows the leading figure ("3 active days" becomes "3"). */
function figureOf(text: string): string {
  const space = text.indexOf(" ");
  if (space === -1) return text;
  return text.slice(0, space);
}

export function TotalsSlide({ view }: { readonly view: View }): React.JSX.Element {
  const d = view.data;
  return (
    <SlideFrame view={view}>
      {d ? (
        <>
          <div className="flex flex-col gap-3">
            <HeroNumber value={d.tradeCount} a11yLabel={d.hero} />
            <p className="text-md">{d.hero}</p>
          </div>
          <Spec>
            <Row label="Active days" value={figureOf(d.activeDays)} />
            <Row label="Tokens" value={figureOf(d.tokens)} />
            <Row label="Volume" value={figureOf(d.volume)} />
            {d.topToken ? (
              <Row label="Top token" value={<TokenChip symbol={d.topToken.symbol} mint={d.topToken.mint} logoUrl={d.topToken.logoUrl} />} />
            ) : null}
          </Spec>
          {d.busiestLine ? <p className="text-md">{d.busiestLine}</p> : null}
          {d.extraLines.map((line) => (
            <p key={line} className="text-meta text-text-2">
              {line}
            </p>
          ))}
        </>
      ) : null}
    </SlideFrame>
  );
}
