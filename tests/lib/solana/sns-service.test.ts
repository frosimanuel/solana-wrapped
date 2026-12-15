import type { Address } from "@solana/kit";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createMemoryCache } from "@/lib/cache/memory";
import type { Cache } from "@/lib/cache/types";
import { SNS_ROOT_DOMAIN_ACCOUNT, type SnsRpc } from "@/lib/solana/sns";
import {
  PRIMARY_TTL_SECONDS,
  RESOLVE_FOUND_TTL_SECONDS,
  RESOLVE_MISS_TTL_SECONDS,
  primaryCacheKey,
  primaryNameCached,
  resolveCacheKey,
  resolveNameCached,
} from "@/lib/solana/sns-service";
import { registryBytes } from "./sns-fixtures";

const WALLET = "Fw1ETanDZafof7xEULsnq9UY6o71Tpds89tNwPkWLb1v" as Address;

function rpcReturning(first: Uint8Array | null): SnsRpc & { readonly getAccounts: ReturnType<typeof vi.fn> } {
  return {
    getAccounts: vi.fn(async (addresses: readonly Address[]) => addresses.map((_, i) => (i === 0 ? first : null))),
    getLargestTokenAccount: vi.fn(async () => null),
  };
}

let cache: Cache;
let setSpy: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  cache = createMemoryCache();
  setSpy = vi.spyOn(cache, "set");
});

describe("resolveNameCached", () => {
  it("serves a cache hit without touching the rpc", async () => {
    const hit = { kind: "found", address: WALLET, name: "toly.sns" } as const;
    await cache.set(resolveCacheKey("toly"), hit, 60);
    const rpc = rpcReturning(null);
    expect(await resolveNameCached({ cache, rpc }, "toly")).toEqual(hit);
    expect(rpc.getAccounts).not.toHaveBeenCalled();
  });

  it("caches a found name for the long TTL and then serves it from cache", async () => {
    const rpc = rpcReturning(registryBytes(SNS_ROOT_DOMAIN_ACCOUNT, WALLET));
    const first = await resolveNameCached({ cache, rpc }, "toly");
    expect(first).toEqual({ kind: "found", address: WALLET, name: "toly.sns" });
    expect(setSpy).toHaveBeenCalledWith(resolveCacheKey("toly"), first, RESOLVE_FOUND_TTL_SECONDS);
    await resolveNameCached({ cache, rpc }, "toly");
    expect(rpc.getAccounts).toHaveBeenCalledTimes(1);
  });

  it("caches a miss for the short TTL", async () => {
    const rpc = rpcReturning(null);
    const result = await resolveNameCached({ cache, rpc }, "nobody");
    expect(result).toEqual({ kind: "not-found", name: "nobody.sns" });
    expect(setSpy).toHaveBeenCalledWith(resolveCacheKey("nobody"), result, RESOLVE_MISS_TTL_SECONDS);
  });

  it("propagates an rpc error and caches nothing", async () => {
    const rpc = rpcReturning(null);
    rpc.getAccounts.mockRejectedValueOnce(new Error("boom"));
    await expect(resolveNameCached({ cache, rpc }, "toly")).rejects.toThrow("boom");
    expect(setSpy).not.toHaveBeenCalled();
  });

  it("still resolves when the cache read and write throw", async () => {
    const broken: Cache = {
      ...cache,
      get: async () => {
        throw new Error("down");
      },
      set: async () => {
        throw new Error("down");
      },
    };
    const rpc = rpcReturning(registryBytes(SNS_ROOT_DOMAIN_ACCOUNT, WALLET));
    expect(await resolveNameCached({ cache: broken, rpc }, "toly")).toEqual({ kind: "found", address: WALLET, name: "toly.sns" });
  });
});

describe("primaryNameCached", () => {
  it("serves a cached name without touching the rpc", async () => {
    await cache.set(primaryCacheKey(WALLET), { name: "toly.sns" }, 60);
    const rpc = rpcReturning(null);
    expect(await primaryNameCached({ cache, rpc }, WALLET)).toBe("toly.sns");
    expect(rpc.getAccounts).not.toHaveBeenCalled();
  });

  it("caches a null (no primary name) so the next call skips the chain", async () => {
    const rpc = rpcReturning(null);
    expect(await primaryNameCached({ cache, rpc }, WALLET)).toBeNull();
    expect(setSpy).toHaveBeenCalledWith(primaryCacheKey(WALLET), { name: null }, PRIMARY_TTL_SECONDS);
    expect(await primaryNameCached({ cache, rpc }, WALLET)).toBeNull();
    expect(rpc.getAccounts).toHaveBeenCalledTimes(1);
  });

  it("propagates an rpc error and does not cache it", async () => {
    const rpc = rpcReturning(null);
    rpc.getAccounts.mockRejectedValueOnce(new Error("timeout"));
    await expect(primaryNameCached({ cache, rpc }, WALLET)).rejects.toThrow("timeout");
    expect(setSpy).not.toHaveBeenCalled();
  });

  it("still answers when the cache is down", async () => {
    const broken: Cache = {
      ...cache,
      get: async () => {
        throw new Error("down");
      },
    };
    expect(await primaryNameCached({ cache: broken, rpc: rpcReturning(null) }, WALLET)).toBeNull();
  });
});

