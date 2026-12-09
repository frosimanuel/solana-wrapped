import { existsSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { GET as poster } from "@/app/s/[shareId]/poster-image/route";
import { resetCacheForTesting, setCacheForTesting } from "@/lib/cache";
import { createMemoryCache } from "@/lib/cache/memory";
import { sharePagePath, shareOgImagePath, sharePosterPath } from "@/lib/card/paths";
import { shareKey } from "@/lib/report/constants";
import type { SharePayload } from "@/lib/api/share-card";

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

/** Width and height from a PNG's IHDR chunk. */
function pngSize(bytes: Uint8Array): readonly [number, number] {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  return [view.getUint32(16), view.getUint32(20)];
}

beforeEach(() => {
  setCacheForTesting(createMemoryCache(), "memory");
});
afterEach(() => {
  resetCacheForTesting();
});

describe("R2-06: the share URLs point at routes that exist", () => {
  it("builds the page, OG and poster paths", () => {
    expect(sharePagePath("abc123XY")).toBe("/s/abc123XY");
    expect(shareOgImagePath("abc123XY")).toBe("/s/abc123XY/opengraph-image");
    expect(sharePosterPath("abc123XY")).toBe("/s/abc123XY/poster-image");
  });

  it("each path segment is a route file in app/s/[shareId] (the critic's /poster has none, and nothing links to it)", () => {
    const dir = join(process.cwd(), "app", "s", "[shareId]");
    expect(existsSync(join(dir, "page.tsx"))).toBe(true);
    expect(existsSync(join(dir, "opengraph-image.tsx"))).toBe(true);
    expect(existsSync(join(dir, "poster-image", "route.ts"))).toBe(true);
  });

  it("the poster route answers a stored share with a 1080x1350 PNG", async () => {
    const { getCache } = await import("@/lib/cache");
    await getCache().set(shareKey("abc123XY"), payload);
    const res = await poster(new Request("http://localhost/s/abc123XY/poster-image"), { params: Promise.resolve({ shareId: "abc123XY" }) });
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("image/png");
    const bytes = new Uint8Array(await res.arrayBuffer());
    expect(pngSize(bytes)).toEqual([1080, 1350]);
  }, 30000);
});
