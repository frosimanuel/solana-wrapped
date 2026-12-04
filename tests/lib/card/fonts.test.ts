import { describe, expect, it } from "vitest";
import { CARD_FONT_BYTES_CAP, loadAttributionLogo, loadCardFonts, totalFontBytes } from "@/lib/card/fonts";

describe("card fonts", () => {
  it("loads Anton and the Bricolage ExtraBold face from disk under the design cap (replaces ExtraBold plus SemiBold)", async () => {
    const fonts = await loadCardFonts();
    expect(fonts.map((f) => f.name)).toEqual(["Anton", "Bricolage Grotesque"]);
    expect(fonts.map((f) => f.weight)).toEqual([400, 800]);
    expect(totalFontBytes(fonts)).toBeGreaterThan(50_000);
    expect(totalFontBytes(fonts)).toBeLessThanOrEqual(CARD_FONT_BYTES_CAP);
  });

  it("embeds the official logo as an svg data uri read from public/brand", async () => {
    const uri = await loadAttributionLogo();
    expect(uri.startsWith("data:image/svg+xml;base64,")).toBe(true);
    expect(uri.length).toBeGreaterThan(1000);
  });
});
