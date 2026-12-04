import { FeesSlide } from "@/components/slides/FeesSlide";
import { PersonaSlide } from "@/components/slides/PersonaSlide";
import type { ScreenRenderers } from "@/components/slides/screen-registry";
import { SolMomentsSlide } from "@/components/slides/SolMomentsSlide";
import { SolYearSlide } from "@/components/slides/SolYearSlide";
import { TickerSlide } from "@/components/slides/TickerSlide";

/**
 * Lane N3's screen renderers (wave-c.md 4.2). Only lane N3 edits this file; the registry spreads it, so three screen lanes
 * never write the same file. Add one line per screen.
 */
export const N3_RENDERERS: ScreenRenderers = {
  persona: (view) => <PersonaSlide view={view} />,
  solyear: (view) => <SolYearSlide view={view} />,
  solmoments: (view) => <SolMomentsSlide view={view} />,
  ticker: (view) => <TickerSlide view={view} />,
  fees: (view) => <FeesSlide view={view} />,
};
