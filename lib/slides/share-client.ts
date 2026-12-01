import { z } from "zod";

/** What the share page needs. TODO(wiring lane): match this to GET /api/share/[shareId] once its response type is final. */
export const sharePayloadSchema = z.object({
  shareId: z.string(),
  shortAddress: z.string(),
  period: z.string(),
  moment: z.string(),
  stats: z.array(z.string()),
});

export type SharePayload = z.infer<typeof sharePayloadSchema>;

export type ShareResult =
  | { readonly status: "ok"; readonly payload: SharePayload }
  | { readonly status: "not-found" }
  | { readonly status: "error" };

/** Reads a share payload. Not wired to the API yet: the fetch is injectable so tests and the page can stub it. */
export async function fetchShare(shareId: string, fetchImpl: typeof fetch = fetch): Promise<ShareResult> {
  try {
    // TODO(wiring lane): confirm the route path and add the site base URL for server-side calls.
    const response = await fetchImpl(`/api/share/${encodeURIComponent(shareId)}`, { cache: "no-store" });
    if (response.status === 404) return { status: "not-found" };
    if (!response.ok) return { status: "error" };
    const parsed = sharePayloadSchema.safeParse(await response.json());
    if (!parsed.success) return { status: "error" };
    return { status: "ok", payload: parsed.data };
  } catch {
    return { status: "error" };
  }
}
