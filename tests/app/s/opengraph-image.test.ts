import { beforeEach, describe, expect, it } from "vitest";
import Image, { contentType, size } from "@/app/s/[shareId]/opengraph-image";
import { resetCacheForTesting, setCacheForTesting } from "@/lib/cache";
import { createMemoryCache } from "@/lib/cache/memory";
import type { Cache } from "@/lib/cache/types";
import { createPayloadLoader } from "@/lib/card/load";
import { loadCardFonts } from "@/lib/card/fonts";
import { FALLBACK_CACHE_CONTROL, KNOWN_CACHE_CONTROL, UNKNOWN_CACHE_CONTROL, respondWithCard } from "@/lib/card/respond";
import { shareKey } from "@/lib/report/constants";
import type { SharePayload } from "@/lib/api/share-card";

const PNG_MAGIC = [0x89, 0x50, 0x4e, 0x47];
const payload: SharePayload = {
  address: "Hq48aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaacR3e",
  year: 2026,
  generatedAt: "2026-12-01T12:00:00Z",
  tradeCount: 1284,
  graveyard: { count: 2, symbols: ["AAA", "BBB"] },
  bestMoment: null,
  percentileMethod: null,
  topToken: null,
  createdAt: 1,
};

async function isPng(res: Response): Promise<boolean> {
  const bytes = new Uint8Array(await res.arrayBuffer());
  return PNG_MAGIC.every((b, i) => bytes[i] === b);
}

let cache: Cache;
beforeEach(() => {
  cache = createMemoryCache();
  setCacheForTesting(cache, "memory");
});

describe("opengraph-image route", () => {
  it("declares 1200x630 png", () => {
    expect(size).toEqual({ width: 1200, height: 630 });
    expect(contentType).toBe("image/png");
  });

  it("serves a png with a long public cache for a known share id", async () => {
    await cache.set(shareKey("knownshare01"), payload);
    const res = await Image({ params: Promise.resolve({ shareId: "knownshare01" }) });
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("image/png");
    expect(res.headers.get("cache-control")).toBe(KNOWN_CACHE_CONTROL);
    expect(await isPng(res)).toBe(true);
  });

  it("serves the fallback card with 200 for an unknown id and a long cache (MEDIUM-3)", async () => {
    const res = await Image({ params: Promise.resolve({ shareId: "unknownshare" }) });
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("image/png");
    expect(res.headers.get("cache-control")).toBe(UNKNOWN_CACHE_CONTROL);
    expect(await isPng(res)).toBe(true);
  });

  it("serves the fallback for a malformed id without touching the cache", async () => {
    const res = await Image({ params: Promise.resolve({ shareId: "../etc/passwd" }) });
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe(UNKNOWN_CACHE_CONTROL);
  });

  it("never 500s when the cache throws or returns junk", async () => {
    const broken = createPayloadLoader(() => {
      throw new Error("cache down");
    });
    const res1 = await respondWithCard("knownshare01", { loadPayload: broken, loadFonts: loadCardFonts });
    expect(res1.status).toBe(200);
    expect(res1.headers.get("cache-control")).toBe(FALLBACK_CACHE_CONTROL);
    const res2 = await respondWithCard("knownshare01", {
      loadPayload: async () => ({ nonsense: true }) as unknown as SharePayload,
      loadFonts: loadCardFonts,
    });
    expect(res2.status).toBe(200);
    expect(res2.headers.get("cache-control")).toBe(FALLBACK_CACHE_CONTROL);
  });
});

describe("loader", () => {
  it("returns null for ids that fail the share id schema", async () => {
    resetCacheForTesting();
    const load = createPayloadLoader(() => cache);
    expect(await load("short")).toBeNull();
  });
});
