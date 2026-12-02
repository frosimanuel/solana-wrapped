import "server-only";
export function notImplemented(): Response {
  return Response.json({ error: "not implemented" }, { status: 501 });
}
