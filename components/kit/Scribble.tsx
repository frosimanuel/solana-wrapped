import "./kit.css";
import { KIT_ART, artUrl, artVisible } from "@/lib/art/manifest";
import { mulberry32 } from "./prng";

export interface ScribbleProps {
  /** Rendered width in px (or any CSS length). Default "100%". */
  readonly width?: number | string;
  readonly height?: number | string;
  /** Mirrors the line horizontally for some seeds. Same seed, same markup. */
  readonly seed?: number;
  /** "underline" (a loose line) or "loop" (an outline around a box). Default "underline". */
  readonly kind?: "underline" | "loop";
  /** Kept for API stability; the raster carries its color. */
  readonly color?: string;
  /** Kept for API stability; the raster has its own stroke. */
  readonly strokeWidth?: number;
  /** No draw-on. Reduced motion does the same through CSS. */
  readonly settled?: boolean;
  readonly className?: string;
  readonly style?: React.CSSProperties;
}

/** Hand-drawn underline or outline, now a raster stretched to the box (D-054). Decorative: aria-hidden. */
export function Scribble({
  width = "100%",
  height = 40,
  seed = 1,
  kind = "underline",
  settled = false,
  className,
  style,
}: ScribbleProps): React.JSX.Element | null {
  const mirror = mulberry32(seed)() < 0.5;
  const id = kind === "loop" ? KIT_ART.scribbleLoop : KIT_ART.scribbleUnderline;
  if (!artVisible(id)) return null; // D-066
  return (
    // eslint-disable-next-line @next/next/no-img-element -- fixed local WebP
    <img
      src={artUrl(id)}
      alt=""
      aria-hidden="true"
      draggable={false}
      decoding="async"
      className={["kit-raster kit-scribble", settled ? "" : "kit-anim kit-scribble-in", className].filter(Boolean).join(" ")}
      style={{ width, height, objectFit: "fill", transform: mirror ? "scaleX(-1)" : undefined, ...style }}
    />
  );
}
