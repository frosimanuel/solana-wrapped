"use client";

import Link from "next/link";
import { useEndHandoff, useHostEndRow } from "@/components/slides/EndRow";
import { Rise } from "@/components/slides/n3-rise";
import { useBeat } from "@/components/stage/use-beat";
import type { UtilitySlide as View } from "@/lib/slides/view-model";

const ROW_DELAY_MS = 60;
const FOCUS_RING = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--ink)]";
const ROW_LINK_CLASS = `type-row flex min-h-16 w-full items-center justify-between gap-4 py-3 text-left text-[color:var(--ink)] hover:opacity-80 ${FOCUS_RING}`;
const END_ITEM_CLASS = `type-tag inline-flex h-11 items-center underline underline-offset-4 hover:no-underline ${FOCUS_RING}`;

/**
 * Wave 3 (deck-utility): the last screen, after the card. Five large rows (export first, wave 4), each a door to something you can do with your
 * year, with one line from this report under it (built in lib/slides/beats/utility.ts, never computed here). It hosts the
 * end row (Replay, Try another wallet) the way the card's More panel does, so the shell's footer row, whose third link is
 * "Challenge a friend", does not repeat a row of this screen. Under reduced motion the screen arrives settled, so the
 * rows show at once (Rise draws no transition).
 */
export function UtilitySlide({ view }: { readonly view: View }): React.JSX.Element {
  const { settled, active } = useBeat();
  const end = useEndHandoff();
  useHostEndRow();
  const shown = active || settled;
  return (
    <div data-testid="utility" className="flex flex-col gap-4">
      <Rise shown={shown} settled={settled} className="type-sentence">
        {view.setup}
      </Rise>
      <h2 className="type-headline">{view.headline}</h2>
      <ul className="flex flex-col" aria-label="What you can do with your report">
        {view.data.rows.map((row, i) => (
          <li key={row.key} data-slot={`utility-${row.key}`}>
            <Rise as="div" shown={shown} settled={settled} delayMs={i * ROW_DELAY_MS}>
              <Link href={row.href} prefetch={false} className={ROW_LINK_CLASS}>
                <span className="flex min-w-0 flex-col gap-1">
                  <span>{row.title}</span>
                  {row.example === null ? null : (
                    <span data-slot="utility-example" className="type-footer break-words normal-case opacity-80">
                      {row.example}
                    </span>
                  )}
                </span>
                <span aria-hidden="true" className="flex-none text-2xl leading-none">
                  {"→"}
                </span>
              </Link>
            </Rise>
          </li>
        ))}
      </ul>
      <div data-testid="end-actions-utility" className="flex flex-wrap items-center gap-x-6">
        {/* Always mounted, as the card's More toggle is (ShareActions): the ref is handed over, never read here. */}
        <button ref={end?.watchAgainRef} type="button" hidden={end === null} onClick={() => end?.onWatchAgain()} className={end === null ? "hidden" : END_ITEM_CLASS}>
          Replay
        </button>
        <Link href="/?focus=address" className={END_ITEM_CLASS}>
          Try another wallet
        </Link>
      </div>
    </div>
  );
}
