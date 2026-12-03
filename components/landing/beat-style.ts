import type { BeatStyle } from "@/lib/motion/delays";

/** `atStyle` and friends return plain records of CSS custom properties; React wants `CSSProperties`. */
export function asStyle(style: BeatStyle): React.CSSProperties {
  return style as React.CSSProperties;
}
