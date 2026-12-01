import { SlideFrame } from "@/components/slides/SlideFrame";
import { TokenChip } from "@/components/slides/TokenChip";
import type { GraveyardSlide as View } from "@/lib/slides/view-model";

export function GraveyardSlide({ view }: { readonly view: View }): React.JSX.Element {
  const d = view.data;
  return (
    <SlideFrame view={view}>
      {d ? (
        <>
          <p className="font-display text-xl text-grave">{d.count}</p>
          <ul className="flex flex-col gap-3">
            {d.tombstones.map((t) => (
              <li key={t.token.mint ?? t.token.symbol} className="flex flex-col gap-1 rounded-tile border border-line bg-surface p-4">
                <TokenChip symbol={t.token.symbol} mint={t.token.mint} logoUrl={t.token.logoUrl} dead />
                <p className="text-sm text-text-2">
                  {t.firstTraded ? `First traded ${t.firstTraded}, ` : ""}last active {t.lastActive}
                  {t.lived ? `, lived ${t.lived}` : ""}
                </p>
              </li>
            ))}
          </ul>
          {d.moreCount > 0 ? <p className="text-sm text-text-2">and {d.moreCount} more</p> : null}
        </>
      ) : null}
    </SlideFrame>
  );
}
