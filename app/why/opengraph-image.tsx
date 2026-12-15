import { ATTRIBUTION_TEXT } from "@/lib/content/attribution";
import { renderSurfaceImage, SURFACE_IMAGE_SIZE } from "@/lib/og/surface-image";
import { WHY_DESCRIPTION, WHY_HEADLINE, WHY_KICKER, WHY_TITLE } from "@/lib/why/content";

export const runtime = "nodejs";
export const size = SURFACE_IMAGE_SIZE;
export const contentType = "image/png";
export const alt = `${WHY_TITLE}. ${WHY_DESCRIPTION} ${ATTRIBUTION_TEXT}.`;

/** The page's own kicker and headline; no figure, so nothing here can drift from the page. */
export default async function Image(): Promise<Response> {
  return renderSurfaceImage({ title: WHY_TITLE, subtitle: WHY_KICKER, lines: [WHY_HEADLINE] });
}
