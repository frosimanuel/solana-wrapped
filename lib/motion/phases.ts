/**
 * The beat machine's clock (docs/design/wrapped-direction.md section 6). Times are ms from T0.
 * setup: the setup line rises (0 to 200). beat: the loud motif move (200 to 400).
 * reveal: the hero lands, then the sentence and rows (400 to 1,500). settled: the final frame.
 * R1-03 (critic round 1): the old clock (900 / 1,800 / 3,400) left a near-empty screen for about two seconds before the
 * hero. The hero now lands 400 ms after T0 (fully opaque by ~600 ms) and the whole screen is still by ~1.6 s.
 */
export type BeatPhase = "setup" | "beat" | "reveal" | "settled";

export const PHASE_START_MS = {
  setup: 0,
  beat: 200,
  reveal: 400,
  settled: 1500,
} as const satisfies Readonly<Record<BeatPhase, number>>;

export function phaseAt(elapsedMs: number): BeatPhase {
  if (elapsedMs >= PHASE_START_MS.settled) return "settled";
  if (elapsedMs >= PHASE_START_MS.reveal) return "reveal";
  if (elapsedMs >= PHASE_START_MS.beat) return "beat";
  return "setup";
}

/** Ms until the next phase starts, or null once settled. */
export function msToNextPhase(elapsedMs: number): number | null {
  const phase = phaseAt(elapsedMs);
  if (phase === "settled") return null;
  if (phase === "reveal") return PHASE_START_MS.settled - elapsedMs;
  if (phase === "beat") return PHASE_START_MS.reveal - elapsedMs;
  return PHASE_START_MS.beat - elapsedMs;
}
