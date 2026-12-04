// D-061: a slur in a ticker is masked on screen; the data stays whole.
import { describe, expect, it } from "vitest";
import { containsUnmaskedSlur, maskSlurs, maskTicker } from "@/lib/content/ticker-guard";

describe("maskTicker", () => {
  it("masks the inner letter of a listed slur: TARD becomes T*RD", () => {
    expect(maskTicker("TARD")).toBe("T*RD");
  });

  it("is case-insensitive and keeps the case of the other letters", () => {
    expect(maskTicker("tard")).toBe("t*rd");
    expect(maskTicker("Tard")).toBe("T*rd");
  });

  it("matches the whole ticker only, after trimming", () => {
    expect(maskTicker(" TARD ")).toBe("T*RD");
    expect(maskTicker("TARDIGRADE")).toBe("TARDIGRADE");
    expect(maskTicker("STARDUST")).toBe("STARDUST");
  });

  it("leaves crude but not hateful words alone (D-061 point 2)", () => {
    expect(maskTicker("FARTCOIN")).toBe("FARTCOIN");
    expect(maskTicker("PNUT")).toBe("PNUT");
    expect(maskTicker("PlagueNut")).toBe("PlagueNut");
  });

  it("keeps the length, so layout is unchanged", () => {
    expect(maskTicker("RETARD")).toHaveLength(6);
    expect(maskTicker("RETARD")).not.toBe("RETARD");
  });
});

describe("maskSlurs (free text)", () => {
  it("masks a listed word on a word boundary and nothing inside a longer word", () => {
    expect(maskSlurs("You traded TARD 8 times")).toBe("You traded T*RD 8 times");
    expect(maskSlurs("Standard and tardigrade")).toBe("Standard and tardigrade");
  });
});

describe("containsUnmaskedSlur", () => {
  it("says whether a text still carries a listed word unmasked", () => {
    expect(containsUnmaskedSlur("TARD")).toBe(true);
    expect(containsUnmaskedSlur("T*RD")).toBe(false);
    expect(containsUnmaskedSlur("FARTCOIN")).toBe(false);
  });
});
