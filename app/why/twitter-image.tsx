import { ATTRIBUTION_TEXT } from "@/lib/content/attribution";
import { WHY_KICKER, WHY_TITLE } from "@/lib/why/content";
import Image from "./opengraph-image";

export const runtime = "nodejs";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = `${WHY_TITLE}. ${WHY_KICKER} ${ATTRIBUTION_TEXT}.`;

export default Image;
