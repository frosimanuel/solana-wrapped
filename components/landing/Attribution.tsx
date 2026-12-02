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
 * The folio: "Powered by" in meta type, then the official logo. The logo file is a white wordmark made for dark
 * backgrounds and may not be recoloured, so on paper it sits on a small ink plate (style.md, Banned).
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
      <span className="bg-ink px-3 py-2">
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
