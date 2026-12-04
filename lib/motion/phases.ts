/**
 * The beat machine's clock (docs/design/wrapped-direction.md section 6). Times are ms from T0.
 * setup: the setup line rises (0 to ~900). beat: the loud motif move (~900 to ~1,800).
 * reveal: the hero lands, then the sentence and rows (~1,800 to ~3,400). settled: the final frame.
 */
export type BeatPhase = "setup" | "beat" | "reveal" | "settled";

export const PHASE_START_MS = {
  setup: 0,
  beat: 900,
  reveal: 1800,
  settled: 3400,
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
