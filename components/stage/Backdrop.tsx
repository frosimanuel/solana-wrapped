import "./stage.css";
import { SHARED } from "@/lib/motion/beats";
import { FIELDS, type FieldName } from "@/lib/design/fields";
import { Aura, Plates } from "./Aura";
import { candleDelayMs, type FloodDirection } from "./flood";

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
  /** The set likely to show next; its aura plates are fetched ahead (optional, K0 may wire it from the deck). */
  readonly nextField?: FieldName;
}

/**
 * The persistent layer behind the screens (replaces Band). It owns the field color, the aura (D-059) and the candle flood. It sits
 * outside the screen, so it carries across screen changes and fills the whole viewport at 1280.
 * Decorative: `aria-hidden`, no axis, no label, never shaped as the wallet's chart. Seeded by the destination field.
 */
export function Backdrop({ field, flood = null, nextField }: BackdropProps): React.JSX.Element {
  const shown: FieldName = flood === null ? field : flood.from;
    return (
    <div
      aria-hidden="true"
      data-testid="backdrop"
      data-field={shown}
      data-target-field={field}
      data-flood={flood === null ? "none" : flood.dir}
      className="field sw-backdrop pointer-events-none absolute inset-0 overflow-hidden"
      style={{ position: "absolute" }}
    >
      {/* D-059: the aura (two plate layers, crossfading per hue set) and the boiling grain live in one component. */}
      <Aura field={shown} nextField={nextField} />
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
              background: FIELDS[field].field,
            } as React.CSSProperties
          }
        >
          {/* D-059: the flood is an aura bloom. The destination's glow rises from the edges over the dark base and
              settles (same duration as the old candles). It carries its own plates; the live layer takes over after. */}
          <div data-testid="bloom" className="sw-bloom">
            <Plates field={field} />
          </div>
        </div>
      )}
    </div>
  );
}
