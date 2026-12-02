import { shareIdSchema } from "@/lib/api/schemas";
import type { SharePayload } from "@/lib/api/share-card";
import { getCache } from "@/lib/cache";
import type { Cache } from "@/lib/cache/types";
import { shareKey } from "@/lib/report/constants";

export type SharePayloadLoader = (shareId: string) => Promise<SharePayload | null>;

/**
 * Same read as GET /api/share/[shareId]: validate the id, then `getCache().get(shareKey(id))`.
 * A bad or unknown id is "no payload" (null). A cache failure rejects, so respondWithCard can tell "no such
 * share" (long cache, MEDIUM-3) from "cache down" (short cache) and still never 500s the preview.
 */
export function createPayloadLoader(getCacheImpl: () => Cache = getCache): SharePayloadLoader {
  return async (shareId) => {
    if (!shareIdSchema.safeParse(shareId).success) return null;
    return getCacheImpl().get<SharePayload>(shareKey(shareId));
  };
}

export const loadSharePayload: SharePayloadLoader = createPayloadLoader();
