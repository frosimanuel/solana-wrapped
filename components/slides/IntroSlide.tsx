"use client";

import { useEffect, useRef } from "react";
import { useSettled } from "@/components/stage/use-settle";
import { Row, SlideFrame, Spec } from "@/components/slides/SlideFrame";
import { BEATS, SHARED, atStyle, listStyle } from "@/lib/motion";
import { INTRO_TITLE, SLIDE_COPY } from "@/lib/slides/copy";
import type { IntroSlide as View } from "@/lib/slides/view-model";

/** The dead-token clause of the teaser, the one phrase that gets the accent highlighter (docs/design/screens.md slide 1). */
const DEAD_CLAUSE = /(\d+ of (?:them|the top \d+) didn.t make it\.?|all still trading\.?)$/;

export function splitTeaser(teaser: string): { readonly lead: string; readonly clause: string } {
  const match = DEAD_CLAUSE.exec(teaser);
  if (match === null) return { lead: teaser, clause: "" };
  return { lead: teaser.slice(0, match.index), clause: match[1] ?? "" };
}

/** Past this many characters the teaser steps down one type token (headline to body) so the Intro fits 375x812 without the More cue (lane F1). */
export const TEASER_LONG_CHARS = 60;

export function teaserToken(teaser: string): "text-headline" | "text-body" {
  return teaser.length > TEASER_LONG_CHARS ? "text-body" : "text-headline";
}

/** The rim breathes (motion.md 4.2): scale 1 to 1.03 and back, 4 s, until the reader taps. Settled or reduced motion: static. */
function useRimBreath(still: boolean): React.RefObject<HTMLDivElement | null> {
  const ref = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (el === null || still || typeof el.animate !== "function") return undefined;
    const reduced = typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return undefined;
    const animation = el.animate([{ transform: "scale(1)" }, { transform: `scale(${SHARED.rimScaleTo})` }], {
      duration: SHARED.rimBreatheMs,
      iterations: Infinity,
      direction: "alternate",
      easing: "cubic-bezier(0.45, 0, 0.55, 1)",
    });
    return (): void => animation.cancel();
  }, [still]);
  return ref;
}

/** The title moment: two flat concentric frames (radius 0, rule color, 2 px) around the title. */
function RimTitle(): React.JSX.Element {
  const still = useSettled();
  const ref = useRimBreath(still);
  const b = BEATS.intro;
  return (
    <div data-m="rise" className="relative px-5 py-8" style={atStyle(b.titleStartMs)}>
      <div ref={ref} aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="absolute inset-0 border-2 border-line" />
        <div className="absolute inset-2 border-2 border-line" />
      </div>
      <p className="relative text-headline font-extrabold">{INTRO_TITLE}</p>
    </div>
  );
}

export function IntroSlide({ view }: { readonly view: View }): React.JSX.Element {
  const d = view.data;
  const teaser = d ? splitTeaser(d.teaser) : null;
  const b = BEATS.intro;
  return (
    <SlideFrame view={{ ...view, headline: SLIDE_COPY.intro.label, punchlines: [] }}>
      {d && teaser ? (
        <>
          <RimTitle />
          <Spec>
            <Row label="Period" value={d.period} stage={listStyle(b.rowsStartMs, b.rowStepMs, 0)} />
            <Row label="Wallet" value={d.shortAddress} stage={listStyle(b.rowsStartMs, b.rowStepMs, 1)} />
          </Spec>
          <p className={`${teaserToken(d.teaser)} font-extrabold`}>
            <span data-m="fade" style={atStyle(b.teaserStartMs, SHARED.riseMs)}>
              {teaser.lead}
            </span>
            {teaser.clause === "" ? null : (
              <mark data-m="fade" className="box-decoration-clone bg-accent px-0.5 text-ink" style={atStyle(b.deadClauseStartMs, b.deadAccentMs)}>
                {teaser.clause}
              </mark>
            )}
          </p>
        </>
      ) : null}
    </SlideFrame>
  );
}
