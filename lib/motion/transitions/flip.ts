import type { Rect } from "./types";

/** One end of a FLIP: where the text sits in stage space and the font size it is computed at, in px. */
export interface FlipEnd {
  readonly rect: Rect;
  readonly fontSizePx: number;
}

export interface Flip {
  /** The clone is laid out at this size, the larger of the two, so it is only ever scaled down (never blurry). */
  readonly fontSizePx: number;
  /** Absolute position of the clone in the stage: the source's top left. */
  readonly left: number;
  readonly top: number;
  readonly scaleFrom: number;
  readonly scaleTo: number;
  /** Two keyframes with `transform` only, to run with `transform-origin: 0 0`. */
  readonly frames: readonly [{ readonly transform: string }, { readonly transform: string }];
}

function valid(end: FlipEnd): boolean {
  const { rect, fontSizePx } = end;
  return Number.isFinite(fontSizePx) && fontSizePx > 0 && rect.w > 0 && rect.h > 0 && [rect.x, rect.y, rect.w, rect.h].every(Number.isFinite);
}

/**
 * Rect and font size in, keyframes out (S3 section 2.4 step 4). Returns null when either end is unusable (zero size, NaN):
 * the shell then floods. The container-query hero size is not a number we can copy, so callers pass the computed px.
 */
export function flipKeyframes(from: FlipEnd, to: FlipEnd): Flip | null {
  if (!valid(from) || !valid(to)) return null;
  const fontSizePx = Math.max(from.fontSizePx, to.fontSizePx);
  const scaleFrom = from.fontSizePx / fontSizePx;
  const scaleTo = to.fontSizePx / fontSizePx;
  const dx = to.rect.x - from.rect.x;
  const dy = to.rect.y - from.rect.y;
  return {
    fontSizePx,
    left: from.rect.x,
    top: from.rect.y,
    scaleFrom,
    scaleTo,
    frames: [{ transform: `translate(0px, 0px) scale(${scaleFrom})` }, { transform: `translate(${dx}px, ${dy}px) scale(${scaleTo})` }],
  };
}

export interface ClientBox {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

/** Client (viewport) coordinates to stage space. At 1280 the stage is a centered column, so this is not the identity. */
export function toStageSpace(box: ClientBox, stage: ClientBox): Rect {
  return { x: box.left - stage.left, y: box.top - stage.top, w: box.width, h: box.height };
}

/**
 * The scale a disc of `diameterPx`, centered on `origin`, needs to cover `viewport` (the farthest corner). T1's grow and
 * iris read it. Never below 1.
 */
export function coverScale(origin: { readonly x: number; readonly y: number }, diameterPx: number, viewport: Rect): number {
  const farX = Math.max(origin.x - viewport.x, viewport.x + viewport.w - origin.x);
  const farY = Math.max(origin.y - viewport.y, viewport.y + viewport.h - origin.y);
  return Math.max((2 * Math.hypot(farX, farY)) / diameterPx, 1);
}
