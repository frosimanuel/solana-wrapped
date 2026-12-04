/**
 * A small Web Animations fake for jsdom (which has no `Element.animate`). Time only moves when a test calls `advance(ms)`,
 * so "T0 flips `active` at 930 ms for the flood" and "a hold pauses the clock" are exact. Covers what the transition
 * kernel uses: `animate`, `getAnimations({ subtree })`, `pause`, `play`, `finish`, `cancel`, `onfinish`, `currentTime`,
 * `playState`, and `effect.getTiming()` for the infinite-loop check (real `finish()` throws on an infinite animation).
 * `addCssAnimation` stands in for a CSS keyframe animation started by the browser (the Backdrop candles).
 */
export type FakePlayState = "idle" | "running" | "paused" | "finished";

export interface FakeAnimation {
  readonly target: Element;
  readonly keyframes: readonly Keyframe[];
  readonly options: KeyframeAnimationOptions;
  readonly source: "script" | "css";
  currentTime: number;
  playState: FakePlayState;
  onfinish: ((event?: unknown) => void) | null;
  readonly effect: { getTiming(): { duration: number; delay: number; iterations: number } };
  pause(): void;
  play(): void;
  finish(): void;
  cancel(): void;
}

export interface FakeWaapi {
  /** Moves every running animation forward by `ms` (paused ones do not move) and fires `onfinish` for those that ended. */
  advance(ms: number): void;
  /** Every animation ever created, in order. */
  readonly all: readonly FakeAnimation[];
  /** Those not cancelled or finished. */
  live(): readonly FakeAnimation[];
  /** Create a "CSS animation" on `target` (not through `animate()`), the way the browser does for a stylesheet rule. */
  addCssAnimation(target: Element, durationMs: number, options?: { delayMs?: number; iterations?: number }): FakeAnimation;
  /** How many times `Element.prototype.animate` was called. */
  readonly animateCalls: readonly { target: Element; keyframes: readonly Keyframe[]; options: KeyframeAnimationOptions }[];
  uninstall(): void;
}

type AnimatableProto = {
  animate?: unknown;
  getAnimations?: unknown;
};

export function installFakeWaapi(): FakeWaapi {
  const proto = Element.prototype as unknown as AnimatableProto;
  const before = { animate: proto.animate, getAnimations: proto.getAnimations };
  const all: FakeAnimation[] = [];
  const animateCalls: { target: Element; keyframes: readonly Keyframe[]; options: KeyframeAnimationOptions }[] = [];

  function endOf(animation: FakeAnimation): number {
    const { duration, delay, iterations } = animation.effect.getTiming();
    return delay + duration * iterations;
  }

  function fire(animation: FakeAnimation): void {
    const handler = animation.onfinish;
    if (handler !== null) handler();
  }

  function make(target: Element, keyframes: readonly Keyframe[], options: KeyframeAnimationOptions, source: "script" | "css"): FakeAnimation {
    const timing = {
      duration: typeof options.duration === "number" ? options.duration : 0,
      delay: typeof options.delay === "number" ? options.delay : 0,
      iterations: options.iterations ?? 1,
    };
    const animation: FakeAnimation = {
      target,
      keyframes,
      options,
      source,
      currentTime: 0,
      playState: "running",
      onfinish: null,
      effect: { getTiming: () => timing },
      pause(): void {
        if (animation.playState === "running") animation.playState = "paused";
      },
      play(): void {
        if (animation.playState === "paused") animation.playState = "running";
      },
      finish(): void {
        if (animation.effect.getTiming().iterations === Number.POSITIVE_INFINITY) {
          throw new DOMException("Cannot finish an animation with an infinite target effect end.", "InvalidStateError");
        }
        if (animation.playState === "finished" || animation.playState === "idle") return;
        animation.currentTime = endOf(animation);
        animation.playState = "finished";
        fire(animation);
      },
      cancel(): void {
        animation.playState = "idle";
        animation.currentTime = 0;
      },
    };
    all.push(animation);
    return animation;
  }

  proto.animate = function animate(this: Element, keyframes: Keyframe[], options?: number | KeyframeAnimationOptions): FakeAnimation {
    const resolved: KeyframeAnimationOptions = typeof options === "number" ? { duration: options } : (options ?? {});
    animateCalls.push({ target: this, keyframes, options: resolved });
    return make(this, keyframes, resolved, "script");
  };

  proto.getAnimations = function getAnimations(this: Element, options?: { subtree?: boolean }): FakeAnimation[] {
    // The arrow keeps this function's `this` (the element getAnimations was called on).
    return all.filter((animation) => {
      if (animation.playState === "idle") return false;
      if (animation.target === this) return true;
      return options?.subtree === true && this.contains(animation.target);
    });
  };

  const fake: FakeWaapi = {
    advance(ms: number): void {
      for (const animation of [...all]) {
        if (animation.playState !== "running") continue;
        animation.currentTime += ms;
        if (animation.currentTime >= endOf(animation)) {
          animation.currentTime = endOf(animation);
          animation.playState = "finished";
          fire(animation);
        }
      }
    },
    all,
    live: () => all.filter((animation) => animation.playState === "running" || animation.playState === "paused"),
    addCssAnimation(target, durationMs, options = {}): FakeAnimation {
      return make(target, [], { duration: durationMs, delay: options.delayMs ?? 0, iterations: options.iterations ?? 1 }, "css");
    },
    animateCalls,
    uninstall(): void {
      if (before.animate === undefined) delete proto.animate;
      else proto.animate = before.animate;
      if (before.getAnimations === undefined) delete proto.getAnimations;
      else proto.getAnimations = before.getAnimations;
    },
  };
  return fake;
}
