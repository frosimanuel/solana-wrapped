"use client";

import { MotionObject } from "./MotionObject";
import { getMotionAsset, type MotionAsset } from "./motion-assets";
import "./clip-band.css";

const CLIP_FADE = "radial-gradient(ellipse 50% 38% at 50% 50%, black 60%, transparent 100%)";
/** Fades the clip's near-black frame into the aura: the screen blend cannot reach the aura from inside a slide. */
export const CLIP_MASK: React.CSSProperties = { maskImage: CLIP_FADE, WebkitMaskImage: CLIP_FADE };

export interface ClipBandProps {
  /** A shipped clip (`getMotionAsset(id)`), or null: then nothing renders and the layout is unchanged. */
  readonly asset: MotionAsset | null;
  /** The slide is on screen. */
  readonly active: boolean;
  readonly testId?: string;
  /** Minimum-height classes for the band. Default `min-h-0`: the band takes only the free space. */
  readonly className?: string;
}

/**
 * The one centred object of a screen (motion-objects.md rule 1: headline above, body below). The band is `flex-1` in
 * the slide's column, so it fills only the space the words leave free and never pushes them into a scroll. The clip
 * is sized from the band's height (the object fills the middle ~60% of its 9:16 frame, so a frame 150% of the band
 * keeps the object inside it). Under 64 px of band the object would be a speck, so it is hidden (clip-band.css).
 */
export function ClipBand({ asset, active, testId, className }: ClipBandProps): React.JSX.Element | null {
  if (asset === null) return null;
  const classes = `clip-band pointer-events-none relative z-0 flex-1 ${className ?? "min-h-0"}`;
  return (
    <div aria-hidden="true" data-testid={testId} data-clip={asset.id} className={classes}>
      <div className="clip-band-object absolute left-1/2 top-1/2 aspect-[9/16] h-[150%] max-w-full -translate-x-1/2 -translate-y-1/2" style={CLIP_MASK}>
        <MotionObject asset={asset} active={active} />
      </div>
    </div>
  );
}

/** The clip for a screen variant, looked up once at module load. */
export function clipFor(id: string): MotionAsset | null {
  return getMotionAsset(id);
}
