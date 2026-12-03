import { ATTRIBUTION_LOGO_SRC } from "@/lib/content/attribution";

const LOGO_HEIGHT = 16;
/** viewBox 1000x182 (same as the white API lockup): width = height * ratio. */
const LOGO_RATIO = 1000 / 182;

/**
 * Official light-background file from the CoinGecko brand kit (public/brand/README.md). Its wordmark is moonnight, so it
 * reads on paper as is. Not recoloured. Lives here because lib/content/attribution.ts only names the white file.
 */
export const COINGECKO_MARK_LIGHT_SRC = "/brand/coingecko-api-lockup-light.svg";

const SIZE = {
  height: LOGO_HEIGHT,
  width: Math.round(LOGO_HEIGHT * LOGO_RATIO),
  style: { height: LOGO_HEIGHT, width: "auto" },
} as const;

/**
 * The CoinGecko lockup, bare on both grounds, never recoloured, stretched or cropped. Paper gets the kit's
 * light-background file; under the `dark` scope (a `.dark` ancestor, see the custom variant in app/globals.css) the kit's
 * own dark-background file (white wordmark, ATTRIBUTION_LOGO_SRC) takes over. Both images are in the markup and CSS picks one,
 * so server and client render the same HTML. The twin that is hidden carries an empty alt so the logo is named once.
 */
export function CoinGeckoMark({ alt }: { readonly alt: string }): React.JSX.Element {
  return (
    <span data-slot="coingecko-mark" className="inline-flex">
      {/* eslint-disable-next-line @next/next/no-img-element -- static SVG, next/image adds nothing */}
      <img src={COINGECKO_MARK_LIGHT_SRC} alt={alt} className="dark:hidden" {...SIZE} />
      {/* eslint-disable-next-line @next/next/no-img-element -- static SVG, next/image adds nothing */}
      <img src={ATTRIBUTION_LOGO_SRC} alt="" className="hidden dark:inline-block" {...SIZE} />
    </span>
  );
}
