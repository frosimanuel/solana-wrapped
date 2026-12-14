import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ProviderShapeError } from "@/lib/clients/errors";
import { createHeliusClient, DAS_OWNER_PAGE_LIMIT, HeliusError } from "@/lib/clients/helius";

const OWNER = "Hq48KhQV8qCL8YFHBL2eqgKTH1WvLXJCMpDJaTtfcR3e";
const env = { HELIUS_API_KEY: "test-key" };
const noSleep = async (): Promise<void> => {};

function fixture(): unknown {
  return JSON.parse(readFileSync("fixtures/helius/das-assets-by-owner-synthetic.json", "utf8"));
}

function fakeFetch(body: unknown): { fetchImpl: typeof fetch; bodies: unknown[] } {
  const bodies: unknown[] = [];
  const fetchImpl = (async (_input: string | URL | Request, init?: RequestInit): Promise<Response> => {
    bodies.push(JSON.parse(String(init?.body ?? "null")));
    return new Response(JSON.stringify(body), { status: 200 });
  }) as typeof fetch;
  return { fetchImpl, bodies };
}

function envelope(items: unknown[]): unknown {
  return { jsonrpc: "2.0", id: "1", result: { total: items.length, limit: 1000, page: 1, items } };
}

describe("getAssetsByOwner", () => {
  it("sends exactly one getAssetsByOwner request with the documented params and counts one call", async () => {
    const { fetchImpl, bodies } = fakeFetch(fixture());
    const client = createHeliusClient({ env, fetchImpl, sleep: noSleep });
    const page = await client.getAssetsByOwner(OWNER);
    expect(bodies).toHaveLength(1);
    expect(bodies[0]).toEqual({
      jsonrpc: "2.0",
      id: "1",
      method: "getAssetsByOwner",
      params: {
        ownerAddress: OWNER,
        page: 1,
        limit: DAS_OWNER_PAGE_LIMIT,
        options: { showCollectionMetadata: true, showUnverifiedCollections: false, showFungible: false, showNativeBalance: false },
      },
    });
    expect(client.budget.stats().calls).toBe(1);
    expect(client.usage().calls).toBe(1);
    expect(page.items).toHaveLength(9);
    expect(page.malformed).toBe(0);
    expect(page.limit).toBe(1000);
    expect(page.full).toBe(false);
  });

  it("throws HeliusError on a JSON-RPC error body", async () => {
    const { fetchImpl } = fakeFetch({ jsonrpc: "2.0", id: "1", error: { code: -32602, message: "bad owner" } });
    const client = createHeliusClient({ env, fetchImpl, sleep: noSleep });
    await expect(client.getAssetsByOwner(OWNER)).rejects.toBeInstanceOf(HeliusError);
  });

  it("throws ProviderShapeError when the page has no items array", async () => {
    const { fetchImpl } = fakeFetch({ jsonrpc: "2.0", id: "1", result: { total: 0 } });
    const client = createHeliusClient({ env, fetchImpl, sleep: noSleep });
    await expect(client.getAssetsByOwner(OWNER)).rejects.toBeInstanceOf(ProviderShapeError);
  });

  it("skips items that fail the item schema and counts them as malformed", async () => {
    const { fetchImpl } = fakeFetch(envelope([{ id: "ok1", interface: "V1_NFT" }, { interface: "V1_NFT" }, "junk", { id: 5 }]));
    const client = createHeliusClient({ env, fetchImpl, sleep: noSleep });
    const page = await client.getAssetsByOwner(OWNER);
    expect(page.items.map((i) => i.id)).toEqual(["ok1"]);
    expect(page.malformed).toBe(3);
  });

  it("marks the page full when it came back at the limit, even if some items were malformed", async () => {
    const items = Array.from({ length: DAS_OWNER_PAGE_LIMIT }, (_, i) => (i === 0 ? "junk" : { id: `a${i}`, interface: "V1_NFT" }));
    const { fetchImpl } = fakeFetch(envelope(items));
    const client = createHeliusClient({ env, fetchImpl, sleep: noSleep });
    const page = await client.getAssetsByOwner(OWNER);
    expect(page.full).toBe(true);
    expect(page.malformed).toBe(1);
  });

  it("is not full one item below the limit", async () => {
    const items = Array.from({ length: DAS_OWNER_PAGE_LIMIT - 1 }, (_, i) => ({ id: `a${i}`, interface: "V1_NFT" }));
    const { fetchImpl } = fakeFetch(envelope(items));
    const client = createHeliusClient({ env, fetchImpl, sleep: noSleep });
    expect((await client.getAssetsByOwner(OWNER)).full).toBe(false);
  });
});
