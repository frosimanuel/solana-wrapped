import { HeroNumber } from "@/components/slides/HeroNumber";
import { SlideFrame } from "@/components/slides/SlideFrame";
import { TokenChip } from "@/components/slides/TokenChip";
import type { GraveyardSlide as View } from "@/lib/slides/view-model";

/** Rows arrive like names read aloud: 90 ms apart, starting after the hero (motion.md 4.4 slide 7). */
const ROW_START_MS = 360;
const ROW_STEP_MS = 90;
const ROW_MAX_STEPS = 4;

export function GraveyardSlide({ view }: { readonly view: View }): React.JSX.Element {
  const d = view.data;
  return (
    <SlideFrame view={view}>
      {d ? (
        <>
          <div className="flex flex-col gap-3">
            <HeroNumber value={d.hero} a11yLabel={`${d.hero} ${d.heroNote}`} tone={d.allAlive ? "neutral" : "grave"} accent />
            <p className="text-body">{d.heroNote}</p>
          </div>
          {d.sameDayLine ? <p className="text-body font-semibold">{d.sameDayLine}</p> : null}
          {d.crossRefs.map((line) => (
            <p key={line} className="text-body font-semibold">
              {line}
            </p>
          ))}
          <ul className="flex flex-col border-b border-line">
            {d.tombstones.map((t, i) => (
              <li
                key={t.token.mint ?? t.token.symbol}
                className="m-settle flex flex-col gap-1 border-t border-line py-3"
                style={{ "--d": ROW_START_MS + Math.min(i, ROW_MAX_STEPS) * ROW_STEP_MS } as React.CSSProperties}
              >
                <TokenChip symbol={t.token.symbol} mint={t.token.mint} logoUrl={t.token.logoUrl} />
                <p className="text-meta text-text-2">
                  {t.firstTraded ? `First traded ${t.firstTraded}, ` : ""}last active {t.lastActive}
                  {t.lived ? `, ${t.lived}` : ""}
                </p>
              </li>
            ))}
          </ul>
          {d.moreCount > 0 ? <p className="text-meta text-text-2">and {d.moreCount} more</p> : null}
        </>
      ) : null}
    </SlideFrame>
  );
}
