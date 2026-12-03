import { CoinGeckoMark } from "@/components/CoinGeckoMark";
import {
  ATTRIBUTION_LOGO_ALT,
  ATTRIBUTION_PREFIX,
  ATTRIBUTION_TEXT,
  ATTRIBUTION_URL,
} from "@/lib/content/attribution";

/**
 * The folio: "Powered by" in meta type, then the official logo, bare. CoinGeckoMark swaps the kit's light-background file
 * (paper) for its dark-background file under the `dark` scope; there is no plate behind either.
 */
export function Attribution(): React.JSX.Element {
  return (
    <a
      href={ATTRIBUTION_URL}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={ATTRIBUTION_TEXT}
      data-slot="landing-attribution"
      className="inline-flex items-center gap-3 text-meta text-ink-2 hover:underline hover:underline-offset-4"
    >
      <span aria-hidden="true">{ATTRIBUTION_PREFIX}</span>
      <CoinGeckoMark alt={ATTRIBUTION_LOGO_ALT} />
    </a>
  );
}
