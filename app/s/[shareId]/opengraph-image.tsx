import { ATTRIBUTION_TEXT } from "@/lib/content/attribution";
import { loadCardFonts, loadCardLogo, loadPersonaArt } from "@/lib/card/fonts";
import { loadCardHandleName } from "@/lib/card/handle-name";
import { loadSharePayload } from "@/lib/card/load";
import { respondWithCard } from "@/lib/card/respond";
import { BRAND_NAME } from "@/lib/content/brand";

export const runtime = "nodejs";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = `${BRAND_NAME} card. ${ATTRIBUTION_TEXT}.`;

export default async function Image({ params }: { params: Promise<{ shareId: string }> }): Promise<Response> {
  const { shareId } = await params;
  return respondWithCard(shareId, { loadPayload: loadSharePayload, loadFonts: loadCardFonts, loadLogo: loadCardLogo, loadArt: loadPersonaArt, loadHandleName: loadCardHandleName });
}
