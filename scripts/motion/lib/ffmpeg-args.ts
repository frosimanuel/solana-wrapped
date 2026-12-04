/** Pure builders for the post-processing ffmpeg calls (tested). Audio is always stripped. */
export const TARGET_BYTES = 700 * 1024;

export interface Size {
  readonly width: number;
  readonly height: number;
}
export const SIZES: Readonly<Record<string, Size>> = {
  "720x1280": { width: 720, height: 1280 },
  "540x960": { width: 540, height: 960 },
};

export function scaleFilter(size: Size): string {
  return `scale=${size.width}:${size.height}:flags=lanczos,format=yuv420p`;
}

export function mp4Args(input: string, output: string, size: Size, crf: number): string[] {
  return ["-y", "-i", input, "-an", "-vf", scaleFilter(size), "-c:v", "libx264", "-preset", "slow", "-crf", String(crf), "-profile:v", "main", "-movflags", "+faststart", output];
}

export function webmArgs(input: string, output: string, size: Size, crf: number): string[] {
  return ["-y", "-i", input, "-an", "-vf", scaleFilter(size), "-c:v", "libvpx-vp9", "-b:v", "0", "-crf", String(crf), "-row-mt", "1", "-deadline", "good", "-cpu-used", "2", output];
}

export function posterFrameArgs(input: string, outPng: string, size: Size): string[] {
  return ["-y", "-sseof", "-0.12", "-i", input, "-frames:v", "1", "-vf", `scale=${size.width}:${size.height}:flags=lanczos`, outPng];
}

/** Sampled raw RGB frames on stdout for the green check. */
export function sampleFramesArgs(input: string, fps: number, width: number, height: number): string[] {
  return ["-v", "error", "-i", input, "-vf", `fps=${fps},scale=${width}:${height}:flags=area`, "-f", "rawvideo", "-pix_fmt", "rgb24", "pipe:1"];
}

/** Next crf to try when the file is over the byte target; null when the ladder is exhausted. */
export function nextCrf(kind: "mp4" | "webm", crf: number, bytes: number): number | null {
  if (bytes <= TARGET_BYTES) return null;
  const max = kind === "mp4" ? 40 : 52;
  const next = crf + 3;
  return next > max ? null : next;
}
