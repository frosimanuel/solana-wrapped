import { describe, expect, it } from "vitest";
import type { SharePayload } from "@/lib/api/share-card";
import { loadAttributionLogo, loadCardFonts } from "@/lib/card/fonts";
import { FALLBACK_CACHE_CONTROL, KNOWN_CACHE_CONTROL, respondWithCard } from "@/lib/card/respond";

const payload: SharePayload = {
  address: "Hq48aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaacR3e",
  year: 2026,
  generatedAt: "2026-12-01T12:00:00Z",
  tradeCount: 1284,
  graveyard: { count: 1, symbols: ["AAA"] },
  bestMoment: null,
  percentileMethod: null,
  topToken: null,
  createdAt: 1,
};
const loadPayload = async (): Promise<SharePayload> => payload;
const reject = async (): Promise<never> => {
  throw new Error("ENOENT: not in the bundle");
};

async function isPng(res: Response): Promise<boolean> {
  const bytes = new Uint8Array(await res.arrayBuffer());
  return [0x89, 0x50, 0x4e, 0x47].every((b, i) => bytes[i] === b);
}

describe("respondWithCard never fails the image", () => {
  it("healthy deps keep the long cache", async () => {
    const res = await respondWithCard("knownshare01", { loadPayload, loadFonts: loadCardFonts, loadLogo: loadAttributionLogo });
    expect(res.headers.get("cache-control")).toBe(KNOWN_CACHE_CONTROL);
  });

  it("a rejecting loadFonts still gives a 200 png with a short cache", async () => {
    const res = await respondWithCard("knownshare01", { loadPayload, loadFonts: reject, loadLogo: loadAttributionLogo });
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("image/png");
    expect(res.headers.get("cache-control")).toBe(FALLBACK_CACHE_CONTROL);
    expect(await isPng(res)).toBe(true);
  });

  it("a rejecting loadLogo still gives a 200 png (text attribution) with a short cache", async () => {
    const res = await respondWithCard("knownshare01", { loadPayload, loadFonts: loadCardFonts, loadLogo: reject });
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("image/png");
    expect(res.headers.get("cache-control")).toBe(FALLBACK_CACHE_CONTROL);
    expect(await isPng(res)).toBe(true);
  });

  it("both failing at once, and an unknown share, are still 200 png", async () => {
    const res = await respondWithCard("unknownshare", { loadPayload: async () => null, loadFonts: reject, loadLogo: reject });
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("image/png");
    expect(await isPng(res)).toBe(true);
  });
});
