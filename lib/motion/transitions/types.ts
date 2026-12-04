import type { SlideKey } from "@/lib/content/types";
import type { WipeDirection } from "@/components/stage/wipe";
import type { FieldName } from "@/lib/design/fields";

/**
 * The transition kernel's public types (docs/design/transitions.md section 2.2).
 * T1 adds runners for `grow`, `iris`, `fly-text` and `carry` under `runners/` and rules in `plan.ts`; nothing here changes shape.
 */

export type HandoffKind = "text" | "token" | "shape" | "card";

/** What a screen declares. Spread `handoffAttrs(spec)` onto the element; there is no runtime registry. */
export interface HandoffSpec {
  /** "hero", "worst-token", "ring": a pair rule matches on id and kind. */
  readonly id: string;
  readonly kind: HandoffKind;
  /** The text shown (text kind) or the token mint (token kind). Decides carry versus flood. */
  readonly value?: string;
  /** For a count that may start from the carried value instead of zero. */
  readonly numeric?: number;
}

/** Stage space: the origin is the top left of `[data-testid=stage]`. */
export interface Rect {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

export interface CarriedStyle {
  readonly fontSizePx: number;
  readonly fontFamily: string;
  readonly fontWeight: string;
  readonly letterSpacing: string;
  readonly lineHeight: string;
  readonly color: string;
}

/** What the Stage measures from the leaving screen, in the same pass as the target. */
export interface HandoffOut extends HandoffSpec {
  readonly rect: Rect;
  /** Text and token only. */
  readonly style: CarriedStyle | null;
  readonly field: FieldName;
  /** The live node. The clone is made from it before the swap. */
  readonly node: HTMLElement;
}

/** become: the slot shows the frame the carried clone lands (hero already final). settle-in: the screen plays its own beat. */
export type LandMode = "become" | "settle-in";

/** What an arriving screen declares: the kinds it accepts and what it does on landing. */
export interface HandoffInSpec {
  readonly id: string;
  readonly accepts: readonly HandoffKind[];
  readonly land: LandMode;
}

export interface HandoffIn extends HandoffInSpec {
  readonly rect: Rect;
  readonly style: CarriedStyle | null;
  readonly node: HTMLElement;
}

export type TransitionKind =
  | "flood"
  | "grow"
  | "iris"
  | "carry"
  | "fly-text"
  | "fly-token"
  | "zoom"
  | "doors"
  | "stack"
  | "ticker"
  | "stamp"
  | "cut"
  | "fade";

export interface TransitionPlan {
  readonly kind: TransitionKind;
  readonly dir: WipeDirection;
  /** Exit of the leaving content, ms from start. */
  readonly exitMs: number;
  /** When the arriving screen's beat clock starts (T0), ms from start. */
  readonly t0Ms: number;
  /** Total visual length. After `t0Ms` only the carried clone's last frames may still run (tail = totalMs - t0Ms). */
  readonly totalMs: number;
  /** Animating layers this plan adds beyond the always-on ones. The budget gate reads it. */
  readonly layers: number;
  readonly handoff: { readonly out: HandoffOut; readonly into: HandoffIn } | null;
  /** The flood is always the answer when anything about the plan cannot be satisfied. */
  readonly fallback: "flood";
  /** Why this plan (or why the fallback). Written to `data-transition-reason` for the screenshot tests. */
  readonly reason: string;
}

export interface TransitionInput {
  /** Slide ids. */
  readonly from: SlideKey;
  readonly to: SlideKey;
  readonly dir: WipeDirection;
  readonly outs: readonly HandoffOut[];
  readonly ins: readonly HandoffIn[];
  readonly reduced: boolean;
  /** WAAPI present (false in jsdom). */
  readonly canAnimate: boolean;
  readonly viewport: Rect;
}

export interface TransitionHandle {
  pause(): void;
  resume(): void;
  /** Jump to the end state now (a tap during a transition). Calls `onT0` if it has not fired, then `onDone`. */
  finish(): void;
  /** Stop and remove every inline style it set. Never calls `onDone`. */
  cancel(): void;
}

export interface RunContext {
  readonly plan: TransitionPlan;
  /** The overlay: every animated node lives here or in the Backdrop slot. */
  readonly layer: HTMLElement;
  readonly outgoing: HTMLElement;
  readonly incoming: HTMLElement;
  /** Fires once; flips the screen's `active`. */
  readonly onT0: () => void;
  /** Fires once, after the tail. */
  readonly onDone: () => void;
}

export type TransitionRunner = (ctx: RunContext) => TransitionHandle;
