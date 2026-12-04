/**
 * No-green check (D-052, D-059, D-064): no visible pixel may sit in hue 65 to 170 at saturation above 25%.
 * Pure: takes packed RGB frames (3 bytes per pixel). The band and the limits below are pinned by tests and are
 * never relaxed; a clip that fails is regenerated or dropped.
 */
export const GREEN_HUE_MIN = 65;
export const GREEN_HUE_MAX = 170;
export const GREEN_SAT_MIN = 0.25;
/** A pixel counts as visible when its brightest channel is at least this share of full scale (the base is #0D0A0E). */
export const VISIBLE_VALUE_MIN = 0.12;
/** Share of visible pixels allowed in the band: only codec speckle, never a green rim. */
export const MAX_GREEN_FRACTION = 0.0005;

export interface Hsv {
  readonly h: number;
  readonly s: number;
  readonly v: number;
}

export function rgbToHsv(r: number, g: number, b: number): Hsv {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const d = max - min;
  let h = 0;
  if (d !== 0) {
    if (max === rn) h = 60 * (((gn - bn) / d + 6) % 6);
    else if (max === gn) h = 60 * ((bn - rn) / d + 2);
    else h = 60 * ((rn - gn) / d + 4);
  }
  const s = max === 0 ? 0 : d / max;
  return { h, s, v: max };
}

export interface FrameScan {
  readonly visible: number;
  readonly green: number;
  readonly fraction: number;
}

export function scanFrame(rgb: Uint8Array): FrameScan {
  let visible = 0;
  let green = 0;
  for (let i = 0; i + 2 < rgb.length; i += 3) {
    const { h, s, v } = rgbToHsv(rgb[i] as number, rgb[i + 1] as number, rgb[i + 2] as number);
    if (v < VISIBLE_VALUE_MIN) continue;
    visible += 1;
    const inBand = h >= GREEN_HUE_MIN - 0.5 && h <= GREEN_HUE_MAX + 0.5;
    if (inBand && s > GREEN_SAT_MIN) green += 1;
  }
  return { visible, green, fraction: visible === 0 ? 0 : green / visible };
}

export interface GreenCheck {
  readonly ok: boolean;
  readonly framesChecked: number;
  readonly worstFraction: number;
  readonly failedFrames: readonly number[];
  readonly reason?: string;
}

export function checkFrames(frames: readonly Uint8Array[]): GreenCheck {
  if (frames.length === 0) {
    return { ok: false, framesChecked: 0, worstFraction: 0, failedFrames: [], reason: "no frames to check" };
  }
  const failedFrames: number[] = [];
  let worstFraction = 0;
  let anyVisible = false;
  frames.forEach((f, i) => {
    const scan = scanFrame(f);
    if (scan.visible > 0) anyVisible = true;
    if (scan.fraction > worstFraction) worstFraction = scan.fraction;
    if (scan.fraction > MAX_GREEN_FRACTION) failedFrames.push(i);
  });
  if (!anyVisible) {
    return { ok: false, framesChecked: frames.length, worstFraction, failedFrames, reason: "no visible pixels in any frame" };
  }
  return { ok: failedFrames.length === 0, framesChecked: frames.length, worstFraction, failedFrames };
}
