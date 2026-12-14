/**
 * The slide crossfade's timing (see runners/fade.ts). The leaving words clear on a fast ease-out, and the arriving screen
 * starts to rise before they are fully gone, so a frame is never empty, yet the two texts never sit at equal strength.
 */
export const CROSSFADE_OUT_MS = 200;
export const CROSSFADE_IN_DELAY_MS = 60;
export const CROSSFADE_IN_MS = 320;
/** The whole change: the arriving screen is fully in at 380 ms. */
export const CROSSFADE_TOTAL_MS = CROSSFADE_IN_DELAY_MS + CROSSFADE_IN_MS;
