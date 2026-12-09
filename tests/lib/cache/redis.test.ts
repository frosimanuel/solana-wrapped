import { describe, expect, it } from "vitest";
import { createRedisCache } from "@/lib/cache/redis";
import { CacheUnavailableError, CacheValueTooLargeError, MAX_CACHE_REQUEST_BYTES } from "@/lib/cache/errors";

interface Call {
  readonly url: string;
  readonly auth: string | null;
  readonly body: unknown;
}

function fakeFetch(replies: readonly unknown[]): { fetchImpl: typeof fetch; calls: Call[] } {
  const calls: Call[] = [];
  let i = 0;
  const fetchImpl = (async (input: string | URL | Request, init?: RequestInit): Promise<Response> => {
    const headers = new Headers(init?.headers);
    calls.push({
      url: String(input),
      auth: headers.get("authorization"),
      body: JSON.parse(String(init?.body)),
    });
    const reply = replies[i] ?? { result: null };
    i += 1;
    return Response.json(reply);
  }) as typeof fetch;
  return { fetchImpl, calls };
}

const base = { url: "https://redis.example", token: "tok" };

describe("redis cache over Upstash REST", () => {
  it("get sends GET and parses JSON", async () => {
    const { fetchImpl, calls } = fakeFetch([{ result: JSON.stringify({ n: 1 }) }]);
    const cache = createRedisCache({ ...base, fetchImpl });
    expect(await cache.get("k")).toEqual({ n: 1 });
    expect(calls[0]).toEqual({ url: "https://redis.example", auth: "Bearer tok", body: ["GET", "k"] });
  });

  it("get returns null for a missing key", async () => {
    const { fetchImpl } = fakeFetch([{ result: null }]);
    expect(await createRedisCache({ ...base, fetchImpl }).get("k")).toBeNull();
  });

  it("set without TTL", async () => {
    const { fetchImpl, calls } = fakeFetch([{ result: "OK" }]);
    await createRedisCache({ ...base, fetchImpl }).set("k", { a: 1 });
    expect(calls[0]?.body).toEqual(["SET", "k", '{"a":1}']);
  });

  it("set with TTL", async () => {
    const { fetchImpl, calls } = fakeFetch([{ result: "OK" }]);
    await createRedisCache({ ...base, fetchImpl }).set("k", 5, 60);
    expect(calls[0]?.body).toEqual(["SET", "k", "5", "EX", 60]);
  });

  it("delete sends DEL", async () => {
    const { fetchImpl, calls } = fakeFetch([{ result: 1 }]);
    await createRedisCache({ ...base, fetchImpl }).delete("k");
    expect(calls[0]?.body).toEqual(["DEL", "k"]);
  });

  it("setIfAbsent sends SET EX NX and maps OK to true", async () => {
    const { fetchImpl, calls } = fakeFetch([{ result: "OK" }, { result: null }]);
    const cache = createRedisCache({ ...base, fetchImpl });
    expect(await cache.setIfAbsent("lock", "x", 30)).toBe(true);
    expect(await cache.setIfAbsent("lock", "x", 30)).toBe(false);
    expect(calls[0]?.body).toEqual(["SET", "lock", '"x"', "EX", 30, "NX"]);
  });

  it("increment is one atomic EVAL (INCRBY and EXPIRE together), never two round trips", async () => {
    const { fetchImpl, calls } = fakeFetch([{ result: 1 }, { result: 2 }]);
    const cache = createRedisCache({ ...base, fetchImpl });
    expect(await cache.increment("c", 3600)).toBe(1);
    expect(await cache.increment("c", 3600)).toBe(2);
    expect(calls).toHaveLength(2);
    for (const call of calls) {
      const body = call.body as readonly unknown[];
      expect(body[0]).toBe("EVAL");
      expect(String(body[1])).toContain("INCRBY");
      expect(String(body[1])).toContain("EXPIRE");
      expect(body.slice(2)).toEqual([1, "c", 1, 3600]);
    }
  });

  it("increment by an amount passes the amount and the ttl as script args", async () => {
    const { fetchImpl, calls } = fakeFetch([{ result: 5 }]);
    const cache = createRedisCache({ ...base, fetchImpl });
    expect(await cache.increment("c", 60.2, 5)).toBe(5);
    expect((calls[0]?.body as readonly unknown[]).slice(2)).toEqual([1, "c", 5, 61]);
    expect(calls.map((c) => (c.body as readonly unknown[])[0])).not.toContain("EXPIRE");
  });

  it("ping sends PING", async () => {
    const { fetchImpl, calls } = fakeFetch([{ result: "PONG" }]);
    await createRedisCache({ ...base, fetchImpl }).ping();
    expect(calls[0]?.body).toEqual(["PING"]);
  });

  it("maps HTTP errors, Redis errors and network failures to CacheUnavailableError", async () => {
    const http = createRedisCache({ ...base, fetchImpl: (async () => new Response("no", { status: 500 })) as typeof fetch });
    await expect(http.get("k")).rejects.toBeInstanceOf(CacheUnavailableError);
    const redisErr = createRedisCache({ ...base, fetchImpl: fakeFetch([{ error: "ERR boom" }]).fetchImpl });
    await expect(redisErr.get("k")).rejects.toBeInstanceOf(CacheUnavailableError);
    const net = createRedisCache({
      ...base,
      fetchImpl: (async () => {
        throw new TypeError("fetch failed");
      }) as typeof fetch,
    });
    await expect(net.ping()).rejects.toBeInstanceOf(CacheUnavailableError);
  });

  it("never leaks the token or url in the error message", async () => {
    const net = createRedisCache({
      ...base,
      fetchImpl: (async () => {
        throw new TypeError("fetch failed https://redis.example tok");
      }) as typeof fetch,
    });
    const err = await net.get("k").catch((e: unknown) => e);
    expect(err).toBeInstanceOf(CacheUnavailableError);
    expect(String((err as Error).message)).not.toMatch(/tok|redis\.example/);
  });

  it("refuses a request over the size limit before sending it, with its own error (not 'busy')", async () => {
    const { fetchImpl, calls } = fakeFetch([{ result: "OK" }]);
    const cache = createRedisCache({ ...base, fetchImpl });
    const big = "x".repeat(MAX_CACHE_REQUEST_BYTES);
    const err = await cache.set("k", big, 60).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(CacheValueTooLargeError);
    expect(err).not.toBeInstanceOf(CacheUnavailableError);
    await expect(cache.setIfAbsent("k", big, 60)).rejects.toBeInstanceOf(CacheValueTooLargeError);
    expect(calls).toHaveLength(0);
  });

  it("keeps the limit under Upstash's 10 MB max request size", () => {
    expect(MAX_CACHE_REQUEST_BYTES).toBeLessThan(10_000_000);
    expect(MAX_CACHE_REQUEST_BYTES).toBeGreaterThanOrEqual(4 * 1024 * 1024);
  });

  it("maps an Upstash size refusal (HTTP 413) to CacheValueTooLargeError", async () => {
    const cache = createRedisCache({ ...base, fetchImpl: (async () => new Response("too big", { status: 413 })) as typeof fetch });
    await expect(cache.set("k", 1)).rejects.toBeInstanceOf(CacheValueTooLargeError);
  });

  it("maps an Upstash 'max request size exceeded' reply to CacheValueTooLargeError", async () => {
    const reply = { error: "ERR max request size exceeded. Limit: 10485760 bytes" };
    const http400 = createRedisCache({ ...base, fetchImpl: (async () => Response.json(reply, { status: 400 })) as typeof fetch });
    await expect(http400.set("k", 1)).rejects.toBeInstanceOf(CacheValueTooLargeError);
    const http200 = createRedisCache({ ...base, fetchImpl: fakeFetch([reply]).fetchImpl });
    await expect(http200.set("k", 1)).rejects.toBeInstanceOf(CacheValueTooLargeError);
  });
});
