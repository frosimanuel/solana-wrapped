"use client";

import { HeroNumber } from "@/components/slides/HeroNumber";
import { SlideFrame } from "@/components/slides/SlideFrame";
import { TokenChip } from "@/components/slides/TokenChip";
import { BEATS, SHARED } from "@/lib/motion/beats";
import { atStyle, listStyle } from "@/lib/motion/delays";
import { FOCUS_EASE, useFocusCycle } from "@/lib/motion/use-focus-cycle";
import type { GraveyardSlide as View } from "@/lib/slides/view-model";

/** Row `i` of `rowCount` stays at full opacity on its own or while it holds focus; the others rest at 0.7 (motion.md 4.8). */
function rowOpacity(focused: number | null, i: number): number {
  if (focused === null || focused === i) return 1;
  return SHARED.focusRestOpacity;
}

export function GraveyardSlide({ view }: { readonly view: View }): React.JSX.Element {
  const d = view.data;
  const beats = BEATS.graveyard;
  const rowCount = d?.tombstones.length ?? 0;
  const lastRowStartMs = beats.rowsStartMs + beats.rowStepMs * (Math.min(rowCount, beats.maxRows) - 1);
  const focused = useFocusCycle({ count: rowCount, startMs: lastRowStartMs + beats.focusAfterLastMs });
  return (
    <SlideFrame view={view}>
      {d ? (
        <>
          {/* HeroNumber counts the first number of its string only ("3 of 6" moves 3), and a sentence ("All 12 still trading") never counts. */}
          <HeroNumber value={d.hero} a11yLabel={`${d.hero} ${d.heroNote}`} tone={d.allAlive ? "neutral" : "grave"} accent />
          {d.heroNote === "" ? null : (
            <p data-m="fade" data-sentence="" className="text-body" style={atStyle(beats.sentenceStartMs, beats.sentenceFadeMs)}>
              {d.heroNote}
            </p>
          )}
          <ul className="flex flex-col border-b border-line">
            {d.tombstones.map((t, i) => (
              <li
                key={t.token.mint ?? t.token.symbol}
                data-m="rise"
                data-row={i}
                className="border-t border-line"
                style={listStyle(beats.rowsStartMs, beats.rowStepMs, Math.min(i, beats.maxRows - 1))}
              >
                <div
                  className="flex flex-col gap-1 py-3"
                  style={{ opacity: rowOpacity(focused, i), transition: `opacity ${SHARED.focusFadeMs}ms ${FOCUS_EASE}` }}
                >
                  <TokenChip symbol={t.token.symbol} mint={t.token.mint} logoUrl={t.token.logoUrl} />
                  <p className="text-meta text-text-2">
                    {t.firstTraded ? `First traded ${t.firstTraded}, ` : ""}last active {t.lastActive}
                    {t.lived ? `, ${t.lived}` : ""}
                  </p>
                </div>
              </li>
            ))}
          </ul>
          {d.moreCount > 0 ? (
            <p data-m="rise" className="text-meta text-text-2" style={listStyle(beats.rowsStartMs, beats.rowStepMs, beats.maxRows)}>
              and {d.moreCount} more
            </p>
          ) : null}
        </>
      ) : null}
    </SlideFrame>
  );
}
