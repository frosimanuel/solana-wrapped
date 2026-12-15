import { readFileSync } from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET } from "@/app/api/receipt/[address]/route";
import { resetCacheForTesting, setCacheForTesting } from "@/lib/cache";
import { createMemoryCache } from "@/lib/cache/memory";
import type { Cache } from "@/lib/cache/types";
import { BAKED_DEMO_WALLETS, reportKey } from "@/lib/report/constants";
import { tokensOf } from "@/lib/receipt/honesty";

const DEMO = BAKED_DEMO_WALLETS[0] as string;
// A valid address that is not a baked wallet: its report can only come from the cache.
const LIVE = "11111111111111111111111111111111";

function call(address: string, query = ""): Promise<Response> {
  const request = new Request(`http://localhost/api/receipt/${address}${query}`);
  return GET(request, { params: Promise.resolve({ address }) });
}

function bakedReportFor(address: string): unknown {
  const raw = readFileSync(path.join(process.cwd(), "fixtures/report", `${DEMO}.json`), "utf8");
  return { ...(JSON.parse(raw) as Record<string, unknown>), address };
}

let cache: Cache;
let writes: string[];
let fetchSpy: ReturnType<typeof vi.spyOn>;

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
  fetchSpy.mockRestore();
  resetCacheForTesting();
});

describe("GET /api/receipt/[address]", () => {
  it.each(BAKED_DEMO_WALLETS)("serves the baked wallet %s as markdown by default", async (address) => {
    const res = await call(address);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("text/markdown; charset=utf-8");
    expect(res.headers.get("content-disposition")).toBe(
      `attachment; filename="receipt-${address.slice(0, 4)}-${address.slice(-4)}.md"`,
    );
    expect((await res.text()).length).toBeGreaterThan(0);
  });

  it.each(BAKED_DEMO_WALLETS)("serves the baked wallet %s as json with version 1 and its own address", async (address) => {
    const res = await call(address, "?format=json");
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("application/json; charset=utf-8");
    expect(res.headers.get("content-disposition")).toContain(".json\"");
    const body = (await res.json()) as { receipt: unknown; address: unknown; generatedAt: unknown };
    expect(body.receipt).toBe(1);
    expect(body.address).toBe(address);
  });

  it("returns byte-identical bodies for the same report, in both formats", async () => {
    for (const query of ["", "?format=json"]) {
      const first = await (await call(DEMO, query)).text();
      const second = await (await call(DEMO, query)).text();
      expect(second).toBe(first);
    }
  });

  it("serves the Spanish receipt for lang=es, with the same numbers and its own filename", async () => {
    const en = await (await call(DEMO, "?format=md")).text();
    const res = await call(DEMO, "?format=md&lang=es");
    expect(res.status).toBe(200);
    expect(res.headers.get("content-disposition")).toBe(
      `attachment; filename="receipt-${DEMO.slice(0, 4)}-${DEMO.slice(-4)}-es.md"`,
    );
    const es = await res.text();
    expect(es).toContain("# Recibo de Solana Wrapped");
    expect(es).toContain("- Cobertura: ");
    expect(tokensOf(es)).toEqual(tokensOf(en));

    const json = (await (await call(DEMO, "?format=json&lang=es")).json()) as { amounts: { label: string; value: number }[] };
    const enJson = (await (await call(DEMO, "?format=json")).json()) as { amounts: { label: string; value: number }[] };
    expect(json.amounts.map((a) => a.value)).toEqual(enJson.amounts.map((a) => a.value));
    expect(json.amounts.map((a) => a.label)).not.toEqual(enJson.amounts.map((a) => a.label));
  });

  it("answers in English for a missing or unknown lang, byte for byte", async () => {
    const plain = await (await call(DEMO, "?format=md")).text();
    for (const query of ["?format=md&lang=en", "?format=md&lang=fr", "?format=md&lang=ES"]) {
      const res = await call(DEMO, query);
      expect(await res.text(), query).toBe(plain);
      expect(res.headers.get("content-disposition"), query).not.toContain("-es.");
    }
  });

  it("stamps the report's own generatedAt, never the request time", async () => {
    const report = JSON.parse(readFileSync(path.join(process.cwd(), "fixtures/report", `${DEMO}.json`), "utf8")) as {
      generatedAt: string;
    };
    const body = (await (await call(DEMO, "?format=json")).json()) as { generatedAt: string };
    expect(body.generatedAt).toBe(report.generatedAt);
  });

  it("reads a live wallet's report from the cache", async () => {
    await cache.set(reportKey(LIVE), bakedReportFor(LIVE));
    writes = [];
    const res = await call(LIVE, "?format=json");
    expect(res.status).toBe(200);
    expect(((await res.json()) as { address: string }).address).toBe(LIVE);
  });

  it("answers 404 RECEIPT_EXPIRED when the report is missing or expired", async () => {
    const res = await call(LIVE);
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({
      error: { code: "RECEIPT_EXPIRED", message: "This report expired; reopen your year." },
    });
  });

  it("treats an invalid cached report as expired", async () => {
    await cache.set(reportKey(LIVE), { address: LIVE, nonsense: true });
    const res = await call(LIVE);
    expect(res.status).toBe(404);
    expect(((await res.json()) as { error: { code: string } }).error.code).toBe("RECEIPT_EXPIRED");
  });

  it("rejects a bad address and a bad format", async () => {
    expect((await call("not-an-address")).status).toBe(400);
    const badFormat = await call(DEMO, "?format=pdf");
    expect(badFormat.status).toBe(400);
    expect(((await badFormat.json()) as { error: { code: string } }).error.code).toBe("INVALID_INPUT");
  });

  it("spends no provider call and writes nothing to the cache", async () => {
    await cache.set(reportKey(LIVE), bakedReportFor(LIVE));
    writes = [];
    for (const address of [...BAKED_DEMO_WALLETS, LIVE]) {
      await call(address);
      await call(address, "?format=json");
    }
    await call("So11111111111111111111111111111111111111112");
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(writes).toEqual([]);
  });
});
