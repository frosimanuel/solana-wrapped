import { SlideFrame } from "@/components/slides/SlideFrame";
import { TokenChip } from "@/components/slides/TokenChip";
import type { CounterfactualSlide as View } from "@/lib/slides/view-model";

export function CounterfactualSlide({ view }: { readonly view: View }): React.JSX.Element {
  const d = view.data;
  return (
    <SlideFrame view={view}>
      {d ? (
        <>
          <ul className="flex flex-col gap-3">
            {d.items.map((item) => (
              <li key={`${item.token.symbol}:${item.soldOn}`} className="flex flex-col gap-1 rounded-tile border border-line bg-surface p-4">
                <TokenChip symbol={item.token.symbol} mint={item.token.mint} logoUrl={item.token.logoUrl} />
                <p className="text-sm text-text-2">Sold {item.soldOn}</p>
                {item.priced ? (
                  <p className="text-md">
                    <span className="text-loss">▼ {item.leftOnTable ?? "Left on the table"}</span>
                    {item.rise ? `, then it rose ${item.rise}` : ""}
                    {item.daysBetween ? ` within ${item.daysBetween}` : ""}
                  </p>
                ) : (
                  <p className="text-sm text-text-2">No price history for this token, so we cannot say what happened next.</p>
                )}
              </li>
            ))}
          </ul>
          {d.vsSol ? (
            <p className="text-md">
              <span className={d.vsSol.ahead ? "text-gain" : "text-loss"}>{d.vsSol.ahead ? "▲" : "▼"} {d.vsSol.label}</span> than just holding SOL
            </p>
          ) : null}
        </>
      ) : null}
    </SlideFrame>
  );
}
