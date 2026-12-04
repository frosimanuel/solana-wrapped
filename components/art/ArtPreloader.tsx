"use client";

import type { SlideKey } from "@/lib/art/manifest";
import { useArtPreload } from "./useArtPreload";

export interface ArtPreloaderProps {
  readonly current: SlideKey;
  /** The deck's real next keys when it skipped slides; default is the master order. */
  readonly next?: readonly SlideKey[];
  readonly enabled?: boolean;
}

/** Renders nothing; decodes the next screen's art. Mounted once by `StoryShell`. */
export function ArtPreloader({ current, next, enabled = true }: ArtPreloaderProps): null {
  useArtPreload(current, next, enabled);
  return null;
}
