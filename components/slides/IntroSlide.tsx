"use client";

import { Comet } from "@/components/kit";
import { EmptyState } from "@/components/slides/states";
import { TapHint } from "@/components/slides/TapHint";
import { WrappedHero } from "@/components/slides/WrappedHero";
import { useBeat } from "@/components/stage/use-beat";
import { ArtLayer } from "@/components/art";
import { ClipBand } from "@/components/motion/ClipBand";
import { getMotionAsset } from "@/components/motion/motion-assets";
import { ART_EDGE_STYLE } from "@/components/slides/art-edge";
import { INTRO_CUT, INTRO_SHORT_WINDOW_MAX_DAYS, introShortWindowSetup } from "@/lib/slides/copy";
import type { IntroSlide as View } from "@/lib/slides/view-model";

/** The intro's generated clip (D-074, Codex frames), or null until one ships: then the comet band stays. */
const INTRO_CLIP = getMotionAsset("intro");


/** Height kept free under the last line for the absolutely placed "Tap to continue" (text-meta line plus its offset). */
export const HINT_RESERVE_CLASS = "pb-8";

type IntroData = NonNullable<View["data"]>;

/** A small deterministic number from a string, so the comet and the slab tilt are the same on every render. */
function seedOf(text: string): number {
  let sum = 7;
  for (const ch of text) sum = (sum * 31 + ch.charCodeAt(0)) % 9973;
  return sum;
}

/** Fades and rises (opacity and transform only). `shown` flips once; `delayMs` staggers inside a phase. */
function lands(shown: boolean, instant: boolean, delayMs = 0): React.CSSProperties {
  return {
    opacity: shown ? 1 : 0,
    transform: shown ? "translateY(0)" : "translateY(12px)",
    transition: instant ? "none" : `opacity 260ms ease-out ${delayMs}ms, transform 260ms ease-out ${delayMs}ms`,
  };
}

function Hook({ data, shown, instant }: { readonly data: IntroData; readonly shown: boolean; readonly instant: boolean }): React.JSX.Element {
  const { token, hook } = data;
  // The hero already names the token, so the sentence under it does not (R3-05: it said the name three times).
  if (token !== null && hook !== null) {
    return (
      <p className="type-sentence font-semibold" style={lands(shown, instant, 300)}>
        {hook.before}
        {hook.after}
      </p>
    );
  }
  return (
    <p className="type-sentence font-semibold" style={lands(shown, instant, 300)}>
      {data.teaser}
    </p>
  );
}

/**
 * The cover's display word. A cut report says "Part of your 2026"; when its window is a month or less it says how much
 * instead ("5 days of your 2026", R2-12). Any other setup is shown as the view gives it. Pure.
 */
export function introSetupText(setup: string, windowDays: number | null): string {
  const isCutSetup = setup === INTRO_CUT.setup;
  const isShortWindow = windowDays !== null && windowDays >= 1 && windowDays <= INTRO_SHORT_WINDOW_MAX_DAYS;
  if (isCutSetup && isShortWindow) return introShortWindowSetup(windowDays);
  return setup;
}

/**
 * Screen 1, "Your year", on the ultraviolet field (wrapped-direction.md section 8).
 * Setup: the tag line and the display word. Beat: the comet sweeps from lower left to top right, no data in it.
 * Reveal: the hero lands (WrappedHero), then the hook sentence with the token on an accent slab, then the call to action.
 * Everything is driven by the beat clock; the container stays transparent so the backdrop shows through.
 */
export function IntroSlide({ view, windowDays = null }: { readonly view: View; readonly windowDays?: number | null }): React.JSX.Element {
  const { phase, settled, active } = useBeat();
  const d = view.data;
  if (d === null) {
    return (
      <>
        <h2 className="sr-only">{view.label}</h2>
        <EmptyState text={view.emptyText ?? ""} />
      </>
    );
  }
  const cta = d.hook === null ? "" : d.hook.cta;
  const setupShown = settled || active;
  const beatShown = settled || phase !== "setup";
  const revealed = settled || phase === "reveal" || phase === "settled";
  const seed = seedOf(d.shortAddress);
  return (
    <div className={`relative flex min-h-full flex-1 flex-col ${cta === "" ? HINT_RESERVE_CLASS : ""}`}>
      {/* The screen's generated hero (a labeled placeholder until the art pick lands), full bleed behind the text. */}
      <div aria-hidden="true" className="pointer-events-none absolute -inset-x-6 inset-y-0 z-0 overflow-hidden" style={ART_EDGE_STYLE}>
        <ArtLayer id="intro.hero" priority />
      </div>
      <h2 className="sr-only">{view.label}</h2>
      <div className="relative z-10 flex flex-col gap-2" style={lands(setupShown, settled)}>
        <p className="type-tag">
          {/* The tag style uppercases; a base58 address is case-sensitive, so it keeps its own case. */}
          {d.period} · <span className="normal-case">{d.shortAddress}</span>
        </p>
        <p className="type-display-word">{introSetupText(view.setup, windowDays)}</p>
      </div>
      {/* The comet band: full width of the frame, so the tail bleeds off both edges, and clipped there so the scroll
          container never gets a sideways scroll. It sits between the words and the hero, so no text crosses the art. */}
      {/* With the Codex clip (D-074) the band holds the one centred object instead (motion-objects.md rule 1: headline
          above, body below). The clip is sized from the band's height (the object fills the middle ~60% of its frame, so
          it stays between the words), and a radial mask fades its near-black frame into the aura: the screen blend
          cannot reach the aura from inside the slide's stacking context, so without it a dark rectangle showed. */}
      {INTRO_CLIP !== null ? (
        <ClipBand asset={INTRO_CLIP} active={active} testId="intro-clip" className="min-h-[120px] [@media(max-height:699.98px)]:min-h-[112px]" />
      ) : (
      <div aria-hidden="true" className="pointer-events-none relative -mx-6 min-h-[176px] flex-1 [@media(max-height:699.98px)]:min-h-[72px] overflow-hidden">
        {beatShown ? (
          <div className="absolute" style={{ left: "2%", top: "50%", width: "108%", transform: "translateY(-50%) rotate(-14deg)" }}>
            <Comet width="100%" seed={seed} settled={settled} />
          </div>
        ) : null}
      </div>
      )}
      <div className="relative z-10 flex flex-col gap-6 [@media(max-height:699.98px)]:gap-3">
        {view.hero === null ? null : <WrappedHero hero={view.hero} />}
        <Hook data={d} shown={revealed} instant={settled} />
        {cta === "" ? null : (
          <p className="type-body font-extrabold" style={lands(revealed, settled, 600)}>
            {cta}
          </p>
        )}
      </div>
      {/* The missed-sale call to action already says to tap; the generic hint would sit on top of it. */}
      {cta === "" ? <TapHint /> : null}
    </div>
  );
}
