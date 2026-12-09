import { describe, expect, it } from "vitest";
import { PHASE_START_MS, msToNextPhase, phaseAt } from "@/lib/motion/phases";

// Clause: wrapped-direction.md section 6 phases, compressed by R1-03 (critic round 1): the hero lands at 400 ms
// (opaque by ~600 ms), everything is still by ~1.5 s. Was setup 0, beat 900, reveal 1800, settled 3400.
describe("beat phases", () => {
  it("maps elapsed time to a phase", () => {
    expect(phaseAt(0)).toBe("setup");
    expect(phaseAt(199)).toBe("setup");
    expect(phaseAt(200)).toBe("beat");
    expect(phaseAt(399)).toBe("beat");
    expect(phaseAt(400)).toBe("reveal");
    expect(phaseAt(1499)).toBe("reveal");
    expect(phaseAt(1500)).toBe("settled");
  });
  it("reports the time to the next phase, null once settled", () => {
    expect(msToNextPhase(0)).toBe(200);
    expect(msToNextPhase(300)).toBe(100);
    expect(msToNextPhase(1000)).toBe(500);
    expect(msToNextPhase(1500)).toBeNull();
  });
  it("R1-03: the hero (reveal) starts within 600 ms of T0 and the clock settles by 1.6 s", () => {
    expect(PHASE_START_MS.reveal).toBeLessThanOrEqual(600);
    expect(PHASE_START_MS.settled).toBeLessThanOrEqual(1600);
  });
});
