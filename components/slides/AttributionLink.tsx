import {
  ATTRIBUTION_LOGO_ALT,
  ATTRIBUTION_LOGO_RATIO,
  ATTRIBUTION_LOGO_SRC,
  ATTRIBUTION_PREFIX,
  ATTRIBUTION_TEXT,
  ATTRIBUTION_URL,
} from "@/lib/content/attribution";

const LOGO_HEIGHT = 16;

/**
 * The CoinGecko attribution: prefix plus the official logo, linked. Built only from the shared constants.
 * The logo file is a white wordmark made for dark backgrounds and may not be recoloured, so it always sits on a
 * small ink plate (style.md, Banned); on an ink slide the plate is simply invisible.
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
      <span className="bg-ink px-2 py-1">
        {/* eslint-disable-next-line @next/next/no-img-element -- static SVG, next/image adds nothing */}
        <img
          src={ATTRIBUTION_LOGO_SRC}
          alt={ATTRIBUTION_LOGO_ALT}
          height={LOGO_HEIGHT}
          width={Math.round(LOGO_HEIGHT * ATTRIBUTION_LOGO_RATIO)}
          style={{ height: LOGO_HEIGHT, width: "auto" }}
        />
      </span>
    </a>
  );
}
