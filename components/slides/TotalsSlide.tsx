import { HeroNumber } from "@/components/slides/HeroNumber";
import { Row, SlideFrame, Spec } from "@/components/slides/SlideFrame";
import { TokenChip } from "@/components/slides/TokenChip";
import { BEATS, atStyle, listStyle } from "@/lib/motion";
import type { TotalsSlide as View } from "@/lib/slides/view-model";

interface TotalsSlideProps {
  readonly view: View;
  /** Set when only the most traded tokens were priced. The caveat lives in the Method drawer (the Deck adds it), not on the slide. */
  readonly pricedTopTokens?: number | null;
  /** Set when the history cap cut the report short. */
  readonly truncatedAt?: string | null;
}

export function TotalsSlide({ view, truncatedAt = null }: TotalsSlideProps): React.JSX.Element {
  const d = view.data;
  const b = BEATS.totals;
  // The window caveat is an honesty line, so it stays on the slide, folded into the subline as one short line.
  const frameView = truncatedAt === null ? view : { ...view, subline: `Covers January 1 to ${truncatedAt} only.` };
  const captionStyle = atStyle(b.captionStartMs, b.captionFadeMs);
  const linesStyle = atStyle(b.extraLinesStartMs);
  return (
    <SlideFrame view={frameView} punchlineStartMs={b.extraLinesStartMs + b.rowStepMs}>
      {d ? (
        <>
          <div className="flex flex-col gap-3">
            <HeroNumber value={d.tradeCount} a11yLabel={d.hero} />
            <p data-m="fade" className="text-body" style={captionStyle}>
              {d.hero}
            </p>
          </div>
          <Spec>
            <Row label="Tokens" value={d.tokens} stage={listStyle(b.rowsStartMs, b.rowStepMs, 0)} />
            <Row label="Volume" value={d.volume} stage={listStyle(b.rowsStartMs, b.rowStepMs, 1)} />
            {d.topToken ? (
              <Row
                label="Top token"
                value={<TokenChip symbol={d.topToken.symbol} mint={d.topToken.mint} logoUrl={d.topToken.logoUrl} />}
                stage={listStyle(b.rowsStartMs, b.rowStepMs, 2)}
              />
            ) : null}
          </Spec>
          {d.busiestLine ? (
            <p data-m="fade" className="text-body" style={linesStyle}>
              {d.busiestLine}
            </p>
          ) : null}
          {d.extraLines.map((line) => (
            <p key={line} data-m="fade" className="text-meta text-text-2" style={linesStyle}>
              {line}
            </p>
          ))}
        </>
      ) : null}
    </SlideFrame>
  );
}
