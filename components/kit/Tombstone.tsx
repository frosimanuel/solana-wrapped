import "./kit.css";
import { KIT_ART, artUrl, artVisible } from "@/lib/art/manifest";
import { mulberry32, r2 } from "./prng";
import { TokenLabel } from "./TokenLabel";

export interface TombstoneProps {
  /** Token symbol. Shown in Anton when there is no logo; used as the logo's alt text. */
  readonly symbol: string;
  readonly logoUrl?: string | null;
  /** Caller-formatted, for example "Lived 41 days". */
  readonly livedLabel: string;
  /** Caller-formatted death date, for example "12 Mar 2026". */
  readonly dateLabel: string;
  /** Seeds a small lean (-2 to 2 deg). Pass `lean={0}` for none. */
  readonly seed?: number;
  readonly lean?: number;
  readonly width?: number | string;
  readonly className?: string;
  readonly style?: React.CSSProperties;
}

/**
 * Raster slab (D-054) behind the token logo (or its symbol in Anton), then "Lived N days" and the death date in
 * Space Mono. All text comes from the caller; nothing here formats money. Section 8 uses: Graveyard.
 * Content: readable to screen readers.
 */
export function Tombstone({
  symbol,
  logoUrl,
  livedLabel,
  dateLabel,
  seed = 1,
  lean,
  width = 150,
  className,
  style,
}: TombstoneProps): React.JSX.Element {
  const tilt = lean ?? r2((mulberry32(seed)() - 0.5) * 4);
  const hasLogo = typeof logoUrl === "string" && logoUrl.length > 0;
  return (
    <figure
      className={["kit-tomb", className].filter(Boolean).join(" ")}
      style={{ width, margin: 0, minHeight: 190, transform: `rotate(${tilt}deg)`, ...style }}
    >
      {artVisible(KIT_ART.tomb) ? (
        // eslint-disable-next-line @next/next/no-img-element -- fixed local WebP
        <img className="kit-tomb-art" src={artUrl(KIT_ART.tomb)} alt="" aria-hidden="true" draggable={false} decoding="async" />
      ) : null}
      {hasLogo ? (
        // eslint-disable-next-line @next/next/no-img-element -- remote token logo, size unknown ahead of time
        <img className="kit-tomb-logo" src={logoUrl} alt={symbol} width={56} height={56} />
      ) : (
        <span className="kit-tomb-sym">
          <TokenLabel text={symbol} />
        </span>
      )}
      <figcaption className="kit-mono kit-tomb-line">
        <strong>{livedLabel}</strong>
        <br />
        {dateLabel}
      </figcaption>
    </figure>
  );
}
