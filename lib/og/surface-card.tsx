import type { ReactElement } from "react";
import { ATTRIBUTION_LOGO_RATIO, ATTRIBUTION_PREFIX, ATTRIBUTION_TEXT } from "@/lib/content/attribution";
import { FIELDS } from "@/lib/design/fields";
import { fontFamily, fontWeights } from "@/lib/design/tokens";
import { displayFamily } from "@/lib/card/fonts";
import { BRAND_NAME } from "@/lib/content/brand";

export const SURFACE_IMAGE_WIDTH = 1200;
export const SURFACE_IMAGE_HEIGHT = 630;

const BASE = FIELDS.night.field;
const INK = FIELDS.night.ink;
const ACCENT = FIELDS.night.accent;
const ACCENT_2 = FIELDS.night.accent2 ?? ACCENT;
const INK_SOFT = "rgba(243, 234, 215, 0.78)";
const PAD = 56;

export interface SurfaceCardProps {
  readonly title: string;
  readonly subtitle: string;
  readonly lines?: readonly string[];
  readonly logoSrc?: string;
}

/** The share image tree for a plain surface (receipt, books, autopsy). Flexbox and inline styles only; shows no figure the page does not. */
export function SurfaceCardTree({ title, subtitle, lines = [], logoSrc }: SurfaceCardProps): ReactElement {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        width: SURFACE_IMAGE_WIDTH,
        height: SURFACE_IMAGE_HEIGHT,
        padding: PAD,
        backgroundColor: BASE,
        color: INK,
        fontFamily,
        fontWeight: fontWeights.extrabold,
      }}
    >
      <div style={{ display: "flex", fontSize: 22, letterSpacing: 3, textTransform: "uppercase", color: INK_SOFT }}>{BRAND_NAME}</div>

      <div style={{ display: "flex", flexDirection: "column", flexGrow: 1, justifyContent: "center" }}>
        <div style={{ display: "flex", fontFamily: displayFamily, fontWeight: 400, fontSize: 168, lineHeight: 1, textTransform: "uppercase", color: INK }}>{title}</div>
        <div style={{ display: "flex", width: 120, height: 8, backgroundColor: ACCENT_2, marginTop: 24 }} />
        <div style={{ display: "flex", fontSize: 44, marginTop: 24, color: ACCENT }}>{subtitle}</div>
        {lines.map((line) => (
          <div key={line} style={{ display: "flex", fontSize: 30, marginTop: 14, color: INK_SOFT }}>
            {line}
          </div>
        ))}
      </div>

      <div style={{ display: "flex", alignItems: "center", fontSize: 20, color: INK_SOFT }}>
        {logoSrc === undefined ? (
          <div style={{ display: "flex" }}>{ATTRIBUTION_TEXT}</div>
        ) : (
          <div style={{ display: "flex", alignItems: "center" }}>
            <div style={{ display: "flex", marginRight: 12 }}>{ATTRIBUTION_PREFIX}</div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={logoSrc} height={28} width={Math.round(28 * ATTRIBUTION_LOGO_RATIO)} alt="CoinGecko API" />
          </div>
        )}
      </div>
    </div>
  );
}
