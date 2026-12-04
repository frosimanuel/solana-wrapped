import { ImageResponse } from "next/og";
import type { ReactElement } from "react";
import { ATTRIBUTION_LOGO_ALT, ATTRIBUTION_PREFIX, ATTRIBUTION_TEXT } from "@/lib/content/attribution";
import { FIELDS } from "@/lib/design/fields";
import { fontFamily, fontWeights } from "@/lib/design/tokens";
import { displayFamily, loadAttributionLogo, loadCardFonts, type CardFont } from "@/lib/card/fonts";
import { cometTailPath } from "@/lib/card/comet";

/**
 * The image behind the landing's og:image and twitter:image (D-035, restyled for Wave B lane B7). The night field,
 * Anton headline, one lime comet as a flat shape, and the white CoinGecko lockup unmodified. Same loaded font faces
 * as the share card (lib/card): Anton plus Bricolage ExtraBold only. No blur, gradient, shadow or radius.
 */
export const LANDING_OG_WIDTH = 1200;
export const LANDING_OG_HEIGHT = 630;

export const LANDING_OG_HEADLINE = "Your Solana year, wrapped";
export const LANDING_OG_SUBLINE = "Paste any wallet. See the sale you made too early, the tokens that died, and what it all came to.";
export const LANDING_OG_ALT = `Solana Wrapped: ${LANDING_OG_HEADLINE}. ${ATTRIBUTION_TEXT}.`;

const NIGHT = FIELDS.night;
const LOGO_HEIGHT = 36;
const LOGO_WIDTH = Math.round((LOGO_HEIGHT * 1000) / 182);

const MARGIN_X = 64;
const MARGIN_Y = 56;

const COMET = { headX: 1000, headY: 430, tailX: 1340, tailY: -20, radius: 60, bend: 90 } as const;

export function LandingOgTree({ logoSrc }: { readonly logoSrc?: string | undefined }): ReactElement {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        position: "relative",
        width: LANDING_OG_WIDTH,
        height: LANDING_OG_HEIGHT,
        padding: `${MARGIN_Y}px ${MARGIN_X}px`,
        background: NIGHT.field,
        color: NIGHT.ink,
        fontFamily,
        fontWeight: fontWeights.extrabold,
      }}
    >
      <svg width={LANDING_OG_WIDTH} height={LANDING_OG_HEIGHT} viewBox={`0 0 ${LANDING_OG_WIDTH} ${LANDING_OG_HEIGHT}`} style={{ position: "absolute", left: 0, top: 0 }}>
        <path d={cometTailPath(COMET)} fill={NIGHT.accent2 ?? NIGHT.accent} />
        <circle cx={COMET.headX} cy={COMET.headY} r={COMET.radius} fill={NIGHT.accent2 ?? NIGHT.accent} />
      </svg>
      <div style={{ display: "flex", flexDirection: "column" }}>
        <div style={{ display: "flex", fontFamily: displayFamily, fontWeight: 400, fontSize: 112, lineHeight: 0.95, textTransform: "uppercase", maxWidth: 860 }}>
          {LANDING_OG_HEADLINE}
        </div>
        <div style={{ display: "flex", marginTop: 24, maxWidth: 760, fontSize: 28, lineHeight: 1.3 }}>{LANDING_OG_SUBLINE}</div>
      </div>
      <div style={{ display: "flex", alignItems: "center" }}>
        <div style={{ display: "flex", fontSize: 24, marginRight: 16 }}>{ATTRIBUTION_PREFIX}</div>
        {logoSrc === undefined ? (
          <div style={{ display: "flex", fontSize: 24 }}>{ATTRIBUTION_LOGO_ALT}</div>
        ) : (
          // eslint-disable-next-line @next/next/no-img-element -- Satori renders plain img elements
          <img src={logoSrc} alt={ATTRIBUTION_LOGO_ALT} width={LOGO_WIDTH} height={LOGO_HEIGHT} />
        )}
      </div>
    </div>
  );
}

/** Always an image: a missing font or logo file degrades to the default face or the text mark, never a 500. */
export async function renderLandingOg(): Promise<ImageResponse> {
  const fonts: readonly CardFont[] = await loadCardFonts().catch(() => []);
  const logoSrc = await loadAttributionLogo("white").catch(() => undefined);
  return new ImageResponse(<LandingOgTree logoSrc={logoSrc} />, {
    width: LANDING_OG_WIDTH,
    height: LANDING_OG_HEIGHT,
    ...(fonts.length === 0 ? {} : { fonts: fonts.map((f) => ({ name: f.name, data: f.data, weight: f.weight, style: f.style })) }),
    headers: { "Cache-Control": "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800" },
  });
}
