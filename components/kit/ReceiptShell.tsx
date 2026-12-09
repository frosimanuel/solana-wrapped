import "./kit.css";

export interface ReceiptRow {
  readonly label: string;
  readonly value: string;
}

export interface ReceiptShellProps {
  /** Ruled rows. Callers keep it to five at most (invariant 6). */
  readonly rows: readonly ReceiptRow[];
  readonly total: ReceiptRow;
  /** Optional small heading line above the rows. */
  readonly title?: string;
  /** Teeth along each torn edge. Default 18. */
  readonly teeth?: number;
  readonly width?: number | string;
  readonly className?: string;
  readonly style?: React.CSSProperties;
}

const TOOTH = 7;

/** Polygon with a zigzag along the top and bottom edges. Percent x, px y: deterministic and size-independent. */
export function zigzagClip(teeth: number): string {
  const n = Math.max(4, Math.round(teeth));
  const top: string[] = [];
  const bottom: string[] = [];
  for (let i = 0; i <= n; i += 1) {
    const x = `${Math.round((i / n) * 10000) / 100}%`;
    const isLow = i % 2 === 1;
    top.push(`${x} ${isLow ? `${TOOTH}px` : "0px"}`);
    bottom.push(`${x} ${isLow ? "100%" : `calc(100% - ${TOOTH}px)`}`);
  }
  return `polygon(${top.join(",")},${bottom.reverse().join(",")})`;
}

/**
 * Cream paper strip with torn zigzag edges (clip-path), ruled Space Mono rows and a total line.
 * Section 8 uses: In numbers (Totals). Content: readable to screen readers.
 */
export function ReceiptShell({
  rows,
  total,
  title,
  teeth = 18,
  width = 280,
  className,
  style,
}: ReceiptShellProps): React.JSX.Element {
  return (
    <div
      data-keep-clear=""
      className={["kit-receipt kit-mono", className].filter(Boolean).join(" ")}
      style={{ width, clipPath: zigzagClip(teeth), paddingTop: `calc(1.25rem + ${TOOTH}px)`, paddingBottom: `calc(1.5rem + ${TOOTH}px)`, ...style }}
    >
      {title ? <p className="kit-receipt-title">{title}</p> : null}
      <ul className="kit-receipt-rows">
        {rows.map((row, i) => (
          <li key={`${row.label}-${i}`}>
            <span>{row.label}</span>
            <span>{row.value}</span>
          </li>
        ))}
      </ul>
      <div className="kit-receipt-total">
        <span>{total.label}</span>
        <span>{total.value}</span>
      </div>
    </div>
  );
}
