"use client";

import { ClipBand, clipFor } from "@/components/motion/ClipBand";
import { Rise } from "@/components/slides/n3-rise";
import { useBeat } from "@/components/stage/use-beat";
import type { PersonaSlide as View } from "@/lib/slides/view-model";

const WHY_DELAY_MS = 250;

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
  const title = d.archetype.title;
  const clip = clipFor(`persona-${d.archetype.id}`);
  return (
    <div data-testid="persona" className={`relative -mx-6 flex flex-col gap-6 overflow-x-clip px-6 ${clip === null ? "" : "min-h-full flex-1"}`}>
      <Rise shown={active || settled} settled={settled} className="type-sentence relative">
        {view.setup}
      </Rise>
      <Rise as="h2" shown={revealed} settled={settled} className="type-display-word relative break-words">
        {title}
      </Rise>
      {/* The persona's object (motion-objects.md, P1): between the title and the rule that matched. */}
      <ClipBand asset={clip} active={active} testId="persona-clip" className="min-h-0 -mt-6" />
      <Rise shown={revealed} settled={settled} delayMs={WHY_DELAY_MS} className="type-sentence relative font-semibold">
        {d.why}
      </Rise>
    </div>
  );
}
