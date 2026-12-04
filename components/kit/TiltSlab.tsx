import "./kit.css";
import { mulberry32, r2 } from "./prng";

export interface TiltSlabProps {
  /** The key word or token. Stays readable to screen readers. */
  readonly children: React.ReactNode;
  /** Seeds the tilt (-4 to -7 deg) when `angle` is not given. */
  readonly seed?: number;
  /** Explicit rotation in degrees; keep it between -4 and -7. */
  readonly angle?: number;
  readonly className?: string;
  readonly style?: React.CSSProperties;
}

/**
 * Inline accent block for a key word, rotated -4 to -7 deg, hard 6 px ink offset shadow, no blur. Text is
 * `var(--on-accent)` on `var(--accent)`; use it only on fields where section 3 allows text on the accent.
 * Section 8 uses: What if (the token), Percentile (the rank word), Graveyard.
 * Content, not decoration: not aria-hidden.
 */
export function TiltSlab({ children, seed = 1, angle, className, style }: TiltSlabProps): React.JSX.Element {
  const tilt = angle ?? -(4 + mulberry32(seed)() * 3);
  return (
    <span
      className={["kit-slab", className].filter(Boolean).join(" ")}
      style={{ transform: `rotate(${r2(tilt)}deg)`, background: "var(--accent)", color: "var(--on-accent)", ...style }}
    >
      {children}
    </span>
  );
}
