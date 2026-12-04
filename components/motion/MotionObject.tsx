"use client";

import { useEffect, useRef, useState } from "react";
import { useMotionPreference } from "@/components/stage/use-motion-preference";
import type { MotionAsset } from "./motion-assets";

export interface MotionObjectProps {
  /** From `getMotionAsset(id)`. Null renders nothing, so the screen shows only the aura. */
  readonly asset: MotionAsset | null;
  /** The slide is on screen: the clip plays once from the start. */
  readonly active: boolean;
  /** The next slide uses this clip: fetch it now. */
  readonly preloadNext?: boolean;
  readonly className?: string;
}

const STAGE_ROOT = '[data-testid="stage-root"]';

function url(path: string): string {
  return `/${path}`;
}

/**
 * One generated clip (D-064): plays once when active and holds the last frame, shows the poster under reduced motion,
 * pauses with the stage's hold-to-pause, preloads when the next slide uses it. `mix-blend-mode: screen` on the
 * near-black clip base keeps any rectangle edge from showing over the aura.
 */
export function MotionObject({ asset, active, preloadNext = false, className }: MotionObjectProps): React.JSX.Element | null {
  const { reduced } = useMotionPreference();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const endedRef = useRef(false);
  const [ended, setEnded] = useState(false);

  const assetId = asset?.id;
  const useVideo = asset !== null && !reduced;

  // Play once when the slide becomes active; a new activation restarts from the first frame.
  useEffect(() => {
    const video = videoRef.current;
    if (video === null) return;
    if (!active) {
      endedRef.current = false;
      video.pause();
      return;
    }
    endedRef.current = false;
    try {
      video.currentTime = 0;
    } catch {
      // metadata not loaded yet; the clip starts at 0 anyway
    }
    void video.play()?.catch(() => undefined);
  }, [active, assetId, useVideo]);

  // Hold to pause: follow data-paused on the stage root.
  useEffect(() => {
    const root = document.querySelector(STAGE_ROOT);
    if (root === null) return;
    function apply(): void {
      const video = videoRef.current;
      if (video === null || root === null) return;
      if (root.getAttribute("data-paused") === "true") {
        video.pause();
        return;
      }
      if (active && !endedRef.current) void video.play()?.catch(() => undefined);
    }
    const observer = new MutationObserver(apply);
    observer.observe(root, { attributes: true, attributeFilter: ["data-paused"] });
    return () => observer.disconnect();
  }, [active, assetId, useVideo]);

  // Warm the clip when the next slide uses it.
  useEffect(() => {
    if (preloadNext) videoRef.current?.load();
  }, [preloadNext]);

  if (asset === null) return null;

  let motionState: "idle" | "playing" | "held" = "idle";
  if (active) motionState = ended ? "held" : "playing";

  const wrapper: React.CSSProperties = { position: "relative", aspectRatio: `${asset.width} / ${asset.height}`, width: "100%" };
  const media: React.CSSProperties = { position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "contain", mixBlendMode: "screen" };

  if (!useVideo) {
    return (
      <div aria-hidden="true" className={className} style={wrapper} data-motion-state="poster">
        {/* eslint-disable-next-line @next/next/no-img-element -- generated poster, already a small webp */}
        <img src={url(asset.poster)} alt="" width={asset.width} height={asset.height} style={media} />
      </div>
    );
  }

  return (
    <div aria-hidden="true" className={className} style={wrapper} data-motion-state={motionState}>
      <video
        ref={videoRef}
        muted
        playsInline
        loop={false}
        disablePictureInPicture
        preload={active || preloadNext ? "auto" : "none"}
        poster={url(asset.poster)}
        width={asset.width}
        height={asset.height}
        style={media}
        onPlay={() => setEnded(false)}
        onEnded={() => {
          endedRef.current = true;
          setEnded(true);
        }}
      >
        <source src={url(asset.webm)} type="video/webm" />
        <source src={url(asset.mp4)} type="video/mp4" />
      </video>
    </div>
  );
}
