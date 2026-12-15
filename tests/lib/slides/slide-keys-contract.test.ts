import { describe, expect, it } from "vitest";
import { SLIDE_KEYS } from "@/lib/content/types";
import { SETUP_LINES, SLIDE_COPY } from "@/lib/slides/copy";

// Contract for Wave C (docs/plans/wave-c.md 2.2): every slide key has its copy, its setup line and a stable place in the master order.
describe("slide keys contract", () => {
  // 24 keys since the NFT slide (components/slides/NftsSlide.tsx): "nfts" sits right after "held". Deliberate update of the pinned list.
  // 25 keys since the wave 3 utility screen (components/slides/UtilitySlide.tsx): "utility" closes the deck after "card".
  it("lists the 25 keys in master order", () => {
    expect([...SLIDE_KEYS]).toEqual([
      "intro", "quiz", "totals", "day1", "busiest", "rhythm", "top5", "held", "nfts", "ticker", "fees", "narr", "solyear",
      "when", "solmoments", "trades", "longhold", "graveyard", "doa", "survivors", "what-if", "percentile", "persona", "card", "utility",
    ]);
  });
  it.each([...SLIDE_KEYS])("%s has copy with every field filled", (key) => {
    const copy = SLIDE_COPY[key];
    for (const value of Object.values(copy)) expect(value.length).toBeGreaterThan(0);
  });
  // trades and what-if pick a variant from the data (tradesBoth/tradesWinOnly/..., whatIf/whatIfSolOnly), so they have no single line.
  it.each([...SLIDE_KEYS].filter((k) => k !== "trades" && k !== "what-if"))("%s has a setup line", (key) => {
    expect(SETUP_LINES[key as keyof typeof SETUP_LINES].length).toBeGreaterThan(0);
  });
  it("card and persona split the closing question", () => {
    expect(SETUP_LINES.card).toBe("Here is your card.");
    expect(SETUP_LINES.persona).toBe("So, who were you this year?");
  });
  it("never names the music service", () => {
    expect(JSON.stringify(SLIDE_COPY)).not.toMatch(/spotify/i);
  });
});
