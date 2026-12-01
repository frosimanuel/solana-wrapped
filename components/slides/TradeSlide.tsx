import { HeroNumber } from "@/components/slides/HeroNumber";
import { SlideFrame, Tile } from "@/components/slides/SlideFrame";
import { TokenChip } from "@/components/slides/TokenChip";
import type { BiggestLossSlide, BiggestWinSlide } from "@/lib/slides/view-model";

/** Shared body for the biggest win and the biggest loss. */
export function TradeSlide({ view, kind }: { readonly view: BiggestWinSlide | BiggestLossSlide; readonly kind: "win" | "loss" }): React.JSX.Element {
  const d = view.data;
  const isWin = kind === "win";
  const sign = isWin ? "+" : "-";
  return (
    <SlideFrame view={view}>
      {d ? (
        <>
          <TokenChip symbol={d.token.symbol} mint={d.token.mint} logoUrl={d.token.logoUrl} />
          <HeroNumber
            value={`${sign}${d.amount}`}
            a11yLabel={`${isWin ? "Profit" : "Loss"} of ${d.amount} on ${d.token.symbol}, ${d.realized ? "realized" : "unrealized"}`}
            tone={isWin ? "gain" : "loss"}
            signed
          />
          <p className="text-sm text-text-2">{d.realized ? "Realized" : "Unrealized, still held"}</p>
          <div className="grid grid-cols-2 gap-3">
            <Tile label="Bought" value={d.bought} />
            <Tile label="Sold" value={d.sold ?? "Still holding"} />
            <Tile label="Held for" value={d.held} />
            {d.multiple ? <Tile label="Multiple" value={d.multiple} /> : null}
          </div>
        </>
      ) : null}
    </SlideFrame>
  );
}
