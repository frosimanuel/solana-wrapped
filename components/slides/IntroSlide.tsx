"use client";

import { useEffect, useRef } from "react";
import { useSettled } from "@/components/stage/use-settle";
import { Row, SlideFrame, Spec } from "@/components/slides/SlideFrame";
import { TapHint } from "@/components/slides/TapHint";
import { BEATS, SHARED, atStyle, listStyle } from "@/lib/motion";
import { INTRO_CTA, INTRO_TITLE, SLIDE_COPY } from "@/lib/slides/copy";
import type { IntroSlide as View } from "@/lib/slides/view-model";

/** The dead-token clause of the teaser, the one phrase that gets the accent highlighter (docs/design/screens.md slide 1). */
const DEAD_CLAUSE = /(\d+ of (?:them|the top \d+) didn.t make it\.?|all still trading\.?)$/;

export function splitTeaser(teaser: string): { readonly lead: string; readonly clause: string } {
  const match = DEAD_CLAUSE.exec(teaser);
  if (match === null) return { lead: teaser, clause: "" };
  return { lead: teaser.slice(0, match.index), clause: match[1] ?? "" };
}

/** The missed-sale teaser ends with the CTA. It moves to its own body-size line so the hook keeps the headline size (lane F1). */
export function splitCta(teaser: string): { readonly hook: string; readonly cta: string } {
  const suffix = ` ${INTRO_CTA}`;
  if (!teaser.endsWith(suffix)) return { hook: teaser, cta: "" };
  return { hook: teaser.slice(0, teaser.length - suffix.length), cta: INTRO_CTA };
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
    <div data-m="rise" className="relative px-5 py-5" style={atStyle(b.titleStartMs)}>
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
  const parts = d ? splitCta(d.teaser) : null;
  const teaser = d && parts ? splitTeaser(parts.hook) : null;
  const b = BEATS.intro;
  return (
    <SlideFrame view={{ ...view, headline: SLIDE_COPY.intro.label, punchlines: [] }}>
      {d && teaser ? (
        <div className="flex flex-col gap-3">
          <RimTitle />
          <Spec>
            <Row label="Period" value={d.period} stage={listStyle(b.rowsStartMs, b.rowStepMs, 0)} />
            <Row label="Wallet" value={d.shortAddress} stage={listStyle(b.rowsStartMs, b.rowStepMs, 1)} />
          </Spec>
          <p className="text-headline font-extrabold [@media(max-height:720px)]:text-body [@media(max-height:720px)]:tracking-[-0.02em]">
            <span data-m="fade" style={atStyle(b.teaserStartMs, SHARED.riseMs)}>
              {teaser.lead}
            </span>
            {teaser.clause === "" ? null : (
              <mark data-m="fade" className="box-decoration-clone bg-accent px-0.5 text-ink" style={atStyle(b.deadClauseStartMs, b.deadAccentMs)}>
                {teaser.clause}
              </mark>
            )}
          </p>
          {parts?.cta === "" || parts === null ? null : (
            <p data-m="fade" className="text-body font-extrabold tracking-[-0.02em]" style={atStyle(b.teaserStartMs, SHARED.riseMs)}>
              {parts.cta}
            </p>
          )}
          <TapHint />
        </div>
      ) : null}
    </SlideFrame>
  );
}
