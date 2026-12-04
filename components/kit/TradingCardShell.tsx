import "./kit.css";
import { Comet } from "./Comet";

export interface TradingCardShellProps {
  /** Archetype or token emblem, drawn by the caller from the kit. */
  readonly emblem: React.ReactNode;
  /** Stat rows slot. */
  readonly stats: React.ReactNode;
  /** Card name, set in Anton. */
  readonly title?: string;
  readonly seed?: number;
  readonly settled?: boolean;
  readonly width?: number | string;
  readonly className?: string;
  readonly style?: React.CSSProperties;
}

/**
 * A 4:5 card face: title, emblem slot, stat-row slot, and the comet tail crossing the top-right corner (cropped by the
 * face). The face clips its own comet only; the card itself can bleed off the frame. Section 8 uses: Your card.
 * Slots are content (readable); the comet is decorative.
 */
export function TradingCardShell({
  emblem,
  stats,
  title,
  seed = 1,
  settled = false,
  width = 300,
  className,
  style,
}: TradingCardShellProps): React.JSX.Element {
  return (
    <div className={["kit-card", className].filter(Boolean).join(" ")} style={{ width, aspectRatio: "4 / 5", ...style }}>
      <Comet className="kit-card-comet" width="100%" seed={seed} settled={settled} angle={28} color="var(--accent)" />
      {title ? <h3 className="kit-card-title">{title}</h3> : null}
      <div className="kit-card-emblem">{emblem}</div>
      <div className="kit-card-stats">{stats}</div>
    </div>
  );
}
