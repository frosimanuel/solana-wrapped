import { PersonaSlide } from "@/components/slides/PersonaSlide";
import type { ScreenRenderers } from "@/components/slides/screen-registry";

/**
 * Lane N3's screen renderers (wave-c.md 4.2). Only lane N3 edits this file; the registry spreads it, so three screen lanes
 * never write the same file. Add one line per screen.
 */
export const N3_RENDERERS: ScreenRenderers = {
  persona: (view) => <PersonaSlide view={view} />,
};
