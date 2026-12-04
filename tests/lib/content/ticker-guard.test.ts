// D-061: a slur in a ticker is masked on screen; the data stays whole.
import { describe, expect, it } from "vitest";
import { containsUnmaskedSlur, displayTicker, maskSlurs, maskTicker, SLURS } from "@/lib/content/ticker-guard";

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

describe("mask leaves no banned stem readable (R*TARD gap)", () => {
  const lower = (s: string): string => s.toLowerCase();
  const readableStems = (text: string): string[] => SLURS.filter((stem) => lower(text).includes(stem));

  it.each(SLURS.map((s) => [s] as const))("%s: the masked label contains no listed stem as a readable run", (slur) => {
    expect(readableStems(maskTicker(slur))).toEqual([]);
    expect(readableStems(displayTicker(slur))).toEqual([]);
    expect(readableStems(maskSlurs(`you traded ${slur} twice`))).toEqual([]);
  });

  it("RETARD masks both the inner vowel and the stem tail", () => {
    expect(displayTicker("retard")).toBe("R*T*RD");
    expect(containsUnmaskedSlur(displayTicker("retard"))).toBe(false);
  });

  it("every occurrence is masked, not only the first", () => {
    expect(maskSlurs("TARD and RETARD")).toBe("T*RD and R*T*RD");
  });

  it("still leaves non-slurs alone", () => {
    expect(maskTicker("FARTCOIN")).toBe("FARTCOIN");
    expect(maskSlurs("a standard retarded")).toContain("standard");
  });
});
