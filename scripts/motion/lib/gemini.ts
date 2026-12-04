/**
 * Thin REST client for the asset pipeline. The key comes from GEMINI_API_KEY and travels only in the
 * `x-goog-api-key` header: never in a URL, never printed, never written to a file. Error text is reduced to the
 * status and the API's own message. Used by scripts only; nothing here runs at runtime in the app.
 */
const BASE = "https://generativelanguage.googleapis.com/v1beta";

function apiKey(): string {
  const key = process.env.GEMINI_API_KEY;
  if (key === undefined || key === "") throw new Error("GEMINI_API_KEY is not set in the environment");
  return key;
}

async function post(path: string, body: unknown): Promise<unknown> {
  const res = await fetch(`${BASE}${path}`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-goog-api-key": apiKey() },
    body: JSON.stringify(body),
  });
  const text = await res.text();
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    json = undefined;
  }
  if (!res.ok) {
    const message = (json as { error?: { message?: string } } | undefined)?.error?.message ?? "no error body";
    throw new Error(`HTTP ${res.status} from ${path}: ${message.slice(0, 400)}`);
  }
  return json;
}

export interface StillRequest {
  readonly model: string;
  readonly text: string;
  readonly aspectRatio: string;
  readonly size: string;
  readonly seed?: number;
  readonly references: readonly Buffer[];
}

interface Part {
  readonly text?: string;
  readonly inlineData?: { readonly mimeType: string; readonly data: string };
}

export async function generateStill(req: StillRequest): Promise<Buffer> {
  const parts: object[] = req.references.map((b) => ({ inline_data: { mime_type: "image/png", data: b.toString("base64") } }));
  parts.push({ text: req.text });
  const generationConfig: Record<string, unknown> = {
    responseModalities: ["IMAGE"],
    imageConfig: { aspectRatio: req.aspectRatio, imageSize: req.size },
  };
  if (req.seed !== undefined) generationConfig.seed = req.seed;
  const json = (await post(`/models/${req.model}:generateContent`, { contents: [{ role: "user", parts }], generationConfig })) as {
    candidates?: { content?: { parts?: Part[] }; finishReason?: string }[];
  };
  const out = json.candidates?.[0]?.content?.parts?.find((p) => p.inlineData !== undefined)?.inlineData?.data;
  if (out === undefined) {
    throw new Error(`no image in the response (finishReason: ${json.candidates?.[0]?.finishReason ?? "none"})`);
  }
  return Buffer.from(out, "base64");
}

export interface ClipRequest {
  readonly model: string;
  readonly text: string;
  readonly aspectRatio: string;
  readonly resolution: string;
  readonly seconds: number;
  readonly first: Buffer;
  readonly last?: Buffer;
}

export async function generateClip(req: ClipRequest): Promise<Buffer> {
  const input: object[] = [{ type: "image", data: req.first.toString("base64"), mime_type: "image/png" }];
  if (req.last !== undefined) input.push({ type: "image", data: req.last.toString("base64"), mime_type: "image/png" });
  input.push({ type: "text", text: req.text });
  const json = (await post("/interactions", {
    model: req.model,
    input,
    response_format: { type: "video", aspect_ratio: req.aspectRatio, resolution: req.resolution, duration: `${req.seconds}s` },
    store: false,
    background: false,
  })) as { steps?: { type?: string; content?: { type?: string; data?: string }[] }[]; status?: string };
  const data = json.steps?.find((s) => s.type === "model_output")?.content?.find((c) => c.type === "video")?.data;
  if (data === undefined) throw new Error(`no video in the response (status: ${json.status ?? "unknown"})`);
  return Buffer.from(data, "base64");
}
