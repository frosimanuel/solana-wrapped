import { ApiError, errorResponse, toErrorResponse } from "@/lib/api/errors";
import { shareIdSchema } from "@/lib/api/schemas";
import { getCache } from "@/lib/cache";
import { shareKey } from "@/lib/report/constants";

interface Context {
  readonly params: Promise<{ shareId: string }>;
}

export async function GET(_request: Request, context: Context): Promise<Response> {
  try {
    const { shareId } = await context.params;
    if (!shareIdSchema.safeParse(shareId).success) return errorResponse(new ApiError("SHARE_NOT_FOUND"));
    const payload = await getCache().get(shareKey(shareId));
    if (payload === null) return errorResponse(new ApiError("SHARE_NOT_FOUND"));
    return Response.json(payload);
  } catch (err) {
    return toErrorResponse(err);
  }
}
