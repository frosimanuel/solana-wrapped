const LOGO_HEIGHT = 16;
/** viewBox 1000x182 (same as the white API lockup): width = height * ratio. */
const LOGO_RATIO = 1000 / 182;

/**
 * Official light-background file from the CoinGecko brand kit (public/brand/README.md). Its wordmark is moonnight, so it
 * reads on paper as is. Not recoloured. Lives here because lib/content/attribution.ts only names the white file.
 */
export const COINGECKO_MARK_LIGHT_SRC = "/brand/coingecko-api-lockup-light.svg";

/**
 * The CoinGecko lockup for a paper or ink surface (style.md, Banned: on an inverted slide the lockup sits on a small
 * paper plate). Bare on paper; under the `dark` scope the wrapper turns into a paper plate. The file never changes.
 */
export function CoinGeckoMark({ alt }: { readonly alt: string }): React.JSX.Element {
  return (
    <span data-slot="coingecko-mark" className="inline-flex px-2 py-1 dark:bg-paper">
      {/* eslint-disable-next-line @next/next/no-img-element -- static SVG, next/image adds nothing */}
      <img
        src={COINGECKO_MARK_LIGHT_SRC}
        alt={alt}
        height={LOGO_HEIGHT}
        width={Math.round(LOGO_HEIGHT * LOGO_RATIO)}
        style={{ height: LOGO_HEIGHT, width: "auto" }}
      />
    </span>
  );
}
