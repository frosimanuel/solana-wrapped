import { HeroNumber } from "@/components/slides/HeroNumber";
import { Row, SlideFrame, Spec } from "@/components/slides/SlideFrame";
import { TokenChip } from "@/components/slides/TokenChip";
import { PartialNotice, TruncatedNotice } from "@/components/slides/states";
import type { TotalsSlide as View } from "@/lib/slides/view-model";

interface TotalsSlideProps {
  readonly view: View;
  /** Set when only the most traded tokens were priced; the disclosure sits above the fold, under the hero. */
  readonly pricedTopTokens?: number | null;
  /** Set when the history cap cut the report short. */
  readonly truncatedAt?: string | null;
}

export function TotalsSlide({ view, pricedTopTokens = null, truncatedAt = null }: TotalsSlideProps): React.JSX.Element {
  const d = view.data;
  return (
    <SlideFrame view={view}>
      {d ? (
        <>
          <div className="flex flex-col gap-3">
            <HeroNumber value={d.tradeCount} a11yLabel={d.hero} />
            <p className="text-body">{d.hero}</p>
            {truncatedAt !== null ? <TruncatedNotice date={truncatedAt} /> : null}
            {pricedTopTokens !== null ? <PartialNotice count={pricedTopTokens} /> : null}
          </div>
          <Spec>
            <Row label="Active days" value={d.activeDays} />
            <Row label="Tokens" value={d.tokens} />
            <Row label="Volume" value={d.volume} />
            {d.topToken ? (
              <Row label="Top token" value={<TokenChip symbol={d.topToken.symbol} mint={d.topToken.mint} logoUrl={d.topToken.logoUrl} />} />
            ) : null}
          </Spec>
          {d.busiestLine ? <p className="text-body">{d.busiestLine}</p> : null}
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
