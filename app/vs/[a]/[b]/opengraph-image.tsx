import { ImageResponse } from "next/og";
import { ATTRIBUTION_TEXT } from "@/lib/content/attribution";
import { loadCardFonts, loadCardLogo } from "@/lib/card/fonts";
import { shortAddress } from "@/lib/slides/view-model";
import { compareReports, type VersusResult } from "@/lib/versus/compare";
import { loadFinishedReport } from "@/lib/versus/load";
import { VERSUS_IMAGE_HEIGHT, VERSUS_IMAGE_WIDTH, VersusTree } from "@/lib/versus/render";
import { BRAND_NAME } from "@/lib/content/brand";

export const runtime = "nodejs";
export const size = { width: VERSUS_IMAGE_WIDTH, height: VERSUS_IMAGE_HEIGHT };
export const contentType = "image/png";
export const alt = `${BRAND_NAME} head to head. ${ATTRIBUTION_TEXT}.`;

/** Always an image: a match whose reports are not finished yet draws the empty "VS" card with a short cache. */
export default async function Image({ params }: { params: Promise<{ a: string; b: string }> }): Promise<Response> {
  const { a, b } = await params;
  const [ra, rb] = await Promise.all([loadFinishedReport(decodeURIComponent(a)), loadFinishedReport(decodeURIComponent(b))]);
  let result: VersusResult | null = null;
  if (ra !== null && rb !== null) {
    try {
      result = compareReports(ra, rb);
    } catch {
      result = null;
    }
  }
  const fonts = await loadCardFonts().catch(() => []);
  const logoSrc = await loadCardLogo().catch(() => undefined);
  const cacheControl = result === null ? "public, max-age=60, s-maxage=60" : "public, max-age=3600, s-maxage=86400";
  return new ImageResponse(<VersusTree result={result} handles={[shortAddress(a), shortAddress(b)]} {...(logoSrc === undefined ? {} : { logoSrc })} />, {
    ...size,
    ...(fonts.length === 0 ? {} : { fonts: fonts.map((f) => ({ name: f.name, data: f.data, weight: f.weight, style: f.style })) }),
    headers: { "Cache-Control": cacheControl },
  });
}
