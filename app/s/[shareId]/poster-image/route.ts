import { loadCardFonts, loadCardLogo, loadPersonaArt } from "@/lib/card/fonts";
import { loadCardHandleName } from "@/lib/card/handle-name";
import { loadSharePayload } from "@/lib/card/load";
import { respondWithCard } from "@/lib/card/respond";

export const runtime = "nodejs";

/** The 4:5 poster (1080x1350) for saving and posting; the OG image next to it stays 1200x630. */
export async function GET(_request: Request, { params }: { params: Promise<{ shareId: string }> }): Promise<Response> {
  const { shareId } = await params;
  return respondWithCard(shareId, { loadPayload: loadSharePayload, loadFonts: loadCardFonts, loadLogo: loadCardLogo, loadArt: loadPersonaArt, loadHandleName: loadCardHandleName, variant: "poster" });
}
