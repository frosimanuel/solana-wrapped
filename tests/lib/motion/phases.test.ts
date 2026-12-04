import { describe, expect, it } from "vitest";
import { msToNextPhase, phaseAt } from "@/lib/motion/phases";

// Clause: wrapped-direction.md section 6 phases setup 0, beat ~900, reveal ~1800, settled ~3400.
describe("beat phases", () => {
  it("maps elapsed time to a phase", () => {
    expect(phaseAt(0)).toBe("setup");
    expect(phaseAt(899)).toBe("setup");
    expect(phaseAt(900)).toBe("beat");
    expect(phaseAt(1800)).toBe("reveal");
    expect(phaseAt(3399)).toBe("reveal");
    expect(phaseAt(3400)).toBe("settled");
  });
  it("reports the time to the next phase, null once settled", () => {
    expect(msToNextPhase(0)).toBe(900);
    expect(msToNextPhase(1000)).toBe(800);
    expect(msToNextPhase(2000)).toBe(1400);
    expect(msToNextPhase(3400)).toBeNull();
  });
});
