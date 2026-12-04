import { SHARED } from "@/lib/motion/beats";

export type FloodDirection = "fwd" | "back";

/** FNV-1a then mulberry32: tiny, deterministic, no dependency. */
function seededRandom(seed: string): () => number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  let state = h >>> 0;
  return (): number => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface Candle {
  readonly index: number;
  /** Where the candle's body top rests before the final surge, as a share of the screen height (0.45 to 0.9). */
  readonly rest: number;
  /** Wick length above the body, as a share of the screen height (0.04 to 0.14). */
  readonly wick: number;
  readonly delayMs: number;
}

/** `calc(abs(i - 7) * 30ms)`: the center rises first. */
export function candleDelayMs(index: number): number {
  const center = SHARED.floodCandles / 2;
  return Math.abs(index - center) * SHARED.floodStaggerMs;
}

/** The candles for one destination screen. The same seed always gives the same candles. */
export function candlesFor(seed: string): readonly Candle[] {
  const random = seededRandom(seed);
  const candles: Candle[] = [];
  for (let index = 0; index < SHARED.floodCandles; index += 1) {
    candles.push({
      index,
      rest: Math.round((0.45 + random() * 0.45) * 1000) / 1000,
      wick: Math.round((0.04 + random() * 0.1) * 1000) / 1000,
      delayMs: candleDelayMs(index),
    });
  }
  return candles;
}
