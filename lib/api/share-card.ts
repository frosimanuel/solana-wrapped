import "server-only";

/** The implementation is pure and lives in lib/card/share-payload.ts so the client card slide can build the same model (D-042). */
export { buildSharePayload } from "@/lib/card/share-payload";
export type { ShareMoments, SharePayload } from "@/lib/card/share-payload";
