"use client";

import { useEffect } from "react";
import { artUrl, artVisible, preloadIds, slideArtIds, type SlideKey } from "@/lib/art/manifest";

export interface PreloadImage {
  src: string;
  decode?: () => Promise<void>;
}

export type ArtPreload = (current: SlideKey, next?: readonly SlideKey[]) => void;

/**
 * Builds a preload function with its own "already requested" set. `preload(current)` requests the next slide's ids
 * (or those of `next`, for a deck with skips) once each and nothing for the last screen. `createImage` is injectable
 * so tests can count requests with a fake `Image`.
 */
export function createArtPreloader(createImage: () => PreloadImage): ArtPreload {
  const requested = new Set<string>();
  return (current, next) => {
    const ids = next ? next.flatMap((k) => slideArtIds(k)) : preloadIds(current);
    for (const id of ids) {
      if (!artVisible(id)) continue;
      const url = artUrl(id);
      if (requested.has(url)) continue;
      requested.add(url);
      const img = createImage();
      img.src = url;
      // Decode ahead so the swap does not stall a frame. A failed decode only means the browser decodes on show.
      img.decode?.().catch(() => undefined);
    }
  };
}

let shared: ArtPreload | null = null;

function sharedPreloader(): ArtPreload {
  shared ??= createArtPreloader(() => new Image());
  return shared;
}

/**
 * Decode the next screen's art while `current` is on show (call it from the reveal beat on). `enabled` false does
 * nothing. K0's `StoryShell` mounts it through `ArtPreloader`.
 */
export function useArtPreload(current: SlideKey, next?: readonly SlideKey[], enabled = true): void {
  const nextKey = next?.join(",");
  useEffect(() => {
    if (!enabled) return;
    sharedPreloader()(current, next);
    // `nextKey` stands for `next`: the array identity changes every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current, nextKey, enabled]);
}
