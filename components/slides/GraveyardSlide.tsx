import { HeroNumber } from "@/components/slides/HeroNumber";
import { SlideFrame } from "@/components/slides/SlideFrame";
import { TokenChip } from "@/components/slides/TokenChip";
import type { GraveyardSlide as View } from "@/lib/slides/view-model";

export function GraveyardSlide({ view }: { readonly view: View }): React.JSX.Element {
  const d = view.data;
  return (
    <SlideFrame view={view}>
      {d ? (
        <>
          <HeroNumber value={d.hero} a11yLabel={`${d.hero} ${d.heroNote}`} tone={d.allAlive ? "neutral" : "grave"} />
          <p className="text-md">{d.heroNote}</p>
          {d.sameDayLine ? <p className="text-md font-semibold">{d.sameDayLine}</p> : null}
          {d.crossRefs.map((line) => (
            <p key={line} className="text-md font-semibold">
              {line}
            </p>
          ))}
          <ul className="flex flex-col gap-3">
            {d.tombstones.map((t) => (
              <li key={t.token.mint ?? t.token.symbol} className="flex flex-col gap-1 rounded-tile border border-line bg-surface p-4">
                <TokenChip symbol={t.token.symbol} mint={t.token.mint} logoUrl={t.token.logoUrl} dead />
                <p className="text-sm text-text-2">
                  {t.firstTraded ? `First traded ${t.firstTraded}, ` : ""}last active {t.lastActive}
                  {t.lived ? `, ${t.lived}` : ""}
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
