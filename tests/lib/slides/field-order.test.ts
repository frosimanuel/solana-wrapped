import { describe, expect, it } from "vitest";
import { SLIDE_KEYS, type SlideKey } from "@/lib/content/types";
import { assignFields, DECK_PALETTE, PREFERRED_DECK_FIELD } from "@/lib/slides/field-order";

// wave-c.md 2.3: five fields (night, ultraviolet, sun, coral, pink), F6 dropped, never a green field. After skips the
// neighbor rule re-runs: the later of two equal neighbors takes the next unused field in palette order.
const GREEN = ["mint", "lime"];

// 16 keys give 65,536 skip subsets: every one of them is checked.
const SUBSET_KEYS: readonly SlideKey[] = ["intro", "totals", "day1", "busiest", "rhythm", "top5", "held", "ticker", "fees", "solyear", "solmoments", "trades", "graveyard", "what-if", "persona", "card"];

describe("assignFields", () => {
  it("has a preferred field for every slide key, none of them green or F6", () => {
    for (const key of SLIDE_KEYS) {
      const field = PREFERRED_DECK_FIELD[key];
      expect(DECK_PALETTE, key).toContain(field);
      expect(GREEN).not.toContain(field);
    }
  });

  it("the full deck keeps each preference where neighbors already differ", () => {
    const fields = assignFields(SLIDE_KEYS);
    expect(fields).toHaveLength(SLIDE_KEYS.length);
    expect(fields[0]).toBe("ultraviolet");
  });

  it("two equal preferences next to each other: the later one moves to the next field in palette order", () => {
    // totals and card are both sun
    expect(assignFields(["intro", "totals", "card"])).toEqual(["ultraviolet", "sun", "coral"]);
    // day1 and busiest are both night: busiest moves on from night to the next palette field that is not its neighbor's
    const fields = assignFields(["day1", "busiest"]);
    expect(fields[0]).toBe("night");
    expect(fields[1]).toBe("ultraviolet");
  });

  it("every skip subset: no equal neighbors, only palette fields, same length", () => {
    const total = 1 << SUBSET_KEYS.length;
    for (let mask = 0; mask < total; mask++) {
      const keys = SUBSET_KEYS.filter((_, i) => (mask & (1 << i)) !== 0);
      const fields = assignFields(keys);
      if (fields.length !== keys.length) throw new Error(`length mismatch for mask ${mask}`);
      for (let i = 0; i < fields.length; i++) {
        const field = fields[i];
        if (field === undefined || !DECK_PALETTE.includes(field)) throw new Error(`mask ${mask}: ${keys[i]} got ${String(field)}`);
        if (i > 0 && fields[i - 1] === field) throw new Error(`mask ${mask}: ${keys[i - 1]} and ${keys[i]} share ${field}`);
      }
    }
  });

  it("is deterministic and does not touch preferences that already differ from their neighbors", () => {
    const keys: SlideKey[] = ["intro", "quiz", "totals", "trades", "card"];
    expect(assignFields(keys)).toEqual(["ultraviolet", "pink", "sun", "coral", "sun"]);
    expect(assignFields(keys)).toEqual(assignFields(keys));
  });
});
