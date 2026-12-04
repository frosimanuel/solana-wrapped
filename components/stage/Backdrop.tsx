import "./stage.css";
import { SHARED } from "@/lib/motion/beats";
import { FIELDS, type FieldName } from "@/lib/design/fields";
import { candleDelayMs, candlesFor, type FloodDirection } from "./flood";

export interface BackdropFlood {
  readonly dir: FloodDirection;
  /** The field the candles replace. The flood paints the destination (`field`) over it. */
  readonly from: FieldName;
  /** Changes with every transition so a new flood restarts its CSS animation. */
  readonly id?: number;
}

export interface BackdropProps {
  /** The active slide's field. */
  readonly field: FieldName;
  /** Present while a transition runs; absent when the screen is at rest or motion is reduced. */
  readonly flood?: BackdropFlood | null;
}

/**
 * The persistent layer behind the screens (replaces Band). It owns the field color and the candle flood. It sits
 * outside the screen, so it carries across screen changes and fills the whole viewport at 1280.
 * Decorative: `aria-hidden`, no axis, no label, never shaped as the wallet's chart. Seeded by the destination field.
 */
export function Backdrop({ field, flood = null }: BackdropProps): React.JSX.Element {
  const shown: FieldName = flood === null ? field : flood.from;
  const candles = flood === null ? [] : candlesFor(field);
  return (
    <div
      aria-hidden="true"
      data-testid="backdrop"
      data-field={shown}
      data-target-field={field}
      data-flood={flood === null ? "none" : flood.dir}
      className="field pointer-events-none absolute inset-0 overflow-hidden"
      style={{ position: "absolute" }}
    >
      {flood === null ? null : (
        <div
          key={flood.id ?? 0}
          data-testid="flood"
          data-dir={flood.dir}
          className="sw-flood"
          style={
            {
              "--sw-flood-ms": `${SHARED.floodMs - candleDelayMs(0)}ms`,
              "--sw-exit-ms": `${SHARED.exitMs}ms`,
            } as React.CSSProperties
          }
        >
          {candles.map((candle) => (
            <div
              key={candle.index}
              data-candle={candle.index}
              className="sw-candle"
              style={
                {
                  background: FIELDS[field].field,
                  "--sw-rest": candle.rest,
                  "--sw-wick": candle.wick,
                  "--sw-delay": `${candle.delayMs}ms`,
                } as React.CSSProperties
              }
            >
              <span />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
