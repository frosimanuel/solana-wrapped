import { HeroNumber } from "@/components/slides/HeroNumber";
import { SlideFrame } from "@/components/slides/SlideFrame";
import { TokenChip } from "@/components/slides/TokenChip";
import type { TradeHalf, TradesSlide as View } from "@/lib/slides/view-model";

/** The loss never renders larger than the win (slides.md Rule 3), so next to a win it drops a step. */
const SECONDARY_SIZE = "text-[48px]";

function Half({ half, kind, secondary }: { readonly half: TradeHalf; readonly kind: "win" | "loss"; readonly secondary: boolean }): React.JSX.Element {
  const isWin = kind === "win";
  const sign = isWin ? "+" : "-";
  const realizedNote = half.realized ? "" : ", still holding";
  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-baseline justify-between gap-4">
        <p className="text-label font-semibold tracking-[0.08em] text-text-2 uppercase">{isWin ? "Best trade" : "Toughest trade"}</p>
        <TokenChip symbol={half.token.symbol} mint={half.token.mint} logoUrl={half.token.logoUrl} dead={half.dead} />
      </div>
      <HeroNumber
        value={`${sign}${half.amount}`}
        a11yLabel={`${isWin ? "Profit" : "Loss"} of ${half.amount} on ${half.token.symbol}${realizedNote}`}
        tone={isWin ? "gain" : "loss"}
        signed
        accent={isWin}
        className={secondary ? SECONDARY_SIZE : undefined}
      />
      <p className="text-meta text-text-2">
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
    <SlideFrame view={view}>
      {d ? (
        <>
          <p className="sr-only">{d.hero}</p>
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
