import { ApiError, errorResponse, toErrorResponse } from "@/lib/api/errors";
import { shareIdSchema } from "@/lib/api/schemas";
import { loadSharePayload } from "@/lib/card/load";
import { buildCardModel } from "@/lib/card/model";
import { resolveSiteUrl } from "@/lib/site-url";
import { buildMintMetadata } from "@/lib/solana/mint/metadata";

interface Context {
  readonly params: Promise<{ shareId: string }>;
}

/**
 * The off-chain JSON a devnet collectible's `uri` points at (Metaplex Core: name, image, attributes). Built from the
 * stored share, so it says only what the share card says; the image is the card's own OG route. No secrets, no writes.
 */
export async function GET(_request: Request, context: Context): Promise<Response> {
  try {
    const { shareId } = await context.params;
    if (!shareIdSchema.safeParse(shareId).success) return errorResponse(new ApiError("SHARE_NOT_FOUND"));
    const payload = await loadSharePayload(shareId);
    if (payload === null) return errorResponse(new ApiError("SHARE_NOT_FOUND"));
    const model = buildCardModel(payload);
    const metadata = buildMintMetadata({ model, shareId, siteUrl: resolveSiteUrl(process.env).origin });
    return Response.json(metadata, { headers: { "Cache-Control": "public, max-age=3600, s-maxage=86400" } });
  } catch (err) {
    return toErrorResponse(err);
  }
}
