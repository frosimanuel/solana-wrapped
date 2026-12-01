import { notImplemented } from "@/lib/api/not-implemented";
import { shareBody } from "@/lib/api/schemas";

export async function POST(request: Request): Promise<Response> {
  const body: unknown = await request.json().catch(() => null);
  const parsed = shareBody.safeParse(body);
  if (!parsed.success) return Response.json({ error: "invalid input" }, { status: 400 });
  return notImplemented();
}
