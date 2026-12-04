import "./kit.css";
import { KIT_ART, artUrl, artVisible } from "@/lib/art/manifest";

export interface DotGridProps {
  /** Which edge the dots fade toward. Default "bottom". */
  readonly fade?: "top" | "bottom" | "left" | "right";
  readonly width?: number | string;
  readonly height?: number | string;
  /** Seeds nothing visible today; accepted so every kit shape takes the same props. */
  readonly seed?: number;
  /** Dot color. Default `var(--ink)`. */
  readonly color?: string;
  /** Static shape: accepted for API symmetry, nothing to settle. */
  readonly settled?: boolean;
  readonly className?: string;
  readonly style?: React.CSSProperties;
}

const FADE_DIR = { top: "to top", bottom: "to bottom", left: "to left", right: "to right" } as const;

/**
 * Halftone raster tile (D-054), repeated at 16 px pitch, masked to fade out (no animation).
 * Section 8 uses: Graveyard soil, Card back. Decorative: aria-hidden. Size it past the frame to bleed.
 */
export function DotGrid({
  fade = "bottom",
  width = "100%",
  height = 160,
  color = "var(--ink)",
  className,
  style,
}: DotGridProps): React.JSX.Element | null {
  if (!artVisible(KIT_ART.dots)) return null; // D-066
  const mask = `linear-gradient(${FADE_DIR[fade]}, black 0%, transparent 100%)`;
  return (
    <div
      aria-hidden="true"
      className={["kit-dots", className].filter(Boolean).join(" ")}
      style={{
        width,
        height,
        color,
        backgroundImage: `url(${artUrl(KIT_ART.dots)})`,
        WebkitMaskImage: mask,
        maskImage: mask,
        ...style,
      }}
    />
  );
}
