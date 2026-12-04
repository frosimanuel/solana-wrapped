import manifest from "@/scripts/motion/manifest.json";

/** One shipped clip, as the pipeline's manifest records it. Paths are relative to `public/`. */
export interface MotionAsset {
  readonly id: string;
  readonly mp4: string;
  readonly webm: string;
  readonly poster: string;
  readonly width: number;
  readonly height: number;
}

interface ManifestLike {
  readonly assets: readonly MotionAsset[];
}

/** Null when the manifest has no real entry for the id: the screen then shows only the aura (D-064). */
export function findAsset(m: ManifestLike, id: string): MotionAsset | null {
  return m.assets.find((a) => a.id === id) ?? null;
}

export function getMotionAsset(id: string): MotionAsset | null {
  return findAsset(manifest as unknown as ManifestLike, id);
}
