/**
 * A minimal MCP server over JSON-RPC 2.0 for the Streamable HTTP transport, stateless: every POST carries one message (or
 * a batch from an older client) and gets a JSON answer, never an SSE stream and never a session id. Only what a read-only
 * tool server needs: initialize, ping, tools/list, tools/call, and empty resources/prompts lists for clients that ask
 * anyway. No dependency, so the route runs on any Node runtime.
 */

export const SUPPORTED_PROTOCOL_VERSIONS: readonly string[] = ["2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"];
export const LATEST_PROTOCOL_VERSION = SUPPORTED_PROTOCOL_VERSIONS[0] as string;

export const JSONRPC_PARSE_ERROR = -32700;
export const JSONRPC_INVALID_REQUEST = -32600;
export const JSONRPC_METHOD_NOT_FOUND = -32601;
export const JSONRPC_INVALID_PARAMS = -32602;
export const JSONRPC_INTERNAL_ERROR = -32603;
/** Server-defined range (-32000 to -32099): the per-IP limit was hit. */
export const JSONRPC_RATE_LIMITED = -32000;

export type JsonRpcId = string | number | null;

export interface JsonRpcError {
  readonly code: number;
  readonly message: string;
}

export type JsonRpcResponse =
  | { readonly jsonrpc: "2.0"; readonly id: JsonRpcId; readonly result: unknown }
  | { readonly jsonrpc: "2.0"; readonly id: JsonRpcId; readonly error: JsonRpcError };

export interface ToolContent {
  readonly type: "text";
  readonly text: string;
}

export interface ToolResult {
  readonly content: readonly ToolContent[];
  readonly isError?: boolean;
}

export interface ToolDefinition {
  readonly name: string;
  readonly title: string;
  readonly description: string;
  readonly inputSchema: Readonly<Record<string, unknown>>;
  readonly annotations: Readonly<Record<string, unknown>>;
  readonly run: (args: Readonly<Record<string, unknown>>) => Promise<ToolResult>;
}

export interface ServerSpec {
  readonly name: string;
  readonly title: string;
  readonly version: string;
  readonly instructions: string;
  readonly tools: readonly ToolDefinition[];
}

export function errorOf(id: JsonRpcId, code: number, message: string): JsonRpcResponse {
  return { jsonrpc: "2.0", id, error: { code, message } };
}

function resultOf(id: JsonRpcId, result: unknown): JsonRpcResponse {
  return { jsonrpc: "2.0", id, result };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isValidId(value: unknown): value is string | number {
  return typeof value === "string" || typeof value === "number";
}

/** The version the client asked for when this server speaks it, else the newest one this server speaks (spec: lifecycle). */
export function negotiateVersion(requested: unknown): string {
  if (typeof requested === "string" && SUPPORTED_PROTOCOL_VERSIONS.includes(requested)) return requested;
  return LATEST_PROTOCOL_VERSION;
}

function listedTool(tool: ToolDefinition): Record<string, unknown> {
  return {
    name: tool.name,
    title: tool.title,
    description: tool.description,
    inputSchema: tool.inputSchema,
    annotations: tool.annotations,
  };
}

async function callTool(spec: ServerSpec, id: JsonRpcId, params: Record<string, unknown>): Promise<JsonRpcResponse> {
  const name = params.name;
  if (typeof name !== "string") return errorOf(id, JSONRPC_INVALID_PARAMS, "tools/call needs a tool `name`.");
  const tool = spec.tools.find((t) => t.name === name);
  if (tool === undefined) {
    const known = spec.tools.map((t) => t.name).join(", ");
    return errorOf(id, JSONRPC_INVALID_PARAMS, `Unknown tool \`${name}\`. Tools: ${known}.`);
  }
  const rawArgs = params.arguments ?? {};
  if (!isRecord(rawArgs)) return errorOf(id, JSONRPC_INVALID_PARAMS, "Tool `arguments` must be an object.");
  try {
    return resultOf(id, await tool.run(rawArgs));
  } catch {
    // Tool failures reach the model as a tool error it can read, never as a stack trace.
    const failed: ToolResult = { content: [{ type: "text", text: "Something went wrong on our side. Please try again." }], isError: true };
    return resultOf(id, failed);
  }
}

/**
 * One JSON-RPC message in, one response out, or null for a notification or a client response (nothing to answer).
 */
export async function handleMessage(spec: ServerSpec, message: unknown): Promise<JsonRpcResponse | null> {
  if (!isRecord(message) || message.jsonrpc !== "2.0") return errorOf(null, JSONRPC_INVALID_REQUEST, "Not a JSON-RPC 2.0 message.");
  const hasMethod = typeof message.method === "string";
  const hasId = "id" in message;
  if (!hasMethod) {
    // A response to a server request: this server never sends one, so there is nothing to do.
    if (hasId && ("result" in message || "error" in message)) return null;
    return errorOf(null, JSONRPC_INVALID_REQUEST, "A request needs a `method`.");
  }
  if (!hasId) return null; // Notification: notifications/initialized, notifications/cancelled, ...
  if (!isValidId(message.id)) return errorOf(null, JSONRPC_INVALID_REQUEST, "A request `id` must be a string or a number.");
  const id = message.id;
  const params = isRecord(message.params) ? message.params : {};
  switch (message.method) {
    case "initialize":
      return resultOf(id, {
        protocolVersion: negotiateVersion(params.protocolVersion),
        capabilities: { tools: { listChanged: false } },
        serverInfo: { name: spec.name, title: spec.title, version: spec.version },
        instructions: spec.instructions,
      });
    case "ping":
      return resultOf(id, {});
    case "tools/list":
      return resultOf(id, { tools: spec.tools.map(listedTool) });
    case "tools/call":
      return callTool(spec, id, params);
    case "resources/list":
      return resultOf(id, { resources: [] });
    case "resources/templates/list":
      return resultOf(id, { resourceTemplates: [] });
    case "prompts/list":
      return resultOf(id, { prompts: [] });
    default:
      return errorOf(id, JSONRPC_METHOD_NOT_FOUND, `Method not found: ${message.method as string}.`);
  }
}

/** A POST body: one message, or a batch (2025-03-26 clients). Answers in the same shape; null when nothing needs an answer. */
export async function handleBody(spec: ServerSpec, body: unknown): Promise<JsonRpcResponse | JsonRpcResponse[] | null> {
  if (!Array.isArray(body)) return handleMessage(spec, body);
  if (body.length === 0) return errorOf(null, JSONRPC_INVALID_REQUEST, "An empty batch is not a request.");
  const answers = await Promise.all(body.map((message) => handleMessage(spec, message)));
  const replies = answers.filter((a): a is JsonRpcResponse => a !== null);
  return replies.length === 0 ? null : replies;
}
