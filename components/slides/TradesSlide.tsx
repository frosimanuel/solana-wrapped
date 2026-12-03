import { HeroNumber } from "@/components/slides/HeroNumber";
import { SlideFrame } from "@/components/slides/SlideFrame";
import { TokenChip } from "@/components/slides/TokenChip";
import { BEATS, atStyle } from "@/lib/motion";
import type { TradeHalf, TradesSlide as View } from "@/lib/slides/view-model";

/**
 * `second` is the toughest trade under a best trade. It arrives after the best figure has landed: label at 2,260,
 * the figure final (no count) after a 500 ms hold, then the details. Only the first figure counts (rule 1).
 */
function Half({ half, kind, secondary }: { readonly half: TradeHalf; readonly kind: "win" | "loss"; readonly secondary: boolean }): React.JSX.Element {
  const isWin = kind === "win";
  const sign = isWin ? "+" : "-";
  const realizedNote = half.realized ? "" : ", still holding";
  const b = BEATS.trades;
  const labelStyle = secondary ? atStyle(b.toughestLabelStartMs, b.toughestLabelFadeMs) : atStyle(b.bestCaptionStartMs);
  const figureStyle = secondary ? atStyle(b.toughestFigureStartMs) : undefined;
  return (
    <section className="flex flex-col gap-3">
      <div data-m="fade" className="flex items-baseline justify-between gap-4" style={labelStyle}>
        <p className="text-label font-semibold tracking-[0.08em] text-text-2 uppercase">{isWin ? "Best trade" : "Toughest trade"}</p>
        <TokenChip symbol={half.token.symbol} mint={half.token.mint} logoUrl={half.token.logoUrl} dead={half.dead} />
      </div>
      <div data-m={secondary ? "rise" : undefined} style={figureStyle}>
        <HeroNumber
          value={`${sign}${half.amount}`}
          a11yLabel={`${isWin ? "Profit" : "Loss"} of ${half.amount} on ${half.token.symbol}${realizedNote}`}
          tone={isWin ? "gain" : "loss"}
          signed
          accent={isWin}
          count={!secondary}
          size={secondary ? "headline" : "display"}
          fit={!secondary}
        />
      </div>
      <p data-m="fade" className="text-meta text-text-2" style={atStyle(b.detailStartMs)}>
        {half.detail}
        {realizedNote}
      </p>
    </section>
  );
}

export function TradesSlide({ view }: { readonly view: View }): React.JSX.Element {
  const d = view.data;
  const hasBoth = d !== null && d.win !== null && d.loss !== null;
  return (
    <SlideFrame view={view} punchlineStartMs={BEATS.trades.detailStartMs + 250}>
      {d ? (
        <>
          {d.win ? <Half half={d.win} kind="win" secondary={false} /> : null}
          {d.loss ? (
            <div className={hasBoth ? "border-t border-line pt-6" : ""}>
              <Half half={d.loss} kind="loss" secondary={hasBoth} />
            </div>
          ) : null}
        </>
      ) : null}
    </SlideFrame>
  );
}
