import { describe, expect, it } from "vitest";
import { buildPersona } from "@/lib/slides/beats/persona";
import { pickArchetype, type ArchetypeInput } from "@/lib/slides/archetype";

// Inputs use the real fixture counts (FKey 14 trades, 3 dead of 6 checked; 5FZf 640 trades, 62 days, 133 tokens).
const FKEY_INPUT: ArchetypeInput = { tradeCount: 14, activeDays: 3, tokenCount: 6, deadCount: 3, checkedCount: 6, win: null, counterfactuals: [] };
const GRINDER_INPUT: ArchetypeInput = { tradeCount: 640, activeDays: 12, tokenCount: 133, deadCount: 2, checkedCount: 25, win: null, counterfactuals: [] };
const QUIET_INPUT: ArchetypeInput = { tradeCount: 4, activeDays: 2, tokenCount: 2, deadCount: 0, checkedCount: 2, win: null, counterfactuals: [] };

describe("buildPersona", () => {
  it("FKey: the Gravedigger with the real why line", () => {
    const beat = buildPersona(FKEY_INPUT);
    expect(beat.title).toBe("The Gravedigger");
    expect(beat.hero).toBe("THE GRAVEDIGGER");
    expect(beat.why).toBe("Why: 3 of the 6 tokens we checked have stopped trading.");
    expect(beat.setup).toBe("So, who were you this year?");
  });

  it("title and why come straight from pickArchetype (the card carries the same strings)", () => {
    for (const input of [FKEY_INPUT, GRINDER_INPUT, QUIET_INPUT]) {
      const picked = pickArchetype(input);
      const beat = buildPersona(input);
      expect(beat.id).toBe(picked.id);
      expect(beat.title).toBe(picked.title);
      expect(beat.why).toBe(picked.why);
    }
  });

  it("is never skipped: the Quiet One is the honest fallback", () => {
    const beat = buildPersona(QUIET_INPUT);
    expect(beat.id).toBe("quiet-one");
    // Still a fact the receipt shows: the trades and the days (narrative lane, Dec 9).
    expect(beat.why).toBe("Why: 4 trades on 2 days, and none of the louder patterns fit.");
  });

  it("builds a pattern from real numbers (a Grinder shows trades over active days)", () => {
    expect(buildPersona(GRINDER_INPUT).why).toBe("Why: 640 trades over 12 days of trading, about 53 a day on average.");
  });

  it("says nothing about other wallets", () => {
    expect(buildPersona(GRINDER_INPUT).why).not.toMatch(/most people|everyone|others/i);
  });
});
