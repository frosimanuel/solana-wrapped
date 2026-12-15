import { ATTRIBUTION_TEXT } from "@/lib/content/attribution";
import { plural } from "@/lib/autopsy/copy";
import { tokenDeathsSchema } from "@/lib/autopsy/schema";
import { renderSurfaceImage, SURFACE_IMAGE_SIZE } from "@/lib/og/surface-image";
import rawDataset from "@/public/data/token-deaths.v1.json";
import { BRAND_NAME } from "@/lib/content/brand";

export const runtime = "nodejs";
export const size = SURFACE_IMAGE_SIZE;
export const contentType = "image/png";
export const alt = `${BRAND_NAME}, the Autopsy. ${ATTRIBUTION_TEXT}.`;

/** The count is the one the page prints (tokens.length of the same dataset); no count when the dataset does not parse. */
export default async function Image(): Promise<Response> {
  const parsed = tokenDeathsSchema.safeParse(rawDataset);
  const subtitle = parsed.success ? `${plural(parsed.data.tokens.length, "Solana token", "Solana tokens")} that stopped trading` : "Solana tokens that stopped trading";
  return renderSurfaceImage({ title: "The Autopsy", subtitle });
}
