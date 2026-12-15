import { loadCardFonts, loadCardLogo, loadPersonaArt } from "@/lib/card/fonts";
import { respondWithWalletCard } from "@/lib/card/wallet-card";
import { ATTRIBUTION_TEXT } from "@/lib/content/attribution";
import { loadFinishedReport } from "@/lib/versus/load";
import { BRAND_NAME } from "@/lib/content/brand";

export const runtime = "nodejs";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = `${BRAND_NAME} card. ${ATTRIBUTION_TEXT}.`;

/**
 * Wave 2 share-loop: a pasted `/w/<address>` link unfurls the wallet's card, drawn by the `/s/<id>` renderer. Read only:
 * the baked fixture, else the cached report, else the generic card. Never a pipeline run, never a credit.
 */
export default async function Image({ params }: { readonly params: Promise<{ readonly address: string }> }): Promise<Response> {
  const { address } = await params;
  return respondWithWalletCard(address, {
    loadReport: (a) => loadFinishedReport(a),
    loadFonts: loadCardFonts,
    loadLogo: loadCardLogo,
    loadArt: loadPersonaArt,
  });
}
