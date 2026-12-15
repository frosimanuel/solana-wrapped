import { ATTRIBUTION_TEXT } from "@/lib/content/attribution";
import { shortAddress } from "@/lib/slides/view-model";
import { renderSurfaceImage, SURFACE_IMAGE_SIZE } from "@/lib/og/surface-image";
import { BRAND_NAME } from "@/lib/content/brand";

export const runtime = "nodejs";
export const size = SURFACE_IMAGE_SIZE;
export const contentType = "image/png";
export const alt = `${BRAND_NAME} books. ${ATTRIBUTION_TEXT}.`;

/** Always an image, for any address string: an invalid one just prints shortened. */
export default async function Image({ params }: { params: Promise<{ address: string }> }): Promise<Response> {
  const { address } = await params;
  let decoded = address;
  try {
    decoded = decodeURIComponent(address);
  } catch {
    decoded = address;
  }
  return renderSurfaceImage({ title: "Your books", subtitle: shortAddress(decoded), lines: ["What this wallet traded in 2026, token by token"] });
}
