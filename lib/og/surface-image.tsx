import { ImageResponse } from "next/og";
import { loadCardFonts, loadCardLogo } from "@/lib/card/fonts";
import { SURFACE_IMAGE_HEIGHT, SURFACE_IMAGE_WIDTH, SurfaceCardTree, type SurfaceCardProps } from "./surface-card";

export const SURFACE_IMAGE_SIZE = { width: SURFACE_IMAGE_WIDTH, height: SURFACE_IMAGE_HEIGHT } as const;

/** Never throws on fonts or logo: falls back to the system font and the text attribution. */
export async function renderSurfaceImage(props: Omit<SurfaceCardProps, "logoSrc">): Promise<Response> {
  const fonts = await loadCardFonts().catch(() => []);
  const logoSrc = await loadCardLogo().catch(() => undefined);
  return new ImageResponse(<SurfaceCardTree {...props} {...(logoSrc === undefined ? {} : { logoSrc })} />, {
    ...SURFACE_IMAGE_SIZE,
    ...(fonts.length === 0 ? {} : { fonts: fonts.map((f) => ({ name: f.name, data: f.data, weight: f.weight, style: f.style })) }),
    headers: { "Cache-Control": "public, max-age=3600, s-maxage=86400" },
  });
}
