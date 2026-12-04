"use client";

import { Comet, TiltSlab } from "@/components/kit";
import { EmptyState } from "@/components/slides/states";
import { TapHint } from "@/components/slides/TapHint";
import { WrappedHero } from "@/components/slides/WrappedHero";
import { useBeat } from "@/components/stage/use-beat";
import { INTRO_CTA } from "@/lib/slides/copy";
import type { IntroSlide as View } from "@/lib/slides/view-model";

/** The dead-token clause of the teaser, the one phrase that gets the accent highlighter (docs/design/screens.md slide 1). */
const DEAD_CLAUSE = /(\d+ of (?:them|the top \d+) didn.t make it\.?|all still trading\.?)$/;

export function splitTeaser(teaser: string): { readonly lead: string; readonly clause: string } {
  const match = DEAD_CLAUSE.exec(teaser);
  if (match === null) return { lead: teaser, clause: "" };
  return { lead: teaser.slice(0, match.index), clause: match[1] ?? "" };
}

/** The missed-sale teaser ends with the CTA. It moves to its own line so the hook keeps the sentence size (lane F1). */
export function splitCta(teaser: string): { readonly hook: string; readonly cta: string } {
  const suffix = ` ${INTRO_CTA}`;
  if (!teaser.endsWith(suffix)) return { hook: teaser, cta: "" };
  return { hook: teaser.slice(0, teaser.length - suffix.length), cta: INTRO_CTA };
}

/**
 * The missed-sale hook names its token right after "You sold " or "The part of " (lib/slides/view-model.ts
 * `missedSentence`). The view model has no structured token field, so the slab is found from that fixed shape.
 * No match (a count teaser, or a future wording): no slab, the sentence reads whole.
 */
const HOOK_TOKEN = /^(You sold |The part of )(\S+)( .*)$/;

export function splitHookToken(hook: string): { readonly before: string; readonly token: string; readonly after: string } | null {
  const match = HOOK_TOKEN.exec(hook);
  if (match === null) return null;
  return { before: match[1] ?? "", token: match[2] ?? "", after: match[3] ?? "" };
}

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

function Hook({ hook, shown, instant }: { readonly hook: string; readonly shown: boolean; readonly instant: boolean }): React.JSX.Element {
  const token = splitHookToken(hook);
  if (token !== null) {
    return (
      <p className="type-sentence font-semibold" style={lands(shown, instant, 300)}>
        {token.before}
        <TiltSlab seed={seedOf(token.token)}>{token.token}</TiltSlab>
        {token.after}
      </p>
    );
  }
  const { lead, clause } = splitTeaser(hook);
  return (
    <p className="type-sentence font-semibold" style={lands(shown, instant, 300)}>
      {lead}
      {clause === "" ? null : (
        <mark className="box-decoration-clone px-1" style={{ background: "var(--accent)", color: "var(--on-accent)" }}>
          {clause}
        </mark>
      )}
    </p>
  );
}

/**
 * Screen 1, "Your year", on the ultraviolet field (wrapped-direction.md section 8).
 * Setup: the tag line and the display word. Beat: the comet sweeps from lower left to top right, no data in it.
 * Reveal: the hero lands (WrappedHero), then the hook sentence with the token on a lime slab, then the call to action.
 * Everything is driven by the beat clock; the container stays transparent so the backdrop shows through.
 */
export function IntroSlide({ view }: { readonly view: View }): React.JSX.Element {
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
  const parts = splitCta(d.teaser);
  const setupShown = settled || active;
  const beatShown = settled || phase !== "setup";
  const revealed = settled || phase === "reveal" || phase === "settled";
  const seed = seedOf(d.shortAddress);
  return (
    <div className="relative flex min-h-full flex-1 flex-col">
      <h2 className="sr-only">{view.label}</h2>
      <div className="relative z-10 flex flex-col gap-2" style={lands(setupShown, settled)}>
        <p className="type-tag">
          {d.period} · {d.shortAddress}
        </p>
        <p className="type-display-word">{view.setup}</p>
      </div>
      {/* The comet band: full width of the frame, so the tail bleeds off both edges, and clipped there so the scroll
          container never gets a sideways scroll. It sits between the words and the hero, so no text crosses lime. */}
      <div aria-hidden="true" className="pointer-events-none relative -mx-6 min-h-[176px] flex-1 overflow-hidden">
        {beatShown ? (
          <div className="absolute" style={{ left: "-8%", top: "50%", width: "116%", transform: "translateY(-50%) rotate(-14deg)" }}>
            <Comet width="100%" seed={seed} settled={settled} />
          </div>
        ) : null}
      </div>
      <div className="relative z-10 flex flex-col gap-6">
        {view.hero === null ? null : <WrappedHero hero={view.hero} />}
        <Hook hook={parts.hook} shown={revealed} instant={settled} />
        {parts.cta === "" ? null : (
          <p className="type-body font-extrabold" style={lands(revealed, settled, 600)}>
            {parts.cta}
          </p>
        )}
      </div>
      {/* The missed-sale call to action already says to tap; the generic hint would sit on top of it. */}
      {parts.cta === "" ? <TapHint /> : null}
    </div>
  );
}
