import { ATTRIBUTION_TEXT } from "@/lib/content/attribution";
import Image from "./opengraph-image";
import { BRAND_NAME } from "@/lib/content/brand";

export const runtime = "nodejs";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = `${BRAND_NAME} head to head. ${ATTRIBUTION_TEXT}.`;

export default Image;
