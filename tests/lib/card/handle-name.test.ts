import { describe, expect, it, vi } from "vitest";
import type { SharePayload } from "@/lib/api/share-card";
import { loadAttributionLogo, loadCardFonts } from "@/lib/card/fonts";
import { buildCardModel } from "@/lib/card/model";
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

describe("the card's name line (primary SNS name, display only)", () => {
  it("shows the name instead of the short address when one is given, and nothing else changes", () => {
    const plain = buildCardModel(payload);
    const named = buildCardModel(payload, { handleName: "toly.sns" });
    expect(plain.handle).toBe("Hq48…cR3e");
    expect(named.handle).toBe("toly.sns");
    expect(named.alt).toContain("toly.sns");
    expect({ ...named, handle: plain.handle, alt: plain.alt }).toEqual(plain);
  });

  it("keeps the short address for a null name", () => {
    expect(buildCardModel(payload, { handleName: null }).handle).toBe("Hq48…cR3e");
  });

  it("asks for the name of the stored share's own address and keeps the long cache", async () => {
    const loadHandleName = vi.fn(async () => "toly.sns");
    const res = await respondWithCard("knownshare01", { loadPayload, loadFonts: loadCardFonts, loadLogo: loadAttributionLogo, loadHandleName });
    expect(loadHandleName).toHaveBeenCalledWith(payload.address);
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe(KNOWN_CACHE_CONTROL);
  });

  it("a failed lookup still renders the card, without the name, on the short cache", async () => {
    const loadHandleName = vi.fn(async (): Promise<string | null> => {
      throw new Error("rpc down");
    });
    const res = await respondWithCard("knownshare01", { loadPayload, loadFonts: loadCardFonts, loadLogo: loadAttributionLogo, loadHandleName });
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("image/png");
    expect(res.headers.get("cache-control")).toBe(FALLBACK_CACHE_CONTROL);
  });

  it("an unknown share never triggers a lookup", async () => {
    const loadHandleName = vi.fn(async () => "toly.sns");
    await respondWithCard("unknownshare", { loadPayload: async () => null, loadFonts: loadCardFonts, loadLogo: loadAttributionLogo, loadHandleName });
    expect(loadHandleName).not.toHaveBeenCalled();
  });
});
