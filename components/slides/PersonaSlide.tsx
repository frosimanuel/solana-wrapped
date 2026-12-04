"use client";

import { Burst } from "@/components/kit";
import { Rise } from "@/components/slides/n3-rise";
import { useBeat } from "@/components/stage/use-beat";
import type { PersonaSlide as View } from "@/lib/slides/view-model";

const BURST_SIZE = 220;
const WHY_DELAY_MS = 250;

/** A small seeded number from the title, so each archetype keeps its own burst, the same way the card does. */
function seedOf(text: string): number {
  let h = 7;
  for (let i = 0; i < text.length; i += 1) h = (h * 31 + text.charCodeAt(i)) % 9973;
  return h + 1;
}

/**
 * The persona screen: a setup line, then the archetype title in the display face (the string the card shows, D-058:
 * one owner per fact) at the reveal, then the rule that matched in plain words. Title and why come from the view
 * untouched. Background, chrome and the CoinGecko attribution belong to the shell.
 */
export function PersonaSlide({ view }: { readonly view: View }): React.JSX.Element | null {
  const { phase, settled, active } = useBeat();
  const d = view.data;
  if (d === null) return null;
  const revealed = phase === "reveal" || phase === "settled" || settled;
  const beatOn = phase === "beat" || revealed;
  const title = d.archetype.title;
  return (
    <div data-testid="persona" className="relative -mx-6 flex flex-col gap-6 overflow-x-clip px-6">
      <Rise shown={active || settled} settled={settled} className="type-sentence relative">
        {view.setup}
      </Rise>
      <Rise as="h2" shown={revealed} settled={settled} className="type-display-word relative break-words">
        {title}
      </Rise>
      <Rise shown={revealed} settled={settled} delayMs={WHY_DELAY_MS} className="type-sentence relative font-semibold">
        {d.why}
      </Rise>
      <div
        aria-hidden="true"
        className="pointer-events-none relative z-0 -mb-8 flex justify-end self-stretch pt-6 pr-2"
        style={{
          opacity: beatOn ? 1 : 0,
          transform: beatOn ? "scale(1)" : "scale(0.85)",
          transition: settled ? "none" : "opacity 400ms ease-out, transform 400ms ease-out",
        }}
      >
        <Burst size={BURST_SIZE} seed={seedOf(title)} points={14} settled={!revealed || settled} />
      </div>
    </div>
  );
}
