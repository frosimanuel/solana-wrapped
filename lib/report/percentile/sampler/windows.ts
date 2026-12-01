import type { SampleWindow } from "./types";

export const YEAR_START_ISO = "2026-01-01";
const WINDOW_SECONDS = 30 * 86400 - 1;

/** W1 newest ... W12 clipped at 2026-01-01. Each window spans 30 days minus 1 s (CoinGecko rejects more than 30 days). */
export function buildWindows(asOf: string): readonly SampleWindow[] {
  const start = Date.parse(`${YEAR_START_ISO}T00:00:00Z`) / 1000;
  let to = Date.parse(`${asOf}T00:00:00Z`) / 1000 + 86400 - 1;
  const windows: SampleWindow[] = [];
  let index = 1;
  while (to >= start) {
    const from = Math.max(start, to - WINDOW_SECONDS);
    windows.push({ index, from, to });
    to = from - 1;
    index += 1;
  }
  return windows;
}
