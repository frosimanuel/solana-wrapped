import { readFileSync } from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DELETE, GET, OPTIONS, POST } from "@/app/api/mcp/route";
import { GET as GET_RECEIPT } from "@/app/api/receipt/[address]/route";
import { resetCacheForTesting, setCacheForTesting } from "@/lib/cache";
import { createMemoryCache } from "@/lib/cache/memory";
import type { Cache } from "@/lib/cache/types";
import { BAKED_DEMO_WALLETS, MCP_LIMIT_PER_HOUR, reportKey } from "@/lib/report/constants";
import deaths from "@/public/data/token-deaths.v1.json";

const DEMO = BAKED_DEMO_WALLETS[0] as string;
// A valid address that is not a baked wallet: its report can only come from the cache.
const LIVE = "11111111111111111111111111111111";

let cache: Cache;
let writes: string[];
let fetchSpy: ReturnType<typeof vi.spyOn>;
let nextId = 1;

function post(body: unknown, ip = "203.0.113.7"): Promise<Response> {
  const request = new Request("http://localhost/api/mcp", {
    method: "POST",
    headers: { "content-type": "application/json", accept: "application/json, text/event-stream", "x-forwarded-for": ip },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
  return POST(request);
}

async function rpc(method: string, params?: unknown): Promise<Record<string, unknown>> {
  const res = await post({ jsonrpc: "2.0", id: nextId++, method, params });
  expect(res.status).toBe(200);
  expect(res.headers.get("content-type")).toContain("application/json");
  return (await res.json()) as Record<string, unknown>;
}

interface ToolCallResult {
  readonly content: readonly { readonly type: string; readonly text: string }[];
  readonly isError?: boolean;
}

async function callTool(name: string, args: Record<string, unknown> = {}): Promise<ToolCallResult> {
  const body = await rpc("tools/call", { name, arguments: args });
  return body.result as ToolCallResult;
}

async function receiptBytes(address: string, query: string): Promise<string> {
  const res = await GET_RECEIPT(new Request(`http://localhost/api/receipt/${address}${query}`), { params: Promise.resolve({ address }) });
  return res.text();
}

beforeEach(() => {
  writes = [];
  const memory = createMemoryCache();
  cache = {
    ...memory,
    get: memory.get.bind(memory),
    set: async (key, value, ttl) => {
      writes.push(key);
      await memory.set(key, value, ttl);
    },
    delete: memory.delete.bind(memory),
    setIfAbsent: async (key, value, ttl) => {
      writes.push(key);
      return memory.setIfAbsent(key, value, ttl);
    },
    increment: async (key, ttl, amount) => {
      writes.push(key);
      return memory.increment(key, ttl, amount);
    },
  };
  setCacheForTesting(cache, "memory");
  fetchSpy = vi.spyOn(globalThis, "fetch");
});

afterEach(() => {
  // No tool may reach a provider: every answer comes from committed files or the cache.
  expect(fetchSpy).not.toHaveBeenCalled();
  // The only cache write is the rate-limit counter: no job, no report, no TTL refresh.
  expect(writes.every((key) => key.startsWith("rl:mcp:"))).toBe(true);
  fetchSpy.mockRestore();
  resetCacheForTesting();
});

describe("POST /api/mcp: lifecycle", () => {
  it("initializes statelessly: JSON answer, no session id, tools capability, instructions", async () => {
    const res = await post({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-06-18", capabilities: {} } });
    expect(res.status).toBe(200);
    expect(res.headers.get("mcp-session-id")).toBeNull();
    const body = (await res.json()) as { result: Record<string, unknown> };
    expect(body.result.protocolVersion).toBe("2025-06-18");
    expect(body.result.capabilities).toEqual({ tools: { listChanged: false } });
    expect(body.result.serverInfo).toMatchObject({ name: "solana-wrapped" });
    expect(String(body.result.instructions)).toContain("Answer only from this receipt.");
    expect(String(body.result.instructions)).toContain("http://localhost/llms.txt");
  });

  it("accepts the initialized notification with 202 and no body", async () => {
    const res = await post({ jsonrpc: "2.0", method: "notifications/initialized" });
    expect(res.status).toBe(202);
    expect(await res.text()).toBe("");
  });

  it("lists exactly the four read-only tools", async () => {
    const body = await rpc("tools/list");
    const tools = (body.result as { tools: { name: string; annotations: Record<string, unknown>; inputSchema: unknown }[] }).tools;
    expect(tools.map((t) => t.name)).toEqual(["get_receipt", "list_demo_wallets", "explain_field", "get_autopsy"]);
    for (const tool of tools) {
      expect(tool.annotations.readOnlyHint).toBe(true);
      expect(tool.annotations.destructiveHint).toBe(false);
      expect(tool.inputSchema).toMatchObject({ type: "object" });
    }
  });

  it("answers a bad JSON body with a parse error", async () => {
    const res = await post("{not json");
    expect(res.status).toBe(400);
    expect(await res.json()).toMatchObject({ jsonrpc: "2.0", id: null, error: { code: -32700 } });
  });

  it("refuses a body too large to be an MCP message", async () => {
    const res = await post({ jsonrpc: "2.0", id: 1, method: "ping", params: { pad: "x".repeat(20_000) } });
    expect(res.status).toBe(413);
  });

  it("offers no SSE stream and no session to delete, and answers CORS preflight", async () => {
    expect(GET().status).toBe(405);
    expect(DELETE().status).toBe(405);
    const pre = OPTIONS();
    expect(pre.status).toBe(204);
    expect(pre.headers.get("access-control-allow-origin")).toBe("*");
  });
});

describe("POST /api/mcp: tools", () => {
  it.each(BAKED_DEMO_WALLETS)("get_receipt view=full serves the baked wallet %s byte-equal to the receipt download", async (address) => {
    const md = await callTool("get_receipt", { address, view: "full" });
    expect(md.isError).toBeUndefined();
    expect(md.content[0]?.text).toBe(await receiptBytes(address, ""));
    const json = await callTool("get_receipt", { address, format: "json", view: "full" });
    expect(json.content[0]?.text).toBe(await receiptBytes(address, "?format=json"));
    expect(JSON.parse(json.content[0]?.text ?? "{}")).toMatchObject({ receipt: 1, address });
  });

  it("get_receipt keeps the receipt's CoinGecko attribution", async () => {
    const md = await callTool("get_receipt", { address: DEMO });
    expect(md.content[0]?.text).toContain("Powered by CoinGecko API");
  });

  it("get_receipt honours lang=es", async () => {
    const es = await callTool("get_receipt", { address: DEMO, lang: "es", view: "full" });
    expect(es.content[0]?.text).toBe(await receiptBytes(DEMO, "?lang=es"));
  });

  it("get_receipt serves a cached live report and never starts one", async () => {
    const raw = JSON.parse(readFileSync(path.join(process.cwd(), "fixtures/report", `${DEMO}.json`), "utf8")) as Record<string, unknown>;
    await cache.set(reportKey(LIVE), { ...raw, address: LIVE }, 60);
    writes = [];
    const res = await callTool("get_receipt", { address: LIVE, format: "json" });
    expect(res.isError).toBeUndefined();
    expect(JSON.parse(res.content[0]?.text ?? "{}")).toMatchObject({ view: "summary", receipt: { address: LIVE } });
  });

  it("get_receipt on an unknown wallet points to the app and to the demo wallets", async () => {
    const res = await callTool("get_receipt", { address: LIVE });
    expect(res.isError).toBe(true);
    const text = res.content[0]?.text ?? "";
    expect(text).toContain(`http://localhost/w/${LIVE}`);
    expect(text).toContain("never starts a new one");
    expect(text).toContain("list_demo_wallets");
    expect(await cache.get(reportKey(LIVE))).toBeNull();
  });

  it("get_receipt rejects a bad address and a bad format as tool errors", async () => {
    expect((await callTool("get_receipt", { address: "0xabc" })).isError).toBe(true);
    expect((await callTool("get_receipt", {})).isError).toBe(true);
    const badFormat = await callTool("get_receipt", { address: DEMO, format: "pdf" });
    expect(badFormat.isError).toBe(true);
    expect(badFormat.content[0]?.text).toContain('"md" or "json"');
  });

  it("list_demo_wallets lists the baked wallets with deck and receipt links", async () => {
    const res = await callTool("list_demo_wallets");
    const body = JSON.parse(res.content[0]?.text ?? "{}") as { wallets: { address: string; deck: string; receipt: string }[]; attribution: string };
    expect(body.wallets.map((w) => w.address)).toEqual([...BAKED_DEMO_WALLETS]);
    expect(body.wallets[0]?.receipt).toBe(`http://localhost/w/${DEMO}/receipt`);
    expect(body.attribution).toContain("Powered by CoinGecko API");
  });

  it("explain_field answers from the schema and names valid fields on a miss", async () => {
    const ok = await callTool("explain_field", { path: "amounts[].value" });
    expect(ok.isError).toBeUndefined();
    expect(JSON.parse(ok.content[0]?.text ?? "{}")).toMatchObject({ path: "amounts.value", type: "number" });
    const miss = await callTool("explain_field", { path: "nope" });
    expect(miss.isError).toBe(true);
    expect(miss.content[0]?.text).toContain("receipt, address, generatedAt");
  });

  it("get_autopsy returns the committed dataset unchanged, with its rule and links", async () => {
    const res = await callTool("get_autopsy");
    const body = JSON.parse(res.content[0]?.text ?? "{}") as Record<string, unknown>;
    expect(body.dataset).toEqual(deaths);
    expect(body.rule).toBe(deaths.rule.statement);
    expect(body.page).toBe("http://localhost/autopsy");
    expect(body.attribution).toContain("Powered by CoinGecko API");
  });
});

/**
 * What one tool answer may hold so a client passes it to the model inline: Claude Code caps MCP output at 25,000 tokens,
 * and these stay near or under 10,000 tokens (markdown ~3.5 characters a token, compact JSON ~3).
 */
const SUMMARY_BUDGET_MD_CHARS = 24_000;
const SUMMARY_BUDGET_JSON_CHARS = 32_000;
const BUSY = "6rq8QHA89oeaPix1jUP7raHJ9HwNejUVCzwdwmpqcMhe";

function textOf(result: ToolCallResult): string {
  return result.content[0]?.text ?? "";
}

/** The receipt part of a cut markdown view: everything before its closing note. */
function beforeNote(md: string): string {
  const at = md.indexOf("\n## About this view\n");
  return at === -1 ? md : md.slice(0, at);
}

/** Markdown table rows of the named-amounts table (they start with a backticked field path). */
function amountRows(md: string): string[] {
  return md.split("\n").filter((line) => /^\| `[a-z]/.test(line));
}

interface CutJson {
  readonly view: string;
  readonly note: string;
  readonly page?: number;
  readonly pages?: number;
  readonly receipt: { readonly amounts: readonly unknown[]; readonly sections: readonly { readonly key: string }[]; readonly series: readonly unknown[] };
}

describe("POST /api/mcp: get_receipt views", () => {
  it.each(BAKED_DEMO_WALLETS)("the default summary of %s fits in one answer in md and json, en and es", async (address) => {
    for (const format of ["md", "json"]) {
      for (const lang of ["en", "es"]) {
        const res = await callTool("get_receipt", { address, format, lang });
        expect(res.isError).toBeUndefined();
        expect(textOf(res).length).toBeLessThan(format === "md" ? SUMMARY_BUDGET_MD_CHARS : SUMMARY_BUDGET_JSON_CHARS);
      }
    }
  });

  it.each(BAKED_DEMO_WALLETS)("the summary of %s prints no line the full receipt does not, and keeps every section and limit", async (address) => {
    const full = await receiptBytes(address, "");
    const fullLines = new Set(full.split("\n"));
    const summary = textOf(await callTool("get_receipt", { address }));
    const head = beforeNote(summary);
    expect(head.split("\n").filter((line) => !fullLines.has(line))).toEqual([]);
    const fullHeadings = full.split("\n").filter((line) => line.startsWith("### ") || line.startsWith("- ") );
    const summaryLines = new Set(head.split("\n"));
    expect(fullHeadings.filter((line) => !summaryLines.has(line))).toEqual([]);
    expect(summary).toContain("Powered by CoinGecko API");
    expect(summary).toContain("## About this view");
  });

  it("the summary of the busiest wallet keeps its largest missed and saved sales and names what it left out", async () => {
    const full = await receiptBytes(BUSY, "");
    const summary = textOf(await callTool("get_receipt", { address: BUSY }));
    const dollars = (row: string): number => Number((/\| -?\$([\d,.]+) \|/.exec(row)?.[1] ?? "0").replace(/,/g, ""));
    for (const field of ["missedUsd", "savedUsd"]) {
      const rows = amountRows(full).filter((row) => row.includes(`].${field}\``));
      const largest = [...rows].sort((a, b) => dollars(b) - dollars(a))[0] as string;
      expect(summary).toContain(largest);
    }
    expect(amountRows(summary).length).toBeLessThan(amountRows(full).length);
    expect(summary).toMatch(/`extras\.counterfactuals\[\]`: \d+ of \d+ entries shown/);
    expect(summary).toContain('view: "full"');
    expect(summary).toContain("what-if (");
  });

  it("section=amounts pages through every named amount of the busiest wallet, in order, each page fitting in one answer", async () => {
    const fullRows = amountRows(await receiptBytes(BUSY, ""));
    const first = await callTool("get_receipt", { address: BUSY, section: "amounts" });
    const pages = Number(/page 1 of (\d+)/.exec(textOf(first))?.[1]);
    expect(pages).toBeGreaterThan(1);
    const seen: string[] = [];
    for (let page = 1; page <= pages; page += 1) {
      const res = await callTool("get_receipt", { address: BUSY, section: "amounts", page });
      expect(res.isError).toBeUndefined();
      expect(textOf(res).length).toBeLessThan(SUMMARY_BUDGET_MD_CHARS);
      seen.push(...amountRows(beforeNote(textOf(res))));
    }
    expect(seen).toEqual(fullRows);
  });

  it("a deck section returns that screen and its own amounts only", async () => {
    const res = await callTool("get_receipt", { address: BUSY, section: "graveyard", format: "json" });
    const body = JSON.parse(textOf(res)) as CutJson;
    expect(body.view).toBe("section");
    expect(body.receipt.sections.map((s) => s.key)).toEqual(["graveyard"]);
    expect(body.receipt.amounts.every((a) => (a as { section: string }).section === "graveyard")).toBe(true);
    expect(body.receipt.series).toEqual([]);
    const daily = JSON.parse(textOf(await callTool("get_receipt", { address: BUSY, section: "daily", format: "json" }))) as CutJson;
    expect(daily.receipt.series.length).toBeGreaterThan(0);
    expect(daily.receipt.amounts).toEqual([]);
  });

  it("the json summary is marked as a cut view around receipt v1 rows", async () => {
    const body = JSON.parse(textOf(await callTool("get_receipt", { address: BUSY, format: "json" }))) as CutJson;
    const full = JSON.parse(await receiptBytes(BUSY, "?format=json")) as CutJson["receipt"];
    expect(body.view).toBe("summary");
    expect(body.note).toContain("summary view");
    const fullAmounts = new Set(full.amounts.map((a) => JSON.stringify(a)));
    expect(body.receipt.amounts.every((a) => fullAmounts.has(JSON.stringify(a)))).toBe(true);
    expect(body.receipt.sections).toEqual(full.sections);
  });

  it("rejects an unknown section, a page out of range and an unknown view as tool errors", async () => {
    const section = await callTool("get_receipt", { address: BUSY, section: "lottery" });
    expect(section.isError).toBe(true);
    expect(textOf(section)).toContain("what-if");
    const page = await callTool("get_receipt", { address: BUSY, section: "graveyard", page: 99 });
    expect(page.isError).toBe(true);
    const view = await callTool("get_receipt", { address: BUSY, view: "everything" });
    expect(view.isError).toBe(true);
  });
});

describe("POST /api/mcp: rate limit", () => {
  it(`allows ${MCP_LIMIT_PER_HOUR} messages per IP per hour, then answers 429 with Retry-After`, async () => {
    const ping = { jsonrpc: "2.0", id: 1, method: "ping" };
    for (let i = 0; i < MCP_LIMIT_PER_HOUR; i += 1) expect((await post(ping, "198.51.100.1")).status).toBe(200);
    const limited = await post(ping, "198.51.100.1");
    expect(limited.status).toBe(429);
    expect(Number(limited.headers.get("retry-after"))).toBeGreaterThan(0);
    expect(await limited.json()).toMatchObject({ error: { code: -32000 } });
    expect((await post(ping, "198.51.100.2")).status).toBe(200);
  });
});
