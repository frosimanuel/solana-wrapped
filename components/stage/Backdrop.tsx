import "./stage.css";
import { SHARED } from "@/lib/motion/beats";
import { FIELDS, type FieldName } from "@/lib/design/fields";
import { candleDelayMs, candlesFor, type FloodDirection } from "./flood";

export type FormName = "blob" | "comet" | "ring" | "lobes";

/** One grainy form (D-051): a texture, a glow tone, a composition slot and its slow loop. */
export interface FormSpec {
  readonly form: FormName;
  readonly tone: "a" | "b";
  /** Left and top of the form box, in percent of the composition box (the phone column). Negative = cropped. */
  readonly left: number;
  readonly top: number;
  /** Width in percent of the composition box; the box is square. */
  readonly size: number;
  /** Static turn, then the loop's drift (percent of the box), turn (degrees, at most 10) and breathing scale. */
  readonly r0: number;
  readonly dx: number;
  readonly dy: number;
  readonly turn: number;
  readonly s0: number;
  readonly s1: number;
  /** Loop length in seconds (12 to 24, different per form so the three never sync). */
  readonly dur: number;
  readonly opacity: number;
}

/**
 * Per-field composition: three forms, off-center and partly cropped, so it reads as a layout and not wallpaper.
 * Hand-placed, no randomness. The texture files and their provenance are in docs/design/textures.md.
 */
export const FORMS: Readonly<Record<FieldName, readonly FormSpec[]>> = {
  ultraviolet: [
    { form: "blob", tone: "b", left: -48, top: -14, size: 150, r0: 20, dx: 6, dy: 4, turn: 8, s0: 0.95, s1: 1.07, dur: 19, opacity: 0.95 },
    { form: "comet", tone: "a", left: 22, top: 52, size: 150, r0: -10, dx: -5, dy: -4, turn: 6, s0: 0.96, s1: 1.06, dur: 14, opacity: 0.85 },
    { form: "ring", tone: "a", left: 62, top: -2, size: 62, r0: 0, dx: -4, dy: 5, turn: 10, s0: 0.94, s1: 1.08, dur: 23, opacity: 0.7 },
  ],
  sun: [
    { form: "comet", tone: "b", left: -30, top: 8, size: 160, r0: 35, dx: 5, dy: 5, turn: 7, s0: 0.95, s1: 1.06, dur: 17, opacity: 0.9 },
    { form: "blob", tone: "a", left: 40, top: 48, size: 130, r0: 0, dx: -6, dy: -3, turn: 9, s0: 0.94, s1: 1.08, dur: 22, opacity: 0.95 },
    { form: "ring", tone: "b", left: 58, top: -8, size: 58, r0: 15, dx: 3, dy: 5, turn: 10, s0: 0.96, s1: 1.06, dur: 13, opacity: 0.6 },
  ],
  coral: [
    { form: "lobes", tone: "a", left: 18, top: -16, size: 150, r0: -25, dx: -5, dy: 5, turn: 8, s0: 0.95, s1: 1.07, dur: 21, opacity: 0.9 },
    { form: "ring", tone: "b", left: -26, top: 54, size: 96, r0: 0, dx: 6, dy: -4, turn: 10, s0: 0.94, s1: 1.08, dur: 16, opacity: 0.75 },
    { form: "blob", tone: "b", left: 60, top: 62, size: 80, r0: 10, dx: -4, dy: -5, turn: 6, s0: 0.96, s1: 1.06, dur: 24, opacity: 0.7 },
  ],
  night: [
    { form: "ring", tone: "a", left: 30, top: -10, size: 120, r0: 0, dx: -5, dy: 4, turn: 8, s0: 0.95, s1: 1.07, dur: 20, opacity: 0.9 },
    { form: "blob", tone: "b", left: -40, top: 48, size: 140, r0: -15, dx: 6, dy: -5, turn: 7, s0: 0.94, s1: 1.08, dur: 15, opacity: 1 },
    { form: "comet", tone: "a", left: 40, top: 56, size: 120, r0: 150, dx: -4, dy: -5, turn: 9, s0: 0.96, s1: 1.06, dur: 24, opacity: 0.75 },
  ],
  mint: [
    { form: "blob", tone: "b", left: 28, top: -18, size: 140, r0: 30, dx: -6, dy: 5, turn: 8, s0: 0.95, s1: 1.07, dur: 18, opacity: 0.95 },
    { form: "lobes", tone: "a", left: -34, top: 46, size: 130, r0: 200, dx: 5, dy: -5, turn: 10, s0: 0.94, s1: 1.08, dur: 23, opacity: 0.85 },
    { form: "comet", tone: "a", left: 36, top: 66, size: 100, r0: -20, dx: -4, dy: -3, turn: 6, s0: 0.96, s1: 1.05, dur: 13, opacity: 0.7 },
  ],
  // U1: F6 shares the old mint composition until the art pick (mint is a deprecated alias of sky).
  sky: [
    { form: "blob", tone: "b", left: 28, top: -18, size: 140, r0: 30, dx: -6, dy: 5, turn: 8, s0: 0.95, s1: 1.07, dur: 18, opacity: 0.95 },
    { form: "lobes", tone: "a", left: -34, top: 46, size: 130, r0: 200, dx: 5, dy: -5, turn: 10, s0: 0.94, s1: 1.08, dur: 23, opacity: 0.85 },
    { form: "comet", tone: "a", left: 36, top: 66, size: 100, r0: -20, dx: -4, dy: -3, turn: 6, s0: 0.96, s1: 1.05, dur: 13, opacity: 0.7 },
  ],
  pink: [
    { form: "lobes", tone: "b", left: -30, top: -6, size: 140, r0: 10, dx: 6, dy: 4, turn: 7, s0: 0.95, s1: 1.07, dur: 22, opacity: 0.9 },
    { form: "comet", tone: "a", left: 20, top: 58, size: 150, r0: 170, dx: -5, dy: -5, turn: 8, s0: 0.95, s1: 1.06, dur: 15, opacity: 0.85 },
    { form: "ring", tone: "b", left: 58, top: 6, size: 60, r0: 0, dx: 4, dy: 5, turn: 10, s0: 0.94, s1: 1.08, dur: 19, opacity: 0.65 },
  ],
  lime: [
    { form: "ring", tone: "b", left: -20, top: 40, size: 130, r0: 0, dx: 5, dy: -4, turn: 9, s0: 0.95, s1: 1.07, dur: 24, opacity: 0.8 },
    { form: "blob", tone: "a", left: 34, top: -20, size: 140, r0: -10, dx: -6, dy: 5, turn: 7, s0: 0.94, s1: 1.08, dur: 17, opacity: 0.95 },
    { form: "comet", tone: "b", left: 30, top: 56, size: 150, r0: 205, dx: 4, dy: 3, turn: 6, s0: 0.96, s1: 1.06, dur: 12, opacity: 0.8 },
  ],
};

