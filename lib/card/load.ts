import { shareIdSchema } from "@/lib/api/schemas";
import type { SharePayload } from "@/lib/api/share-card";
import { getCache } from "@/lib/cache";
import type { Cache } from "@/lib/cache/types";
import { shareKey } from "@/lib/report/constants";

export type SharePayloadLoader = (shareId: string) => Promise<SharePayload | null>;

/**
 * Same read as GET /api/share/[shareId]: validate the id, then `getCache().get(shareKey(id))`.
 * Any failure (bad id, unknown id, cache down) is "no payload": a preview must never 500.
 */
export function createPayloadLoader(getCacheImpl: () => Cache = getCache): SharePayloadLoader {
  return async (shareId) => {
    if (!shareIdSchema.safeParse(shareId).success) return null;
    try {
      return await getCacheImpl().get<SharePayload>(shareKey(shareId));
    } catch {
      return null;
    }
  };
}

export const loadSharePayload: SharePayloadLoader = createPayloadLoader();
