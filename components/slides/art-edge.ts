import type { CSSProperties } from "react";

/**
 * D-059: the middle of the screen is calm and dark, text lives there. Slide art shows only in a ring around the edges:
 * the radial mask is clear across the middle (about the aura's 76% by 62% calm box) and ramps to opaque at the rim; the
 * vertical fade keeps the art's own top and bottom from showing an edge against the backdrop.
 */
export const ART_EDGE_MASK = "radial-gradient(ellipse 62% 56% at 50% 50%, transparent 62%, black 100%)";
const ART_VERTICAL_FADE = "linear-gradient(to bottom, transparent, black 14%, black 86%, transparent)";

export const ART_EDGE_STYLE: CSSProperties = {
  maskImage: `${ART_EDGE_MASK}, ${ART_VERTICAL_FADE}`,
  WebkitMaskImage: `${ART_EDGE_MASK}, ${ART_VERTICAL_FADE}`,
  maskComposite: "intersect",
  WebkitMaskComposite: "source-in",
  opacity: 0.5,
};
