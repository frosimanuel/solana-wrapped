import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import type { ReactElement } from "react";
import { ATTRIBUTION_LOGO_ALT, ATTRIBUTION_PREFIX, ATTRIBUTION_TEXT } from "@/lib/content/attribution";
import { colors, fontFamily, fontWeights } from "@/lib/design/tokens";
import { loadCardFonts, type CardFont } from "@/lib/card/fonts";

/**
 * The image behind the landing's og:image and twitter:image (D-035). Paper ground, ink type, one accent block, the
 * CoinGecko lockup unmodified in its light-background file on paper, plus the "Powered by" line. Same tokens and the
 * same loaded font faces as the share card (lib/card). No radius, no shadow, no gradient, one family.
 */
export const LANDING_OG_WIDTH = 1200;
export const LANDING_OG_HEIGHT = 630;

export const LANDING_OG_HEADLINE = "Your Solana year, wrapped";
export const LANDING_OG_SUBLINE = "Paste any wallet. See the sale you made too early, the tokens that died, and what it all came to.";
export const LANDING_OG_ALT = `Solana Wrapped: ${LANDING_OG_HEADLINE}. ${ATTRIBUTION_TEXT}.`;

/** Official light-background lockup from the brand kit (public/brand/README.md), viewBox 1000x182. */
const LIGHT_LOGO_FILE = "coingecko-api-lockup-light.svg";
const LOGO_HEIGHT = 36;
const LOGO_WIDTH = Math.round((LOGO_HEIGHT * 1000) / 182);

const MARGIN_X = 64;
const MARGIN_Y = 56;

export async function loadLightLogo(): Promise<string> {
  const buf = await readFile(join(process.cwd(), "public", "brand", LIGHT_LOGO_FILE));
  return `data:image/svg+xml;base64,${buf.toString("base64")}`;
}

export function LandingOgTree({ logoSrc }: { readonly logoSrc?: string | undefined }): ReactElement {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        width: LANDING_OG_WIDTH,
        height: LANDING_OG_HEIGHT,
        padding: `${MARGIN_Y}px ${MARGIN_X}px`,
        background: colors.paper,
        color: colors.ink,
        fontFamily,
        fontWeight: fontWeights.semibold,
      }}
    >
      <div style={{ display: "flex", flexDirection: "column" }}>
        <div style={{ display: "flex", width: 96, height: 16, background: colors.accent, marginBottom: 32 }} />
        <div
          style={{
            display: "flex",
            fontWeight: fontWeights.extrabold,
            fontSize: 124,
            lineHeight: 0.9,
            letterSpacing: "-0.03em",
            maxWidth: 1000,
          }}
        >
          {LANDING_OG_HEADLINE}
        </div>
        <div style={{ display: "flex", marginTop: 32, maxWidth: 900, fontSize: 32, lineHeight: 1.3, color: colors.ink2 }}>
          {LANDING_OG_SUBLINE}
        </div>
      </div>
      <div style={{ display: "flex", flexDirection: "column" }}>
        <div style={{ display: "flex", height: 1, background: colors.rule, marginBottom: 24 }} />
        <div style={{ display: "flex", alignItems: "center" }}>
          <div style={{ display: "flex", fontSize: 24, color: colors.ink2, marginRight: 16 }}>{ATTRIBUTION_PREFIX}</div>
          {logoSrc === undefined ? (
            <div style={{ display: "flex", fontSize: 24, fontWeight: fontWeights.extrabold }}>{ATTRIBUTION_LOGO_ALT}</div>
          ) : (
            // eslint-disable-next-line @next/next/no-img-element -- Satori renders plain img elements
            <img src={logoSrc} alt={ATTRIBUTION_LOGO_ALT} width={LOGO_WIDTH} height={LOGO_HEIGHT} />
          )}
        </div>
      </div>
    </div>
  );
}

/** Always an image: a missing font or logo file degrades to the default face or the text mark, never a 500. */
export async function renderLandingOg(): Promise<ImageResponse> {
  const fonts: readonly CardFont[] = await loadCardFonts().catch(() => []);
  const logoSrc = await loadLightLogo().catch(() => undefined);
  return new ImageResponse(<LandingOgTree logoSrc={logoSrc} />, {
    width: LANDING_OG_WIDTH,
    height: LANDING_OG_HEIGHT,
    ...(fonts.length === 0 ? {} : { fonts: fonts.map((f) => ({ name: f.name, data: f.data, weight: f.weight, style: f.style })) }),
    headers: { "Cache-Control": "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800" },
  });
}
