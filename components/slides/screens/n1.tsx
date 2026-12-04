import type { ScreenRenderers } from "@/components/slides/screen-registry";

/**
 * Lane N1's screen renderers (wave-c.md 4.2). Only lane N1 edits this file; the registry spreads it, so three screen lanes
 * never write the same file. Add one line per screen:
 *
 *   day1: (view) => <Day1Slide view={view} />,
 */
export const N1_RENDERERS: ScreenRenderers = {};
