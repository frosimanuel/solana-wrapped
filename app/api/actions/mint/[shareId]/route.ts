import { createSolanaRpc } from "@solana/kit";
import { shareIdSchema } from "@/lib/api/schemas";
import { loadSharePayload } from "@/lib/card/load";
import { buildCardModel } from "@/lib/card/model";
import { resolveSiteUrl } from "@/lib/site-url";
import { actionError, actionJson, actionPreflight } from "@/lib/solana/actions/headers";
import { buildMintActionGet, buildMintActionPost, parseActionAccount } from "@/lib/solana/actions/mint-action";
import { DEVNET_RPC_URL, buildMintTransaction } from "@/lib/solana/mint/core";
import { buildMetadataUrl, buildMintMetadata } from "@/lib/solana/mint/metadata";

interface Context {
  readonly params: Promise<{ shareId: string }>;
}

const NOT_FOUND = "We could not find that share card.";

async function loadModel(context: Context): Promise<{ shareId: string; model: ReturnType<typeof buildCardModel> } | null> {
  const { shareId } = await context.params;
  if (!shareIdSchema.safeParse(shareId).success) return null;
  const payload = await loadSharePayload(shareId);
  if (payload === null) return null;
  return { shareId, model: buildCardModel(payload) };
}

export function OPTIONS(): Response {
  return actionPreflight();
}

export async function GET(_request: Request, context: Context): Promise<Response> {
  try {
    const loaded = await loadModel(context);
    if (loaded === null) return actionError(NOT_FOUND, 404);
    const siteUrl = resolveSiteUrl(process.env).origin;
    return actionJson(
      buildMintActionGet({ shareId: loaded.shareId, siteUrl, headline: loaded.model.headline, label: loaded.model.label }),
    );
  } catch {
    return actionError("Something went wrong on our side. Please try again.", 500);
  }
}

export async function POST(request: Request, context: Context): Promise<Response> {
  try {
    let body: unknown = null;
    try {
      body = await request.json();
    } catch {
      body = null;
    }
    const payer = parseActionAccount(body);
    if (payer === null) return actionError("That is not a valid Solana address.", 400);
    const loaded = await loadModel(context);
    if (loaded === null) return actionError(NOT_FOUND, 404);
    const siteUrl = resolveSiteUrl(process.env).origin;
    const uri = buildMetadataUrl(siteUrl, loaded.shareId);
    // The name comes from the same builder the metadata route serves, so the wallet shows what the asset will be called.
    const name = buildMintMetadata({ model: loaded.model, shareId: loaded.shareId, siteUrl }).name;
    const rpc = createSolanaRpc(DEVNET_RPC_URL);
    const { value: lifetime } = await rpc.getLatestBlockhash().send();
    const { bytes } = await buildMintTransaction({ payer, name, uri, lifetime });
    return actionJson(buildMintActionPost({ bytes }));
  } catch {
    return actionError("Could not prepare the transaction. Please try again.", 500);
  }
}
