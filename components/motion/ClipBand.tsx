"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { MotionObject } from "./MotionObject";
import { getMotionAsset, type MotionAsset } from "./motion-assets";
import "./clip-band.css";

const CLIP_FADE = "radial-gradient(ellipse 50% 38% at 50% 50%, black 60%, transparent 100%)";
/** Fades the clip's near-black frame into the aura: the screen blend cannot reach the aura from inside a slide. */
export const CLIP_MASK: React.CSSProperties = { maskImage: CLIP_FADE, WebkitMaskImage: CLIP_FADE };

/** Under this many px of band the object would be a speck: it is hidden (clip-band.css) and the band collapses. */
export const CLIP_MIN_PX = 64;
/** A collapsed band goes last in its column, so the words close up and its free space sits under them (R2-10). */
export const COLLAPSED_ORDER = 9999;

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
 * keeps the object inside it). Under 64 px of band the object would be a speck, so it is hidden (clip-band.css) and the
 * band moves below the words, so no empty gap is left where it was.
 */
export function ClipBand({ asset, active, testId, className }: ClipBandProps): React.JSX.Element | null {
  const ref = useRef<HTMLDivElement | null>(null);
  const [collapsed, setCollapsed] = useState(false);
  const hasAsset = asset !== null;

  // R2-10: a hidden object still left its band's free space between the hero and the next line (the busiest screen at
  // 375x667). A band under CLIP_MIN_PX now moves to the end of its column (CSS order), so the lines below close up under
  // the hero and the free space falls below the last line. Moving it changes nothing the band measures: it keeps its
  // flex-1 and its negative top margin still cancels the one column gap in front of it, so the free space it is given
  // is the same in both places and the measure cannot flip back and forth.
  useLayoutEffect(() => {
    const band = ref.current;
    if (!hasAsset || band === null || typeof ResizeObserver === "undefined") return;
    function measure(): void {
      if (band === null) return;
      setCollapsed(band.getBoundingClientRect().height < CLIP_MIN_PX);
    }
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(band);
    return (): void => observer.disconnect();
  }, [hasAsset]);

  if (asset === null) return null;
  const classes = `clip-band pointer-events-none relative z-0 flex-1 ${className ?? "min-h-0"}`;
  return (
    <div
      ref={ref}
      aria-hidden="true"
      data-testid={testId}
      data-clip={asset.id}
      data-collapsed={collapsed ? "true" : "false"}
      className={classes}
      style={collapsed ? { order: COLLAPSED_ORDER } : undefined}
    >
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
