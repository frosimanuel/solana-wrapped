import { beforeEach, describe, expect, it, vi } from "vitest";

// Every provider client and the job runner throw if touched: the /w preview image must only read.
const touched: string[] = [];
vi.mock("@/lib/clients/coingecko", () => new Proxy({}, { get: (_t, key) => (typeof key === "string" && key !== "then" ? (() => { touched.push(`coingecko.${key}`); throw new Error("no provider calls"); }) : undefined) }));
vi.mock("@/lib/clients/helius", () => new Proxy({}, { get: (_t, key) => (typeof key === "string" && key !== "then" ? (() => { touched.push(`helius.${key}`); throw new Error("no provider calls"); }) : undefined) }));

import Image, { contentType, size } from "@/app/w/[address]/opengraph-image";
import TwitterImage from "@/app/w/[address]/twitter-image";
import { resetCacheForTesting, setCacheForTesting } from "@/lib/cache";
import { createMemoryCache } from "@/lib/cache/memory";
import type { Cache } from "@/lib/cache/types";
import { FALLBACK_CACHE_CONTROL, KNOWN_CACHE_CONTROL } from "@/lib/card/respond";
import { respondWithWalletCard } from "@/lib/card/wallet-card";

const PNG_MAGIC = [0x89, 0x50, 0x4e, 0x47];
const BAKED = "5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ";
const UNKNOWN = "9xQeWvG816bUx9EPjHmaT23yvVM2ZWbrrpZb9PusVFin";

async function isPng(res: Response): Promise<boolean> {
  const bytes = new Uint8Array(await res.arrayBuffer());
  return PNG_MAGIC.every((b, i) => bytes[i] === b);
}

let cache: Cache;
beforeEach(() => {
  touched.length = 0;
  resetCacheForTesting();
  cache = createMemoryCache();
  setCacheForTesting(cache, "memory");
});

describe("/w/<address> link preview image", () => {
  it("declares 1200x630 png, and the twitter image is the same renderer", () => {
    expect(size).toEqual({ width: 1200, height: 630 });
    expect(contentType).toBe("image/png");
    expect(TwitterImage).toBe(Image);
  });

  it("a baked wallet renders its card from the fixture", async () => {
    const res = await Image({ params: Promise.resolve({ address: BAKED }) });
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("image/png");
    expect(res.headers.get("cache-control")).toBe(KNOWN_CACHE_CONTROL);
    expect(await isPng(res)).toBe(true);
    expect(touched).toEqual([]);
  });

  it("an unknown address gets the generic image, a short cache, no provider call and no cache write", async () => {
    const set = vi.spyOn(cache, "set");
    const network = vi.spyOn(globalThis, "fetch");
    const res = await Image({ params: Promise.resolve({ address: UNKNOWN }) });
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("image/png");
    expect(res.headers.get("cache-control")).toBe(FALLBACK_CACHE_CONTROL);
    expect(await isPng(res)).toBe(true);
    expect(touched).toEqual([]);
    expect(set).not.toHaveBeenCalled();
    expect(network).not.toHaveBeenCalled();
    network.mockRestore();
  });

  it("a malformed address never reaches the loader", async () => {
    const loadReport = vi.fn(async () => null);
    const res = await respondWithWalletCard("../etc/passwd", { loadReport, loadFonts: async () => [] });
    expect(res.status).toBe(200);
    expect(loadReport).not.toHaveBeenCalled();
  });

  it("builds the card from the finished report it is handed", async () => {
    const loadReport = vi.fn(async () => null);
    await respondWithWalletCard(UNKNOWN, { loadReport, loadFonts: async () => [] });
    expect(loadReport).toHaveBeenCalledWith(UNKNOWN);
  });
});
