import { describe, expect, it } from "vitest";
import {
  handleBody,
  handleMessage,
  JSONRPC_INVALID_PARAMS,
  JSONRPC_INVALID_REQUEST,
  JSONRPC_METHOD_NOT_FOUND,
  LATEST_PROTOCOL_VERSION,
  negotiateVersion,
  type ServerSpec,
} from "@/lib/mcp/protocol";

const SPEC: ServerSpec = {
  name: "test",
  title: "Test",
  version: "0.0.1",
  instructions: "Be nice.",
  tools: [
    {
      name: "echo",
      title: "Echo",
      description: "Echoes",
      inputSchema: { type: "object" },
      annotations: { readOnlyHint: true },
      run: async (args) => ({ content: [{ type: "text", text: JSON.stringify(args) }] }),
    },
    {
      name: "boom",
      title: "Boom",
      description: "Throws",
      inputSchema: { type: "object" },
      annotations: {},
      run: async () => {
        throw new Error("secret detail");
      },
    },
  ],
};

describe("negotiateVersion", () => {
  it("echoes a supported version and falls back to the latest otherwise", () => {
    expect(negotiateVersion("2025-06-18")).toBe("2025-06-18");
    expect(negotiateVersion("2099-01-01")).toBe(LATEST_PROTOCOL_VERSION);
    expect(negotiateVersion(undefined)).toBe(LATEST_PROTOCOL_VERSION);
  });
});

describe("handleMessage", () => {
  it("initializes with tools capability, server info and instructions", async () => {
    const res = await handleMessage(SPEC, { jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-03-26" } });
    expect(res).toEqual({
      jsonrpc: "2.0",
      id: 1,
      result: {
        protocolVersion: "2025-03-26",
        capabilities: { tools: { listChanged: false } },
        serverInfo: { name: "test", title: "Test", version: "0.0.1" },
        instructions: "Be nice.",
      },
    });
  });

  it("returns null for notifications and client responses", async () => {
    expect(await handleMessage(SPEC, { jsonrpc: "2.0", method: "notifications/initialized" })).toBeNull();
    expect(await handleMessage(SPEC, { jsonrpc: "2.0", id: 7, result: {} })).toBeNull();
  });

  it("lists tools without their run function", async () => {
    const res = await handleMessage(SPEC, { jsonrpc: "2.0", id: "a", method: "tools/list" });
    const tools = (res as { result: { tools: Record<string, unknown>[] } }).result.tools;
    expect(tools.map((t) => t.name)).toEqual(["echo", "boom"]);
    expect(tools.every((t) => !("run" in t))).toBe(true);
  });

  it("calls a tool with its arguments", async () => {
    const res = await handleMessage(SPEC, { jsonrpc: "2.0", id: 2, method: "tools/call", params: { name: "echo", arguments: { a: 1 } } });
    expect(res).toEqual({ jsonrpc: "2.0", id: 2, result: { content: [{ type: "text", text: '{"a":1}' }] } });
  });

  it("turns a thrown tool into a tool error without leaking the cause", async () => {
    const res = await handleMessage(SPEC, { jsonrpc: "2.0", id: 3, method: "tools/call", params: { name: "boom" } });
    const result = (res as { result: { isError: boolean; content: { text: string }[] } }).result;
    expect(result.isError).toBe(true);
    expect(result.content[0]?.text).not.toContain("secret");
  });

  it("rejects unknown tools, bad arguments, unknown methods and malformed messages", async () => {
    const unknownTool = await handleMessage(SPEC, { jsonrpc: "2.0", id: 4, method: "tools/call", params: { name: "nope" } });
    expect(unknownTool).toMatchObject({ error: { code: JSONRPC_INVALID_PARAMS } });
    const badArgs = await handleMessage(SPEC, { jsonrpc: "2.0", id: 5, method: "tools/call", params: { name: "echo", arguments: [1] } });
    expect(badArgs).toMatchObject({ error: { code: JSONRPC_INVALID_PARAMS } });
    expect(await handleMessage(SPEC, { jsonrpc: "2.0", id: 6, method: "sampling/createMessage" })).toMatchObject({
      id: 6,
      error: { code: JSONRPC_METHOD_NOT_FOUND },
    });
    expect(await handleMessage(SPEC, { id: 1, method: "ping" })).toMatchObject({ error: { code: JSONRPC_INVALID_REQUEST } });
    expect(await handleMessage(SPEC, { jsonrpc: "2.0", id: { x: 1 }, method: "ping" })).toMatchObject({ error: { code: JSONRPC_INVALID_REQUEST } });
  });

  it("answers ping and the empty resource and prompt lists", async () => {
    expect(await handleMessage(SPEC, { jsonrpc: "2.0", id: 1, method: "ping" })).toEqual({ jsonrpc: "2.0", id: 1, result: {} });
    expect(await handleMessage(SPEC, { jsonrpc: "2.0", id: 2, method: "resources/list" })).toMatchObject({ result: { resources: [] } });
    expect(await handleMessage(SPEC, { jsonrpc: "2.0", id: 3, method: "prompts/list" })).toMatchObject({ result: { prompts: [] } });
  });
});

describe("handleBody", () => {
  it("answers a batch in order and drops notifications", async () => {
    const res = await handleBody(SPEC, [
      { jsonrpc: "2.0", method: "notifications/initialized" },
      { jsonrpc: "2.0", id: 1, method: "ping" },
      { jsonrpc: "2.0", id: 2, method: "ping" },
    ]);
    expect(res).toEqual([
      { jsonrpc: "2.0", id: 1, result: {} },
      { jsonrpc: "2.0", id: 2, result: {} },
    ]);
  });

  it("returns null when nothing needs an answer and an error for an empty batch", async () => {
    expect(await handleBody(SPEC, [{ jsonrpc: "2.0", method: "notifications/initialized" }])).toBeNull();
    expect(await handleBody(SPEC, [])).toMatchObject({ error: { code: JSONRPC_INVALID_REQUEST } });
  });
});
