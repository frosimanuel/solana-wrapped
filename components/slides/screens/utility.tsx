import type { ScreenRenderers } from "@/components/slides/screen-registry";
import { UtilitySlide } from "@/components/slides/UtilitySlide";

/** Wave 3 lane deck-utility's screen renderer. Only that lane edits this file; the registry spreads it. */
export const UTILITY_RENDERERS: ScreenRenderers = {
  utility: (view) => <UtilitySlide view={view} />,
};
