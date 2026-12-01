import { describe, expect, it } from "vitest";
import { readRedisConfig, selectCacheKind } from "./index";

describe("readRedisConfig", () => {
  it("reads the KV pair", () => {
    expect(readRedisConfig({ KV_REST_API_URL: "u", KV_REST_API_TOKEN: "t" })).toEqual({ url: "u", token: "t" });
  });
  it("reads the Upstash pair", () => {
    expect(readRedisConfig({ UPSTASH_REDIS_REST_URL: "u2", UPSTASH_REDIS_REST_TOKEN: "t2" })).toEqual({ url: "u2", token: "t2" });
  });
  it("prefers KV when both pairs are set", () => {
    expect(
      readRedisConfig({ KV_REST_API_URL: "u", KV_REST_API_TOKEN: "t", UPSTASH_REDIS_REST_URL: "u2", UPSTASH_REDIS_REST_TOKEN: "t2" }),
    ).toEqual({ url: "u", token: "t" });
  });
  it("returns null for a half pair or mixed pairs or empty strings", () => {
    expect(readRedisConfig({ KV_REST_API_URL: "u" })).toBeNull();
    expect(readRedisConfig({ KV_REST_API_URL: "u", UPSTASH_REDIS_REST_TOKEN: "t" })).toBeNull();
    expect(readRedisConfig({ KV_REST_API_URL: "", KV_REST_API_TOKEN: "" })).toBeNull();
    expect(readRedisConfig({})).toBeNull();
  });
});

describe("selectCacheKind", () => {
  it("uses redis when either pair is set", () => {
    expect(selectCacheKind({ KV_REST_API_URL: "u", KV_REST_API_TOKEN: "t" }, false)).toBe("redis");
    expect(selectCacheKind({ UPSTASH_REDIS_REST_URL: "u", UPSTASH_REDIS_REST_TOKEN: "t" }, false)).toBe("redis");
  });
  it("does not use redis with only one var", () => {
    expect(selectCacheKind({ KV_REST_API_URL: "u" }, false)).toBe("file");
  });
  it("uses file on a server without redis", () => {
    expect(selectCacheKind({}, false)).toBe("file");
  });
  it("uses memory under test", () => {
    expect(selectCacheKind({}, true)).toBe("memory");
  });
});
