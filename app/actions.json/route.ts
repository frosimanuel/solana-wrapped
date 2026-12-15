import { ACTION_CORS_HEADERS, actionPreflight } from "@/lib/solana/actions/headers";

/** Solana Actions discovery: a shared card URL (`/s/<id>`) unfurls as a Blink that mints the devnet collectible. */
export function GET(): Response {
  const body = { rules: [{ pathPattern: "/s/*", apiPath: "/api/actions/mint/*" }] };
  return Response.json(body, { headers: ACTION_CORS_HEADERS });
}

export function OPTIONS(): Response {
  return actionPreflight();
}