export const FORM_SRC: Readonly<Record<FormName, string>> = {
  blob: "/textures/form-blob.webp",
  comet: "/textures/form-comet.webp",
  ring: "/textures/form-ring.webp",
  lobes: "/textures/form-lobes.webp",
};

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
      className="field sw-backdrop pointer-events-none absolute inset-0 overflow-hidden"
      style={{ position: "absolute" }}
    >
      {/* Keyed by the shown field, so the new field's forms swell in once when the flood hands over (D-051). */}
      <div key={shown} data-testid="forms" className="sw-forms">
        {FORMS[shown].map((spec, index) => (
          <div
            key={index}
            data-form={spec.form}
            data-tone={spec.tone}
            className="sw-form"
            style={
              {
                left: `${spec.left}%`,
                top: `${spec.top}%`,
                width: `${spec.size}%`,
                opacity: spec.opacity,
                background: `var(--glow-${spec.tone})`,
                WebkitMaskImage: `url(${FORM_SRC[spec.form]})`,
                maskImage: `url(${FORM_SRC[spec.form]})`,
                "--sw-r0": `${spec.r0}deg`,
                "--sw-turn": `${spec.turn}deg`,
                "--sw-dx": `${spec.dx}%`,
                "--sw-dy": `${spec.dy}%`,
                "--sw-s0": spec.s0,
                "--sw-s1": spec.s1,
                "--sw-dur": `${spec.dur}s`,
                "--sw-delay": `${-(index * 5 + 3)}s`,
              } as React.CSSProperties
            }
          />
        ))}
      </div>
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
      <div data-testid="grain" className="sw-grain" />
    </div>
  );
}
