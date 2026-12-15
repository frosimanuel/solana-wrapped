/**
 * Solana Actions protocol headers. Every response from an action endpoint (and `/actions.json`) carries them so a
 * Blink client on another origin (dial.to, wallets, X extensions) can read it. Devnet only: the collectible lives there.
 */
export const ACTION_VERSION = "2.4";
/** CAIP-2 id of devnet: `solana:` + the first 32 characters of its genesis hash. */
export const ACTION_BLOCKCHAIN_ID = "solana:EtWTRABZaYq6iMfeYKouRu166VU2xqa1";

export const ACTION_CORS_HEADERS: Readonly<Record<string, string>> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET,POST,PUT,OPTIONS",
  "Access-Control-Allow-Headers":
    "Content-Type, Authorization, Content-Encoding, Accept-Encoding, X-Accept-Action-Version, X-Accept-Blockchain-Ids",
  "Access-Control-Expose-Headers": "X-Action-Version, X-Blockchain-Ids",
  "X-Action-Version": ACTION_VERSION,
  "X-Blockchain-Ids": ACTION_BLOCKCHAIN_ID,
};

export function actionJson(body: unknown, status = 200): Response {
  return Response.json(body, { status, headers: { ...ACTION_CORS_HEADERS, "Cache-Control": "no-store" } });
}

export function actionError(message: string, status: number): Response {
  return actionJson({ message }, status);
}

export function actionPreflight(): Response {
  return new Response(null, { status: 204, headers: ACTION_CORS_HEADERS });
}
