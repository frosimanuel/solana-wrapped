import { HeroNumber } from "@/components/slides/HeroNumber";
import { SlideFrame } from "@/components/slides/SlideFrame";
import { TokenChip } from "@/components/slides/TokenChip";
import type { TradeHalf, TradesSlide as View } from "@/lib/slides/view-model";

function Half({ half, kind }: { readonly half: TradeHalf; readonly kind: "win" | "loss" }): React.JSX.Element {
  const isWin = kind === "win";
  const sign = isWin ? "+" : "-";
  const realizedNote = half.realized ? "" : ", still holding";
  return (
    <section className="flex flex-col gap-2 rounded-tile border border-line bg-surface p-4">
      <p className="text-sm text-text-2">{isWin ? "Best trade" : "Toughest trade"}</p>
      <TokenChip symbol={half.token.symbol} mint={half.token.mint} logoUrl={half.token.logoUrl} dead={half.dead} />
      <HeroNumber
        value={`${sign}${half.amount}`}
        a11yLabel={`${isWin ? "Profit" : "Loss"} of ${half.amount} on ${half.token.symbol}${realizedNote}`}
        tone={isWin ? "gain" : "loss"}
        signed
      />
      <p className="text-sm text-text-2">
        {half.detail}
        {realizedNote}
      </p>
    </section>
  );
}

export function TradesSlide({ view }: { readonly view: View }): React.JSX.Element {
  const d = view.data;
  return (
    <SlideFrame view={view}>
      {d ? (
        <>
          <p className="text-md">{d.hero}</p>
          {d.win ? <Half half={d.win} kind="win" /> : null}
          {d.loss ? <Half half={d.loss} kind="loss" /> : null}
        </>
      ) : null}
    </SlideFrame>
  );
}
