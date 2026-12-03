import { CoinGeckoMark } from "@/components/CoinGeckoMark";
import {
  ATTRIBUTION_LOGO_ALT,
  ATTRIBUTION_PREFIX,
  ATTRIBUTION_TEXT,
  ATTRIBUTION_URL,
} from "@/lib/content/attribution";

/**
 * The CoinGecko attribution: prefix plus the official logo, linked. Built only from the shared constants.
 * The logo is the brand kit's own file for each ground, bare, no plate: the light-background file on paper and the
 * dark-background file under the `dark` scope, swapped by CSS in CoinGeckoMark.
 */
export function AttributionLink(): React.JSX.Element {
  return (
    <a
      href={ATTRIBUTION_URL}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={ATTRIBUTION_TEXT}
      className="inline-flex items-center gap-3 text-meta text-text-2 hover:underline hover:underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
    >
      <span aria-hidden="true">{ATTRIBUTION_PREFIX}</span>
      <CoinGeckoMark alt={ATTRIBUTION_LOGO_ALT} />
    </a>
  );
}
