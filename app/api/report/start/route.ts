import { notImplemented } from "@/lib/api/not-implemented";
import { startReportBody } from "@/lib/api/schemas";

export async function POST(request: Request): Promise<Response> {
  const body: unknown = await request.json().catch(() => null);
  const parsed = startReportBody.safeParse(body);
  if (!parsed.success) return Response.json({ error: "invalid input" }, { status: 400 });
  return notImplemented();
}
